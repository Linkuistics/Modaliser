#include <CommonCrypto/CommonDigest.h>
#include <sys/acl.h>
#include <sys/stat.h>
#include <sys/xattr.h>
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Read-only macOS metadata. Errors and bounded allocation limits refuse. */
static void fail(const char *operation) {
    fprintf(stderr, "%s: %s\n", operation, strerror(errno));
    exit(1);
}
static void *allocate(ssize_t size) {
    if (size < 0) fail("metadata read");
    if (size > 128 * 1024 * 1024) { errno = EFBIG; fail("metadata exceeds 128 MiB"); }
    void *buffer = calloc((size_t)size + 1, 1);
    if (!buffer) fail("allocate");
    return buffer;
}
static void hex(const void *buffer, size_t size) {
    const unsigned char *bytes = buffer;
    putchar('"');
    for (size_t i = 0; i < size; i++) printf("%02x", bytes[i]);
    putchar('"');
}
int main(int argc, char **argv) {
    if (argc != 2 || argv[1][0] != '/') { fprintf(stderr, "Usage: metadata-reader ABSOLUTE_PATH\n"); return 2; }
    const char *path = argv[1];
    struct stat before, after;
    filesec_t security = filesec_init();
    if (!security) fail("filesec_init");
    if (lstatx_np(path, &before, security)) fail("lstatx_np");
    if (!S_ISREG(before.st_mode) && !S_ISDIR(before.st_mode) && !S_ISLNK(before.st_mode)) {
        errno = EINVAL; fail("unsupported file type");
    }
    /* SDK 27.0 sys/xattr.h: no final-link dereference; include compression attrs.
       https://github.com/apple-oss-distributions/xnu/blob/main/bsd/sys/xattr.h */
    const int options = XATTR_NOFOLLOW | XATTR_SHOWCOMPRESSION;
    ssize_t names_size = listxattr(path, NULL, 0, options);
    if (names_size > 16 * 1024 * 1024) { errno = EFBIG; fail("xattr names exceed 16 MiB"); }
    char *names = allocate(names_size);
    if (listxattr(path, names, (size_t)names_size, options) != names_size) {
        errno = EAGAIN; fail("xattr names changed or unreadable");
    }
    /* Query absence only after successful lstatx; acl_get_link_np conflates
       absent ACL and absent path as ENOENT. Keep failures distinct from absence.
       https://github.com/apple-oss-distributions/Libc/blob/main/gen/filesec.c */
    int acl_present = 0;
    if (filesec_query_property(security, FILESEC_ACL, &acl_present)) fail("ACL presence");
    acl_t acl = NULL;
    ssize_t acl_size = 0;
    char *acl_text = NULL;
    if (acl_present) {
        if (filesec_get_property(security, FILESEC_ACL, &acl) || !acl || acl == _FILESEC_REMOVE_ACL) fail("ACL property");
        acl_text = acl_to_text(acl, &acl_size);
        if (!acl_text || acl_size < 0) fail("acl_to_text");
        if (acl_size > 16 * 1024 * 1024) { errno = EFBIG; fail("ACL exceeds 16 MiB"); }
    }
    printf("{\"version\":2,\"mode\":%u,\"uid\":%u,\"gid\":%u,\"flags\":%u,\"acl\":",
           (unsigned)before.st_mode, (unsigned)before.st_uid, (unsigned)before.st_gid, (unsigned)before.st_flags);
    hex(acl_text, (size_t)acl_size);
    printf(",\"xattrs\":[");
    size_t total = 0;
    for (size_t offset = 0; offset < (size_t)names_size;) {
        size_t length = strnlen(names + offset, (size_t)names_size - offset);
        if (!length || length == (size_t)names_size - offset) { errno = EINVAL; fail("invalid xattr name list"); }
        const char *name = names + offset;
        ssize_t size = getxattr(path, name, NULL, 0, 0, options);
        if (size > 128 * 1024 * 1024) fprintf(stderr, "xattr %s reports %zd bytes\n", name, size);
        void *value = allocate(size);
        total += (size_t)size;
        if (total > 256 * 1024 * 1024) { errno = EFBIG; fail("aggregate metadata exceeds 256 MiB"); }
        if (getxattr(path, name, value, (size_t)size, 0, options) != size) {
            errno = EAGAIN; fail("xattr value changed or unreadable");
        }
        if (offset) putchar(',');
        /* The full value is bounded below CC_LONG's range before hashing.
           SDK 27.0 CommonDigest.h; Apple declares CC_SHA256 since macOS 10.4:
           https://github.com/apple-oss-distributions/CommonCrypto/blob/main/include/CommonDigest.h */
        unsigned char digest[CC_SHA256_DIGEST_LENGTH];
        if (!CC_SHA256(value, (CC_LONG)size, digest)) { errno = EIO; fail("SHA-256"); }
        printf("{\"nameHex\":"); hex(name, length);
        printf(",\"bytes\":%zu,\"sha256\":", (size_t)size);
        hex(digest, sizeof(digest)); putchar('}');
        free(value);
        offset += length + 1;
    }
    printf("]}\n");
    free(names);
    if (acl_text) acl_free(acl_text);
    if (acl) acl_free(acl);
    filesec_free(security);
    if (lstat(path, &after)) fail("final lstat");
    if (before.st_dev != after.st_dev || before.st_ino != after.st_ino ||
        before.st_size != after.st_size || before.st_mode != after.st_mode ||
        before.st_uid != after.st_uid || before.st_gid != after.st_gid || before.st_flags != after.st_flags ||
        before.st_mtimespec.tv_sec != after.st_mtimespec.tv_sec || before.st_mtimespec.tv_nsec != after.st_mtimespec.tv_nsec ||
        before.st_ctimespec.tv_sec != after.st_ctimespec.tv_sec || before.st_ctimespec.tv_nsec != after.st_ctimespec.tv_nsec) {
        errno = EAGAIN; fail("metadata changed during read");
    }
    if (fflush(stdout) || ferror(stdout)) fail("stdout");
    return 0;
}
