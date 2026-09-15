// Guest-only native transport adapted from history/PermissionStimulus.swift.
// stdin/stdout: one JSON request/result; stderr: fallible native-call prefix.
import AppKit
import ApplicationServices
import CryptoKit
import Foundation
import Security

enum Failure: Error { case refused(String) }
func require(_ condition: Bool, _ reason: String) throws {
  if !condition { throw Failure.refused(reason) }
}
func emit(_ value: [String: Any], to handle: FileHandle = .standardOutput) throws {
  let bytes = try JSONSerialization.data(withJSONObject: value, options: [.sortedKeys])
  try handle.write(contentsOf: bytes + Data([10]))
}
func attr(_ element: AXUIElement, _ name: String) throws -> CFTypeRef? {
  var value: CFTypeRef?
  try emit(
    ["phase": "attribute-enter", "attribute": name, "time": ProcessInfo.processInfo.systemUptime],
    to: .standardError)
  let error = AXUIElementCopyAttributeValue(element, name as CFString, &value)
  try emit(
    [
      "phase": "attribute-return", "attribute": name, "error": error.rawValue,
      "time": ProcessInfo.processInfo.systemUptime,
    ], to: .standardError)
  if error == .noValue || error == .attributeUnsupported { return nil }
  try require(error == .success, "incomplete AX read \(name): \(error.rawValue)")
  return value
}
func bundleIdentity() throws -> [String: Any] {
  let path = "/Applications/Modaliser.app"
  guard let bundle = Bundle(path: path), let executable = bundle.executableURL,
    let identifier = bundle.bundleIdentifier
  else { throw Failure.refused("installed bundle unavailable") }
  var code: SecStaticCode?
  try require(
    SecStaticCodeCreateWithPath(URL(fileURLWithPath: path) as CFURL, [], &code) == errSecSuccess,
    "static code unavailable")
  guard let code else { throw Failure.refused("static code missing") }
  try require(SecStaticCodeCheckValidity(code, [], nil) == errSecSuccess, "invalid signature")
  var requirement: SecRequirement?
  try require(
    SecCodeCopyDesignatedRequirement(code, [], &requirement) == errSecSuccess,
    "designated requirement unavailable")
  guard let requirement else { throw Failure.refused("missing designated requirement") }
  var text: CFString?
  try require(
    SecRequirementCopyString(requirement, [], &text) == errSecSuccess,
    "requirement string unavailable")
  let digest = SHA256.hash(data: try Data(contentsOf: executable)).map {
    String(format: "%02x", $0)
  }.joined()
  return [
    "path": path, "bundleID": identifier, "requirement": text as String? ?? "", "sha256": digest,
  ]
}
func run(_ request: [String: Any]) throws -> [String: Any] {
  if request["operation"] as? String == "clock" {
    return ["uptime": ProcessInfo.processInfo.systemUptime]
  }
  if request["operation"] as? String == "identity" { return try bundleIdentity() }
  guard let settingsPID = request["settingsPID"] as? Int32,
    let codePID = request["codePID"] as? Int32,
    let settings = NSRunningApplication(processIdentifier: settingsPID),
    let code = NSRunningApplication(processIdentifier: codePID)
  else { throw Failure.refused("missing pinned processes") }
  try require(
    settings.bundleIdentifier == "com.apple.systempreferences"
      && code.bundleIdentifier == "com.microsoft.VSCode",
    "wrong pinned applications")
  try require(
    NSWorkspace.shared.frontmostApplication?.processIdentifier == codePID, "Code focus required")
  let started = ProcessInfo.processInfo.systemUptime
  guard let deadline = request["deadline"] as? Double, deadline > started, deadline <= started + 15
  else {
    throw Failure.refused("missing semantic time budget")
  }
  let app = AXUIElementCreateApplication(settingsPID)
  guard let windows = try attr(app, "AXWindows") as? [AXUIElement] else {
    throw Failure.refused("windows unavailable")
  }
  var count = 0
  var handles: [String: AXUIElement] = [:]
  var records: [String: [String: Any]] = [:]
  func walk(_ element: AXUIElement, key: String, depth: Int) throws -> [String: Any] {
    count += 1
    try require(count <= 1200 && depth <= 24, "bounded Settings tree exceeded")
    try require(ProcessInfo.processInfo.systemUptime < deadline, "semantic discovery deadline")
    var record: [String: Any] = ["key": key]
    for (field, name) in [
      ("role", "AXRole"), ("title", "AXTitle"), ("identifier", "AXIdentifier"),
      ("label", "AXDescription"), ("enabled", "AXEnabled"), ("value", "AXValue"),
      ("selected", "AXSelected"),
    ] {
      if let value = try attr(element, name), value is String || value is NSNumber {
        record[field] = value
      }
    }
    if record["role"] as? String == "AXCheckBox", let value = record["value"] as? NSNumber,
      CFGetTypeID(value) == CFBooleanGetTypeID()
    {
      record["value"] = value.intValue
    }
    if let url = try attr(element, "AXURL") as? URL {
      record["url"] = url.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
    }
    var actions: CFArray?
    // https://developer.apple.com/documentation/applicationservices/1462053-axuielementcopyactionnames
    let actionError = AXUIElementCopyActionNames(element, &actions)
    try require(actionError == .success, "incomplete actions: \(actionError.rawValue)")
    record["actions"] = actions as? [String] ?? []
    if let title = record["title"] as? String, !title.isEmpty { record["label"] = title }
    var settable = DarwinBoolean(false)
    // https://developer.apple.com/documentation/applicationservices/1459972-axuielementisattributesettable
    let selectionError = AXUIElementIsAttributeSettable(
      element, kAXSelectedAttribute as CFString, &settable)
    try require(
      selectionError == .success || selectionError == .attributeUnsupported,
      "selection exposure unavailable: \(selectionError.rawValue)")
    record["selectable"] = selectionError == .success && settable.boolValue
    handles[key] = element
    records[key] = record
    var children: [[String: Any]] = []
    if let value = try attr(element, "AXChildren") {
      guard let elements = value as? [AXUIElement] else {
        throw Failure.refused("invalid children")
      }
      for (i, child) in elements.enumerated() {
        children.append(try walk(child, key: "\(key).\(i)", depth: depth + 1))
      }
    }
    record["children"] = children
    return record
  }
  var roots: [[String: Any]] = []
  for (i, window) in windows.enumerated() {
    roots.append(try walk(window, key: String(i), depth: 0))
  }
  try require(
    NSWorkspace.shared.frontmostApplication?.processIdentifier == codePID,
    "focus changed during discovery")
  let operation = request["operation"] as? String
  if operation == "snapshot" {
    return ["complete": true, "roots": roots, "frontPID": codePID, "settingsPID": settingsPID]
  }
  guard let target = request["target"] as? [String: Any], let key = target["key"] as? String,
    let element = handles[key], let actual = records[key]
  else { throw Failure.refused("missing target") }
  for field in [
    "role", "title", "identifier", "label", "url", "enabled", "selected", "selectable", "value",
    "actions",
  ] {
    let before = target[field] as? NSObject
    let after = actual[field] as? NSObject
    try require(before == after, "stale semantic target: \(field)")
  }
  if operation == "press" { try require(actual["enabled"] as? Bool == true, "disabled target") }
  if let expected = request["identity"] as? [String: String] {
    let observed = try bundleIdentity()
    for field in ["path", "bundleID", "requirement", "sha256"] {
      try require(observed[field] as? String == expected[field], "installed identity changed")
    }
  } else {
    throw Failure.refused("missing identity contract")
  }
  try require(
    records.values.filter { $0["identifier"] as? String == "Modaliser_Toggle" }.count <= 1,
    "duplicate permission checkbox")
  if let parents = target["parents"] as? [[String: String]] {
    var ancestor = key
    for parent in parents {
      guard let dot = ancestor.lastIndex(of: ".") else {
        throw Failure.refused("parent chain changed")
      }
      ancestor = String(ancestor[..<dot])
      try require(
        parent["key"] == ancestor && records[ancestor]?["role"] as? String == parent["role"],
        "parent relation changed")
    }
  } else {
    throw Failure.refused("missing semantic parent chain")
  }
  let label = actual["label"] as? String
  let parentChain = target["parents"] as? [[String: String]] ?? []
  if operation == "press", label == "Remove",
    !parentChain.contains(where: { $0["role"] == "AXSheet" })
  {
    guard let group = parentChain.first?["key"] else {
      throw Failure.refused("missing permission group")
    }
    let selected = records.filter { entry in
      entry.key.hasPrefix(group + ".") && entry.value["selected"] as? Bool == true
        && ["AXRow", "AXColumn"].contains(entry.value["role"] as? String ?? "")
    }
    try require(selected.count == 1, "changed row selection")
    guard let row = selected.first else { throw Failure.refused("selected row missing") }
    try require(
      row.value["url"] as? String == "file:///Applications/Modaliser.app",
      "selected row identity changed")
    try require(
      records.contains {
        $0.key.hasPrefix(row.key + ".") && $0.value["identifier"] as? String == "Modaliser_Toggle"
      },
      "selected checkbox association changed")
  }
  if operation == "press", label == "Add" {
    try require(
      !records.values.contains {
        $0["identifier"] as? String == "Modaliser_Toggle"
          || $0["url"] as? String == "file:///Applications/Modaliser.app"
      }, "row reappeared before Add")
  }
  if operation == "press", label == "Open" {
    guard let sheet = parentChain.first(where: { $0["role"] == "AXSheet" })?["key"] else {
      throw Failure.refused("Open outside picker")
    }
    try require(
      records.filter {
        $0.key.hasPrefix(sheet + ".")
          && $0.value["url"] as? String == "file:///Applications/Modaliser.app"
          && $0.value["selected"] as? Bool == true
          && ["AXRow", "AXColumn"].contains($0.value["role"] as? String ?? "")
      }.count == 1, "picker identity changed before Open")
  }
  try require(ProcessInfo.processInfo.systemUptime < deadline, "semantic mutation deadline")
  let error: AXError
  switch operation {
  case "press":
    try require(
      (actual["actions"] as? [String])?.contains("AXPress") == true, "AXPress not exposed")
    try emit(
      [
        "phase": "native-enter", "operation": operation ?? "", "target": actual,
        "time": ProcessInfo.processInfo.systemUptime,
      ], to: .standardError)
    error = AXUIElementPerformAction(element, kAXPressAction as CFString)
  case "select":
    try require(
      actual["selectable"] as? Bool == true && actual["selected"] is NSNumber,
      "selection not exposed")
    // https://developer.apple.com/documentation/applicationservices/kaxselectedattribute
    try emit(
      [
        "phase": "native-enter", "operation": operation ?? "", "target": actual,
        "time": ProcessInfo.processInfo.systemUptime,
      ], to: .standardError)
    error = AXUIElementSetAttributeValue(element, kAXSelectedAttribute as CFString, kCFBooleanTrue)
  default: throw Failure.refused("expected identity, snapshot, press or select")
  }
  let result: [String: Any] = [
    "error": error.rawValue, "time": ProcessInfo.processInfo.systemUptime,
    "frontPID": NSWorkspace.shared.frontmostApplication?.processIdentifier ?? 0,
  ]
  try emit(["phase": "native-return", "receipt": result], to: .standardError)
  try require(
    NSWorkspace.shared.frontmostApplication?.processIdentifier == codePID,
    "focus changed during action")
  return result
}
do {
  let input = FileHandle.standardInput.readDataToEndOfFile()
  guard let request = try JSONSerialization.jsonObject(with: input) as? [String: Any] else {
    throw Failure.refused("expected JSON object")
  }
  try emit(run(request))
} catch {
  do { try emit(["error": String(describing: error)], to: .standardError) } catch {}
  exit(1)
}
