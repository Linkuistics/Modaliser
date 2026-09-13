/* Owned-file characterization of Apple's SQLite VFS and a strict flush candidate.
 * Not the production storage adapter, format reader, or runtime/path lease.
 */
#define _DARWIN_C_SOURCE
#include <dlfcn.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <sqlite3.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mount.h>
#include <unistd.h>

typedef struct {
    sqlite3_file *file;
    const sqlite3_io_methods *original;
    sqlite3_io_methods methods;
    const char *kind;
    int descriptor;
} ObservedFile;

static ObservedFile files[8];
static sqlite3_vfs *base;
static sqlite3_vfs observer;
static int directory_fd = -1;
static int strict_policy;
static int poisoned;
static const char *fault = "none";
static const char *phase = "open";

static void check(int rc, const char *operation) {
    if (rc != SQLITE_OK) {
        fprintf(stderr, "%s: SQLite %d\n", operation, rc);
        exit(2);
    }
}

static void event(const char *operation, const char *kind, int flags, int rc) {
    printf("{\"event\":\"%s\",\"file\":\"%s\",\"phase\":\"%s\","
           "\"flags\":%d,\"rc\":%d}\n", operation, kind, phase, flags, rc);
}

static ObservedFile *entry(sqlite3_file *file) {
    for (size_t i = 0; i < 8; i++) if (files[i].file == file) return &files[i];
    abort();
}

static int main_descriptor(void) {
    for (size_t i = 0; i < 8; i++) {
        if (files[i].file && !strcmp(files[i].kind, "main")) return files[i].descriptor;
    }
    return -1;
}

static int fault_matches(const char *site) {
    const char *separator = strchr(fault, ':');
    if (!separator) return !strcmp(fault, site);
#ifdef SKIP_PHASE_FAULT
    return 0;
#else
    size_t length = (size_t)(separator - fault);
    return strlen(phase) == length && !strncmp(fault, phase, length) &&
           !strcmp(separator + 1, site);
#endif
}

static int flush(int fd, const char *site) {
    char before[96], after[96], stop[96];
    snprintf(before, sizeof(before), "before-%s", site);
    snprintf(after, sizeof(after), "after-%s", site);
    snprintf(stop, sizeof(stop), "stop-%s", site);
    int rc;
    if (fault_matches(before)) {
        rc = -1;
        errno = EIO;
    } else {
        rc = fcntl(fd, F_FULLFSYNC, 0);
    }
    event("fullfsync", site, F_FULLFSYNC, rc == 0 ? 0 : errno);
    if (fault_matches(stop)) _exit(86);
    if (fault_matches(after)) rc = -1; /* Completed call, failed/lost result. */
    if (rc != 0) poisoned = 1;
#ifdef IGNORE_BARRIER_ERROR
    return SQLITE_OK;
#else
    return rc == 0 ? SQLITE_OK : SQLITE_IOERR_FSYNC;
#endif
}

static int observed_sync(sqlite3_file *file, int flags) {
    ObservedFile *item = entry(file);
    int rc = item->original->xSync(file, flags);
    event("sync", item->kind, flags, rc);
    if (rc != SQLITE_OK) poisoned = 1;
    if (rc == SQLITE_OK && strict_policy) {
        rc = flush(item->descriptor, item->kind);
        if (rc == SQLITE_OK && !strcmp(item->kind, "journal")) {
#ifndef OMIT_JOURNAL_BARRIER
            rc = flush(directory_fd, "journal-directory");
#endif
        }
    }
    return rc;
}

static int observed_write(sqlite3_file *file, const void *data, int amount,
                          sqlite3_int64 offset) {
    ObservedFile *item = entry(file);
    int rc = item->original->xWrite(file, data, amount, offset);
    event("write", item->kind, amount, rc);
    return rc;
}

static int observed_close(sqlite3_file *file) {
    ObservedFile *item = entry(file);
    file->pMethods = item->original;
    int rc = item->original->xClose(file);
    if (close(item->descriptor) != 0) exit(2);
    item->file = NULL;
    return rc;
}

