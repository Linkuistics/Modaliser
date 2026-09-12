/* Native SQLite lifetime characterization on owned temporary files only.
 * The main-file xClose observer delegates the original method and return code.
 * It is instrumentation, not a production VFS or a runtime-lease implementation.
 */
#define _DARWIN_C_SOURCE
#include <dlfcn.h>
#include <sqlite3.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static const sqlite3_io_methods *original_methods;
static sqlite3_io_methods observed_methods;
static int main_closes;
static int main_close_rc = -1;

static void require_ok(int rc, const char *operation) {
    if (rc != SQLITE_OK) {
        fprintf(stderr, "%s: SQLite %d\n", operation, rc);
        exit(2);
    }
}

static int observe_close(sqlite3_file *file) {
    file->pMethods = original_methods;
    main_close_rc = original_methods->xClose(file);
    main_closes++;
    return main_close_rc;
}

static void observe_main(sqlite3 *db) {
    sqlite3_file *file = NULL;
    require_ok(sqlite3_file_control(db, "main", SQLITE_FCNTL_FILE_POINTER, &file),
               "main file pointer");
    if (!file || !file->pMethods || !file->pMethods->xClose) exit(2);
    original_methods = file->pMethods;
    observed_methods = *original_methods;
    observed_methods.xClose = observe_close;
    file->pMethods = &observed_methods;
}

static int sql(sqlite3 *db, const char *statement) {
    return sqlite3_exec(db, statement, NULL, NULL, NULL);
}

static sqlite3 *open_database(const char *path, int create) {
    sqlite3 *db = NULL;
    int flags = SQLITE_OPEN_READWRITE | (create ? SQLITE_OPEN_CREATE : 0);
    require_ok(sqlite3_open_v2(path, &db, flags, NULL), "open");
    require_ok(sqlite3_busy_timeout(db, 0), "busy timeout");
    return db;
}

static int read_image(sqlite3 *db, int *revision, int *value) {
    sqlite3_stmt *statement = NULL;
    int rc = sqlite3_prepare_v2(db, "SELECT revision,value FROM image WHERE id=1",
                              -1, &statement, NULL);
    if (rc == SQLITE_OK) {
        rc = sqlite3_step(statement);
        if (rc == SQLITE_ROW) {
            *revision = sqlite3_column_int(statement, 0);
            *value = sqlite3_column_int(statement, 1);
            rc = SQLITE_OK;
        }
    }
    int cleanup = sqlite3_finalize(statement);
    return rc == SQLITE_OK ? cleanup : rc;
}

static void initialize(const char *path) {
    sqlite3 *db = open_database(path, 1);
    require_ok(sql(db, "PRAGMA synchronous=EXTRA; PRAGMA fullfsync=ON;"), "sync settings");
    require_ok(sql(db, "PRAGMA page_size=4096; PRAGMA journal_mode=DELETE;"
                      "CREATE TABLE image(id INTEGER PRIMARY KEY, revision INTEGER,"
                      "value INTEGER, payload BLOB);"
                      "INSERT INTO image VALUES(1,0,0,zeroblob(8));"), "fixture");
    require_ok(sqlite3_close(db), "initial close");
    puts("{\"rc\":0}");
}

static void inspect(const char *path) {
    /* Do not run schema-reading setup PRAGMAs ahead of the read under test. */
    sqlite3 *db = open_database(path, 0);
    int revision = -1, value = -1;
    int rc = read_image(db, &revision, &value);
    require_ok(sqlite3_close(db), "reader close");
    printf("{\"rc\":%d,\"revision\":%d,\"value\":%d}\n", rc, revision, value);
}

static void seal(const char *path) {
    /* Lock-only probe: connection-default sync settings, no durability claim. */
    sqlite3 *db = open_database(path, 0);
    int begin = sql(db, "BEGIN IMMEDIATE");
    int commit = -1, revision = -1, value = -1;
    if (begin == SQLITE_OK) {
        require_ok(sql(db, "UPDATE image SET revision=revision+1 WHERE id=1"), "seal update");
        commit = sql(db, "COMMIT");
        if (commit == SQLITE_OK) require_ok(read_image(db, &revision, &value), "seal read");
    }
    /* Closing a failed transaction rolls it back; never delete its journal. */
    require_ok(sqlite3_close(db), "seal close");
    printf("{\"begin_rc\":%d,\"commit_rc\":%d,\"revision\":%d,\"value\":%d}\n",
           begin, commit, revision, value);
}

typedef struct {
    sqlite3_stmt *statement;
    sqlite3_blob *blob;
    sqlite3_backup *backup;
    sqlite3 *destination;
} Resources;

