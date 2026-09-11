# plan-k1

## Goal

Establish the required behavior and validation for installing or updating the
Modaliser VSCode companion without interrupting active Groves.

## Context

The existing installation decision is ADR-0028. The root brief carries the
relevant source evidence and the requirements this session settled.

## Done when

The required live behavior, interruption boundaries, and test seams are settled,
and any remaining design or implementation work has a concrete next leaf.

## Notes

The requirements are settled; no full grilling is warranted. Technical evidence,
design, and planning are separate follow-up leaves because migration of an
already active companion is not yet a proven mechanism. No live-installation
implementation or real-editor test is claimed by this requirements leaf.

## Decisions (running log)

The user requires live extension installation: "I cannot restart VSCode because I
virtually always have groves running. So the installation of the vscode extension
needs to be a live reload." Preserving those running Groves is the reason for the
requirement; a workflow that depends on restarting VS Code does not satisfy it.

The user settled the interruption boundary: "Reload only the Modaliser companion;
preserve the window and shared extension host." Restarting VS Code, reloading a
window, or restarting its shared extension host cannot be an install or upgrade
step, including an automatic fallback. Other extensions and running Groves must
remain undisturbed.

The scope carries that requirement through the existing Modaliser and developer
installation entry points, including a running legacy companion and subsequent
updates. Disk installation is not evidence of live activation. A brief pause of
the companion itself is compatible with the user's selected boundary.

The remaining uncertainty is technical: the native VSCode replacement path
refuses activated extensions, while the currently shipped companion has no owned
reload lifecycle. Preserve that uncertainty as evidence work ahead of design;
do not prescribe a shared-host restart or declare a VSIX install sufficient.

The user agreed the proposed test seams: "Yes, use those test seams." The root
brief records installer and companion lifecycle coverage, plus isolated VSCode
checks showing the requested build live while windows, shared extension hosts,
other extensions, terminals, and Groves remain uninterrupted. This agreement
binds the later design and implementation sessions.

The user explicitly requires testanyware: "Make sure to test these using
testanyware so you don't interfere with my running sessions." All real-editor
installation, migration, upgrade, and reload experiments must use isolated
testanyware VM clones. This requirement is recorded in the root brief and every
new leaf that could perform or commission those checks.