static int observed_open(sqlite3_vfs *vfs, const char *name, sqlite3_file *file,
                         int flags, int *out_flags) {
    (void)vfs;
    int rc = base->xOpen(base, name, file, flags, out_flags);
    if (rc != SQLITE_OK) return rc;
    const char *kind = flags & SQLITE_OPEN_MAIN_DB ? "main" : "journal";
    if (!(flags & (SQLITE_OPEN_MAIN_DB | SQLITE_OPEN_MAIN_JOURNAL)) || !name) abort();
    for (size_t i = 0; i < 8; i++) {
        if (files[i].file) continue;
        ObservedFile *item = &files[i];
        item->file = file;
        item->original = file->pMethods;
        item->methods = *file->pMethods;
        item->kind = kind;
        item->descriptor = open(name, O_RDONLY | O_CLOEXEC | O_NOFOLLOW);
        if (item->descriptor < 0) exit(2);
        item->methods.xSync = observed_sync;
        item->methods.xWrite = observed_write;
        item->methods.xClose = observed_close;
        file->pMethods = &item->methods;
        return SQLITE_OK;
    }
    abort();
}

static int observed_delete(sqlite3_vfs *vfs, const char *name, int sync_directory) {
    (void)vfs;
    if (strict_policy) {
        if (poisoned) return SQLITE_IOERR_DELETE;
        int rc = flush(main_descriptor(), "before-delete");
        if (rc != SQLITE_OK) return rc;
    }
    int rc = base->xDelete(base, name, sync_directory);
    event("delete", "journal", sync_directory, rc);
    if (!strcmp(fault, "stop-unlink")) _exit(86);
    if (rc != SQLITE_OK) poisoned = 1;
    if (strict_policy && rc == SQLITE_OK) {
#ifndef OMIT_DELETE_BARRIER
        rc = flush(directory_fd, "delete-directory");
#endif
    }
    return rc;
}

static int sql(sqlite3 *db, const char *statement) {
    return sqlite3_exec(db, statement, NULL, NULL, NULL);
}

static int scalar(sqlite3 *db, const char *statement, int *value) {
    sqlite3_stmt *query = NULL;
    int rc = sqlite3_prepare_v2(db, statement, -1, &query, NULL);
    if (rc == SQLITE_OK) {
        rc = sqlite3_step(query);
        if (rc == SQLITE_ROW) {
            *value = sqlite3_column_int(query, 0);
            rc = SQLITE_OK;
        }
    }
    int final = sqlite3_finalize(query);
    return rc == SQLITE_OK ? final : rc;
}

static int entry_barrier(void) {
    if (!strict_policy) return SQLITE_OK;
#ifndef SKIP_ENTRY_BARRIER
    int rc = flush(main_descriptor(), "entry-main");
    if (rc != SQLITE_OK) return rc;
    return flush(directory_fd, "entry-directory");
#else
    return SQLITE_OK;
#endif
}

