import AppKit
import ApplicationServices
import Foundation

// Observation only: compare the guest agent's and Code's process contexts.
enum ProbeError: Error { case usage, ambiguousApplication(Int) }
guard CommandLine.arguments == [CommandLine.arguments[0], "--owned-guest"] else { throw ProbeError.usage }
let applications = NSRunningApplication.runningApplications(withBundleIdentifier: "com.microsoft.VSCode")
guard applications.count == 1, let code = applications.first else {
    throw ProbeError.ambiguousApplication(applications.count)
}
let application = AXUIElementCreateApplication(code.processIdentifier)
var role: CFTypeRef?
let roleError = AXUIElementCopyAttributeValue(application, "AXRole" as CFString, &role)
let data = try JSONSerialization.data(withJSONObject: [
    "pid": ProcessInfo.processInfo.processIdentifier,
    "parentPid": getppid(),
    "trusted": AXIsProcessTrusted(),
    "codePid": code.processIdentifier,
    "roleError": roleError.rawValue,
    "role": role as? String ?? "",
    "time": Date().timeIntervalSince1970,
], options: [.sortedKeys])
FileHandle.standardOutput.write(data)
FileHandle.standardOutput.write(Data([10]))
