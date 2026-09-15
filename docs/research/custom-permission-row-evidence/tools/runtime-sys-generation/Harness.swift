import Darwin

// Appended verbatim to the frozen SysSync.swift so its private generation
// contract is observable without reimplementing Swift Date string formatting.
extension SysSync {
    // POSIX canonical paths retain /private/tmp consistently before and after creation.
    // https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man3/realpath.3.html
    private static func evidenceCanonicalPath(_ path: String) -> String? {
        var buffer = [CChar](repeating: 0, count: Int(PATH_MAX))
        guard realpath(path, &buffer) != nil else { return nil }
        return String(cString: buffer)
    }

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
            let parent = (config as NSString).deletingLastPathComponent
            guard evidenceCanonicalPath(parent) == parent,
                let temporary = evidenceCanonicalPath(NSTemporaryDirectory()),
                config.hasPrefix("/private/tmp/") || config.hasPrefix(temporary + "/")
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
                guard evidenceCanonicalPath(config) == config,
                    try String(contentsOfFile: marker, encoding: .utf8) == "k254" else {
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
