# Companion installation

The companion is installed on explicit request, then the user restarts VSCode
at a convenient point to load the installed code. Preserving all running windows
and extension hosts across an upgrade is not an installation requirement.
The delivery, consent, and complexity trade-off are recorded in
[the companion packaging decision](../adr/0028-companion-extension-ships-in-the-app-and-installs-on-request.md).

## Installation outcome

The released app carries a companion payload built from source during packaging.
Its confirmed install action and the source-checkout installer share the
installation logic. Released-app users need neither a checkout, npm, nor a
separately installed `code` PATH shim. The source-checkout entry point builds
before installing and requires the development toolchain.

Installation reports whether the payload was copied successfully and instructs
the user to restart VSCode. It does not restart the editor automatically.
Installed bytes and active behavior remain different facts: existing windows may
still serve the old companion until the user restarts. A successful copy or
completion marker is not an acknowledgment from a running window.

The install row uses the installed package version and completion marker. This
is a disk check; it does not distinguish changed builds sharing a package version
or diagnose disabled extensions, profile coverage, or runtime failures. The
current destination is VSCode's standard extensions directory; no live activation
across every editor variant, profile, or open window is promised.

## Runtime and verification boundary

The companion retains its existing activation/deactivation lifecycle and bounded
parts/focus protocol. There is no separately installed successor, companion-owned
reload manager, or legacy-coexistence namespace. Peer/token targeting remains as
specified in [VSCode window parts](vscode-window-parts.md).

Installation checks use the existing payload input, recording shell runner, and
temporary filesystem roots. Companion checks use its existing environment seam
and temporary sockets. Real-editor tests use testanyware in an owned isolated
clone and leave the developer's live sessions undisturbed.

[The platform survey](../research/companion-live-install-a.md) distinguishes native
installation from active replacement. No real-editor migration result was
collected; those proposed experiments are not pending acceptance work for the
retained installation flow.