int main(int argc, char **argv) {
    setvbuf(stdout, NULL, _IOLBF, 0);
    check(sqlite3_initialize(), "initialize");
    base = sqlite3_vfs_find(NULL);
    if (!base) return 2;
    if (argc == 2 && !strcmp(argv[1], "info")) {
        Dl_info library;
        if (!dladdr((const void *)sqlite3_libversion, &library)) return 2;
        printf("{\"version\":\"%s\",\"source_id\":\"%s\",\"library\":\"%s\","
               "\"vfs\":\"%s\",\"default_full\":%d}\n", sqlite3_libversion(),
               sqlite3_sourceid(), library.dli_fname, base->zName,
               sqlite3_compileoption_used("DEFAULT_SYNCHRONOUS=2"));
        return 0;
    }
    if (argc != 6) return 2;
    const char *operation = argv[1], *path = argv[2], *profile = argv[3];
    const char *trigger = argv[4];
    fault = argv[5];
    strict_policy = !strcmp(profile, "strict");
    char directory[PATH_MAX];
    if (strlen(path) >= sizeof(directory)) return 2;
    strcpy(directory, path);
    char *slash = strrchr(directory, '/');
    if (!slash) return 2;
    *slash = '\0';
    directory_fd = open(directory, O_RDONLY | O_DIRECTORY | O_CLOEXEC | O_NOFOLLOW);
    if (directory_fd < 0) return 2;
    struct statfs filesystem;
    if (fstatfs(directory_fd, &filesystem) != 0) return 2;
    int local = (filesystem.f_flags & MNT_LOCAL) != 0;
#ifdef REPORT_NONLOCAL
    local = 0;
#endif
    printf("{\"filesystem\":\"%s\",\"local\":%d}\n", filesystem.f_fstypename, local);
    observer = *base;
    observer.pNext = NULL;
    observer.zName = "modaliser-recovery-observer";
    observer.xOpen = observed_open;
    observer.xDelete = observed_delete;
    check(sqlite3_vfs_register(&observer, 0), "register");
    sqlite3 *db = NULL;
    int create = !strcmp(operation, "init") || !strcmp(operation, "wrong-init");
    check(sqlite3_open_v2(path, &db, SQLITE_OPEN_READWRITE |
                         (create ? SQLITE_OPEN_CREATE : 0),
                         !strcmp(profile, "plain") ? NULL : observer.zName), "open");
    check(sqlite3_busy_timeout(db, 0), "timeout");
    if (strcmp(profile, "stock-off")) check(sql(db, "PRAGMA fullfsync=ON"), "fullfsync");
    if (create) {
        phase = "initialize";
        check(sql(db, "PRAGMA page_size=4096; PRAGMA journal_mode=DELETE;"
                      "PRAGMA synchronous=EXTRA; PRAGMA application_id=1296321585;"
                      "CREATE TABLE image(id INTEGER PRIMARY KEY, revision INTEGER, payload BLOB);"
                      "INSERT INTO image VALUES(1,0,zeroblob(20000));"), "fixture");
        if (!strcmp(operation, "wrong-init")) check(sql(db, "PRAGMA application_id=7"), "wrong id");
    } else if (!strcmp(operation, "crash")) {
        phase = "writer";
        check(sql(db, "PRAGMA synchronous=EXTRA; PRAGMA cache_size=1;"
                      "BEGIN IMMEDIATE; PRAGMA user_version=5;"
                      "UPDATE image SET revision=1,payload=CAST(replace(hex(zeroblob(10000)),"
                      "'0','X') AS BLOB);"), "spill");
        check(sqlite3_db_cacheflush(db), "cacheflush");
        _exit(85); /* Owned writer dies with the uncommitted real hot journal. */
    } else {
        phase = "recover";
        const char *first = !strcmp(trigger, "synchronous") ? "PRAGMA synchronous=EXTRA" :
                            !strcmp(trigger, "journal-mode") ? "PRAGMA journal_mode=DELETE" :
                            "PRAGMA application_id";
        int rc = sql(db, "BEGIN");
        /* Schema-reading configuration is characterized outside BEGIN too. */
        if (strcmp(trigger, "header")) rc = sql(db, "ROLLBACK");
        if (rc == SQLITE_OK) rc = sql(db, first);
        int application_id = -1, revision = -1;
        if (rc == SQLITE_OK) rc = scalar(db, "PRAGMA application_id", &application_id);
        int valid = rc == SQLITE_OK && application_id == 1296321585;
        if (valid) rc = scalar(db, "SELECT revision FROM image WHERE id=1", &revision);
        phase = "entry";
        if (rc == SQLITE_OK) rc = entry_barrier(); /* Also on post-playback format refusal. */
        int transaction_end = SQLITE_OK;
        if (!sqlite3_get_autocommit(db)) transaction_end = sql(db, "ROLLBACK");
        if (rc == SQLITE_OK) rc = transaction_end;
        int accepted = rc == SQLITE_OK && valid;
#ifndef IGNORE_BARRIER_ERROR
        accepted = accepted && !poisoned;
#endif
        if (accepted && !strcmp(operation, "commit")) {
            phase = "configure-write";
            check(sql(db, "PRAGMA synchronous=EXTRA; PRAGMA journal_mode=DELETE;"), "write settings");
            phase = "commit";
            rc = sql(db, "BEGIN IMMEDIATE; UPDATE image SET revision=revision+2; COMMIT");
            /* Keep this latch check even in IGNORE_BARRIER_ERROR: that mutation
             * tests entry failure permitting a later write, not its publication. */
            accepted = rc == SQLITE_OK && !poisoned;
            if (accepted) check(scalar(db, "SELECT revision FROM image", &revision), "read commit");
        }
        int sync_level = -1, fullfsync = -1, inside = -1;
        if (accepted) {
            check(scalar(db, "PRAGMA synchronous", &sync_level), "effective sync");
            check(scalar(db, "PRAGMA fullfsync", &fullfsync), "effective fullfsync");
            check(sql(db, "BEGIN"), "begin sync guard");
            inside = sql(db, "PRAGMA synchronous=EXTRA");
            check(sql(db, "ROLLBACK"), "end sync guard");
        }
        printf("{\"result\":true,\"rc\":%d,\"accepted\":%d,\"revision\":%d,"
               "\"poisoned\":%d,\"synchronous\":%d,\"fullfsync\":%d,\"inside_rc\":%d}\n",
               rc, accepted, revision, poisoned, sync_level, fullfsync, inside);
    }
    phase = "close";
    check(sqlite3_close(db), "close");
    check(sqlite3_vfs_unregister(&observer), "unregister");
    if (close(directory_fd) != 0) return 2;
    return 0;
}
