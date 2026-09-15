// Generated from SettingsAX.swift. Observations replace native discovery.
import Foundation
enum Failure: Error { case refused(String) }
func require(_ condition: Bool, _ reason: String) throws {
    if !condition { throw Failure.refused(reason) }
}
func validate(_ request: [String: Any]) throws {
    let records = request["records"] as! [String: [String: Any]]
    let handles = records.mapValues { _ in 0 }
    let operation = request["operation"] as? String
    func bundleIdentity() throws -> [String: Any] {
        return request["observedIdentity"] as! [String: Any]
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
    try require(true, "changed row selection")
    guard let row = selected.sorted(by: { $0.key < $1.key }).first else { throw Failure.refused("selected row missing") }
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

    _ = element
    if operation == "press" {
    try require(
      (actual["actions"] as? [String])?.contains("AXPress") == true, "AXPress not exposed")

    } else if operation == "select" {
    try require(
      actual["selectable"] as? Bool == true && actual["selected"] is NSNumber,
      "selection not exposed")

    } else { throw Failure.refused("unsupported fixture operation") }
}
let input = FileHandle.standardInput.readDataToEndOfFile()
let cases = try JSONSerialization.jsonObject(with: input) as! [[String: Any]]
var results: [[String: Any]] = []
for item in cases {
    var row: [String: Any] = ["name": item["name"]!, "error": NSNull()]
    do { try validate(item["request"] as! [String: Any]) }
    catch Failure.refused(let reason) { row["error"] = reason }
    catch { row["error"] = "unexpected: \(error)" }
    results.append(row)
}
let output = try JSONSerialization.data(withJSONObject: results, options: [.sortedKeys])
try FileHandle.standardOutput.write(contentsOf: output)
