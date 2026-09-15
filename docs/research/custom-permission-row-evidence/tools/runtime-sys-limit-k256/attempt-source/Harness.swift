// Appended verbatim to the frozen SysSync.swift so its private generation
// contract is observable without reimplementing Swift Date string formatting.
extension SysSync {
    static func runEvidenceHarness() throws {
        let args = CommandLine.arguments
        guard args.count == 4, ["describe", "generate", "cached"].contains(args[1]) else {
            throw NSError(domain: "RuntimeSysUsage", code: 2)
        }
        let bundle = args[2], config = args[3]
        guard let expected = fingerprint(of: bundle) else {
            throw NSError(domain: "EmptyBundle", code: 1)
        }
        if args[1] != "describe" {
            let canonical = URL(fileURLWithPath: config).resolvingSymlinksInPath().path
            let temporary = URL(fileURLWithPath: NSTemporaryDirectory()).resolvingSymlinksInPath().path
            guard canonical == config,
                canonical.hasPrefix("/private/tmp/") || canonical.hasPrefix(temporary + "/")
            else { throw NSError(domain: "OwnedScratchRequired", code: 1) }
            let fm = FileManager.default
            let marker = config + "/.runtime-sys-owned"
            if args[1] == "generate" {
                guard !fm.fileExists(atPath: config) else {
                    throw NSError(domain: "ExclusiveGenerationRequired", code: 1)
                }
                try fm.createDirectory(atPath: config, withIntermediateDirectories: false)
                try "k254".write(toFile: marker, atomically: false, encoding: .utf8)
            } else {
                guard try String(contentsOfFile: marker, encoding: .utf8) == "k254" else {
                    throw NSError(domain: "OwnedScratchRequired", code: 1)
                }
            }
            guard sync(bundleSchemeDir: bundle, userConfigDir: config) == config + "/sys/scheme" else {
                throw NSError(domain: "GenerationFailed", code: 1)
            }
        }
        let value = ["fingerprint": expected, "readme": readme]
        let data = try JSONSerialization.data(withJSONObject: value, options: [.sortedKeys])
        FileHandle.standardOutput.write(data)
        FileHandle.standardOutput.write(Data([10]))
    }
}

do {
    try SysSync.runEvidenceHarness()
} catch {
    FileHandle.standardError.write(Data("\(error)\n".utf8))
    exit(1)
}
