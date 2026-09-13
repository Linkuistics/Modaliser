# Callback lifetime review

The one bounded independent reader examined the callback route, its native
wrapper, route checks and host-owner dependency. Graph project discovery and
coverage were unavailable, so its evidence was exact source and an isolated
Swift probe. It changed no shared files and ran no GUI work.

## Finding

P2: setting the current callback entry to nil destroys its captures while
Swift's exclusive modification of that property remains active. A capture's
deinitializer that synchronously installs a new route crashes an unoptimized
build with a simultaneous-access violation. Optimization masks the crash.
The existing checks did not exercise capture-destruction reentry.

## Reconciliation

Actionable. The main-thread, bounded-signal contract permits this reentry;
thread confinement alone does not avoid Swift exclusivity. A retained entry
now survives the property mutation and releases after it. The dedicated
reentrant probe covers both capture destruction and self-retirement during an
active callback, in debug and optimized builds. The before-fix runtime failure
and after-fix results are retained separately.

This local lifetime correction is conclusively checked through that executable
seam and does not require a second in-session reader. The wider carrier design
still owes its separate live review once earned.
