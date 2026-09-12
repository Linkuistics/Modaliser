// Headless design probe. No production linkage, AX, or nonzero signal.
#include <errno.h>
#include <libproc.h>
#include <signal.h>
#include <stdint.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/un.h>

struct peer_identity {
    audit_token_t token;
    uint64_t start_sec;
    uint64_t start_usec;
};

enum verdict { PEER_PRESENT = 0, PEER_ENDED = 1, PEER_UNKNOWN = 2 };

static int birth(pid_t pid, struct proc_bsdinfo *info) {
    memset(info, 0, sizeof(*info));
    int size = proc_pidinfo(pid, PROC_PIDTBSDINFO, 0, info, sizeof(*info));
    return size == sizeof(*info) && info->pbi_pid == (uint32_t)pid;
}

int capture_peer(int fd, struct peer_identity *identity) {
    socklen_t size = sizeof(identity->token);
    memset(identity, 0, sizeof(*identity));
    if (getsockopt(fd, SOL_LOCAL, LOCAL_PEERTOKEN, &identity->token, &size) != 0 ||
        size != sizeof(identity->token) || identity->token.val[5] == 0) return 0;
    struct proc_bsdinfo info;
    if (!birth((pid_t)identity->token.val[5], &info)) return 0;
    char path[PROC_PIDPATHINFO_MAXSIZE];
    // Only SUCCESS is usable here: ESRCH also has executable-path meanings.
    if (proc_pidpath_audittoken(&identity->token, path, sizeof(path)) <= 0) return 0;
    identity->start_sec = info.pbi_start_tvsec;
    identity->start_usec = info.pbi_start_tvusec;
    return 1;
}

int same_identity(const struct peer_identity *a, const struct peer_identity *b) {
    return memcmp(&a->token, &b->token, sizeof(a->token)) == 0 &&
        a->start_sec == b->start_sec && a->start_usec == b->start_usec;
}

// Pure classifier also admits deliberate observation-failure controls.
int classify_peer(const struct peer_identity *old, int valid_birth,
                  uint64_t sec, uint64_t usec, int zero_signal_error) {
    if (old->token.val[5] == 0 || (old->start_sec == 0 && old->start_usec == 0))
        return PEER_UNKNOWN;
    if (valid_birth && (sec != old->start_sec || usec != old->start_usec))
        return PEER_ENDED;
    if (zero_signal_error == ESRCH) return PEER_ENDED;
    if (valid_birth && zero_signal_error == 0) return PEER_PRESENT;
    return PEER_UNKNOWN;
}

int observe_peer(const struct peer_identity *old) {
    if (old->token.val[5] == 0) return PEER_UNKNOWN;
    struct proc_bsdinfo info;
    int valid_birth = birth((pid_t)old->token.val[5], &info);
    // This is an existence/permission check, not a delivered signal.
    int error = kill((pid_t)old->token.val[5], 0) == 0 ? 0 : errno;
    return classify_peer(old, valid_birth, info.pbi_start_tvsec,
                         info.pbi_start_tvusec, error);
}