static Resources retain(sqlite3 *db, const char *kind) {
    Resources resources = {0};
    if (!strcmp(kind, "statement")) {
        require_ok(sqlite3_prepare_v2(db, "SELECT value FROM image", -1,
                                     &resources.statement, NULL), "retain statement");
    } else if (!strcmp(kind, "blob")) {
        require_ok(sqlite3_blob_open(db, "main", "image", "payload", 1, 0,
                                    &resources.blob), "retain blob");
    } else if (!strcmp(kind, "backup")) {
        require_ok(sqlite3_open(":memory:", &resources.destination), "backup destination");
        resources.backup = sqlite3_backup_init(resources.destination, "main", db, "main");
        if (!resources.backup) {
            fprintf(stderr, "backup init: SQLite %d\n", sqlite3_errcode(resources.destination));
            exit(2);
        }
    } else if (strcmp(kind, "none")) {
        exit(2);
    }
    return resources;
}

static int release(Resources *resources) {
    int rc = SQLITE_OK;
    if (resources->statement) rc = sqlite3_finalize(resources->statement);
    if (resources->blob) rc = sqlite3_blob_close(resources->blob);
    if (resources->backup) rc = sqlite3_backup_finish(resources->backup);
    if (resources->destination) require_ok(sqlite3_close(resources->destination), "backup close");
    *resources = (Resources){0};
    return rc;
}

static void hold(const char *path, const char *phase, const char *resource,
                 const char *close_kind, int observe) {
    sqlite3 *db = open_database(path, 0);
    require_ok(sql(db, "PRAGMA synchronous=EXTRA; PRAGMA fullfsync=ON;"), "sync settings");
    if (!strcmp(phase, "exclusive")) {
        require_ok(sql(db, "BEGIN EXCLUSIVE"), "exclusive begin");
    } else {
        require_ok(sql(db, "BEGIN IMMEDIATE"), "immediate begin");
    }
    require_ok(sql(db, "UPDATE image SET revision=1,value=1 WHERE id=1"), "original update");
    if (!strcmp(phase, "committed")) require_ok(sql(db, "COMMIT"), "original commit");
    if (observe) observe_main(db);
    Resources resources = retain(db, resource);
    int close_rc = -1;
    int deferred = !strcmp(close_kind, "v2");
    if (deferred) close_rc = sqlite3_close_v2(db);
    else if (!strcmp(close_kind, "ordinary")) close_rc = sqlite3_close(db);
    else if (strcmp(close_kind, "live")) exit(2);
    printf("{\"close_rc\":%d,\"main_closes\":%d,\"main_close_rc\":%d}\n",
           close_rc, main_closes, main_close_rc);
    char line[32];
    while (fgets(line, sizeof(line), stdin)) {
        if (!strcmp(line, "write\n")) {
            if (deferred || close_rc == SQLITE_OK) exit(2); /* No use after close. */
            int rc = sql(db, "UPDATE image SET revision=revision+1,value=2 WHERE id=1");
            printf("{\"rc\":%d,\"main_closes\":%d}\n", rc, main_closes);
        } else if (!strcmp(line, "join\n")) {
            int cleanup = release(&resources);
            int final_close = -1;
            if (!deferred && close_rc != SQLITE_OK) final_close = sqlite3_close(db);
            printf("{\"cleanup_rc\":%d,\"final_close_rc\":%d,\"main_closes\":%d,"
                   "\"main_close_rc\":%d}\n", cleanup, final_close, main_closes, main_close_rc);
            return;
        } else {
            exit(2);
        }
    }
    exit(2); /* Unexpected EOF is not successful teardown evidence. */
}

int main(int argc, char **argv) {
    setvbuf(stdout, NULL, _IOLBF, 0);
    if (argc == 2 && !strcmp(argv[1], "info")) {
        require_ok(sqlite3_initialize(), "initialize SQLite");
        Dl_info library;
        if (!dladdr((const void *)sqlite3_libversion, &library)) return 2;
        sqlite3_vfs *vfs = sqlite3_vfs_find(NULL);
        if (!vfs) return 2;
        printf("{\"sqlite_version\":\"%s\",\"sqlite_source_id\":\"%s\","
               "\"vfs\":\"%s\",\"library\":\"%s\"}\n",
               sqlite3_libversion(), sqlite3_sourceid(), vfs->zName, library.dli_fname);
    } else if (argc == 3 && !strcmp(argv[1], "init")) initialize(argv[2]);
    else if (argc == 3 && !strcmp(argv[1], "read")) inspect(argv[2]);
    else if (argc == 3 && !strcmp(argv[1], "seal")) seal(argv[2]);
    else if (argc == 6 && !strcmp(argv[1], "hold")) hold(argv[2], argv[3], argv[4], argv[5], 1);
    else if (argc == 6 && !strcmp(argv[1], "hold-unobserved")) hold(argv[2], argv[3], argv[4], argv[5], 0);
    else return 2;
    return 0;
}
