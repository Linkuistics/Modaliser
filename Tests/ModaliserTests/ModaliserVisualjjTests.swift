import Foundation
import Testing

@testable import Modaliser

@Suite("VisualJJ action through inert transport and dialog seams")
struct ModaliserVisualjjTests {
    private func run(
        capability: String = "[\"focus-visualjj\"]", peer: String = "\"/tmp/k15-peer.sock\"",
        protocolVersion: Int = 1, focused: Bool = true, send: String = "#t",
        missingPointer: Bool = false, changePointer: Bool = false
    ) throws -> SchemeEngine {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: directory) }
        let pointer = directory.appendingPathComponent("focused")
        try "/tmp/k15-peer.sock\n".write(to: pointer, atomically: true, encoding: .utf8)
        let reply = """
        {"result":{"protocol":\(protocolVersion),"focused":\(focused),"peer":\(peer),
        "capabilities":\(capability),"workspace":null,"terminals":[],"editors":[]}}
        """
        let encoder = JSONEncoder()
        encoder.outputFormatting = .withoutEscapingSlashes
        let literal = String(data: try encoder.encode(reply), encoding: .utf8)!
        let engine = try SchemeEngine()
        try engine.evaluate("""
          (import (prefix (modaliser apps vscode) code:)
                  (only (modaliser json) json-parse)
                  (only (modaliser dialogs) current-dialog-runner))
          (define queries '()) (define sends '()) (define messages '())
          (current-dialog-runner
            (lambda (command callback . options) (set! messages (cons command messages))))
          (code:current-vscode-socket-pointer-path \(missingPointer ? "#f" : "\"\(pointer.path)\""))
          (code:current-vscode-query-runner
            (lambda (p m x)
              (set! queries (cons (list p m x) queries))
              \(changePointer ? "(code:current-vscode-socket-pointer-path #f)" : "#f")
              (json-parse \(literal))))
          (code:current-vscode-notify-runner
            (lambda (p m x) (set! sends (cons (list p m x) sends)) \(send)))
          (code:focus-visualjj)
          """)
        return engine
    }

    @Test func sendsOnlyToTheFreshAnsweringPeerEvenAfterPointerChanges() throws {
        let engine = try run(capability: "[123,\"unknown\",\"focus-visualjj\"]", changePointer: true)
        #expect(try engine.evaluate("(equal? queries '((\"/tmp/k15-peer.sock\" \"parts\" ())))") == .true)
        #expect(try engine.evaluate("(equal? sends '((\"/tmp/k15-peer.sock\" \"focus-visualjj\" ())))") == .true)
        #expect(try engine.evaluate("(null? messages)") == .true)
    }

    @Test(arguments: ["null", "false", "{}", "[]", "\"focus-visualjj\"", "[\"focus-visualjj-other\"]"])
    func oldOrMalformedCapabilityExplainsWithoutSending(_ capability: String) throws {
        let engine = try run(capability: capability)
        #expect(try engine.evaluate("(null? sends)") == .true)
        #expect(try engine.evaluate("(length queries)") == .fixnum(1))
        #expect(try engine.evaluate("(length messages)") == .fixnum(1))
        #expect(try engine.evaluate("(car messages)").description.contains("does not support"))
    }

    @Test(arguments: ["null", "false", "7", "\"\"", "\"/tmp/other.sock\""])
    func malformedOrMismatchedPeerIsRejected(_ peer: String) throws {
        let engine = try run(peer: peer)
        #expect(try engine.evaluate("(null? sends)") == .true)
        #expect(try engine.evaluate("(car messages)").description.contains("compatible companion"))
    }

    @Test func missingPointerDoesNotQueryOrSend() throws {
        let engine = try run(missingPointer: true)
        #expect(try engine.evaluate("(null? queries)") == .true)
        #expect(try engine.evaluate("(null? sends)") == .true)
        #expect(try engine.evaluate("(length messages)") == .fixnum(1))
    }

    @Test func rejectsProtocolAndFocusSkew() throws {
        for engine in [try run(protocolVersion: 2), try run(focused: false)] {
            #expect(try engine.evaluate("(null? sends)") == .true)
            #expect(try engine.evaluate("(length messages)") == .fixnum(1))
        }
    }

    @Test(arguments: ["#f", "(error \"send failed\")"])
    func failedSendExplainsWithoutRetry(_ send: String) throws {
        let engine = try run(send: send)
        #expect(try engine.evaluate("(length sends)") == .fixnum(1))
        #expect(try engine.evaluate("(length queries)") == .fixnum(1))
        #expect(try engine.evaluate("(car messages)").description.contains("could not be delivered"))
    }
}
