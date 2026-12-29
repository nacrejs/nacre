import AppKit
import Nacre

private final class EventProbeWindow: NSWindow {
    var received: NSEvent?
    override func sendEvent(_ event: NSEvent) {
        received = event
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    let runtime = NacreRuntime()

    func applicationWillFinishLaunching(_ notification: Notification) {
        let probe = NacreModule(name: "acceptance-event-probe")
        var probeWindow: EventProbeWindow?
        probe.addMethod("pumpMouseEvent") { args in
            let x = (args.count > 0 ? (args[0] as? NSNumber)?.doubleValue : nil) ?? 10
            let y = (args.count > 1 ? (args[1] as? NSNumber)?.doubleValue : nil) ?? 10
            let clickCount = (args.count > 2 ? (args[2] as? NSNumber)?.intValue : nil) ?? 1
            let win: EventProbeWindow
            if let existing = probeWindow {
                win = existing
            } else {
                win = EventProbeWindow(
                    contentRect: NSRect(x: 0, y: 0, width: 120, height: 80),
                    styleMask: [.titled],
                    backing: .buffered,
                    defer: false
                )
                win.isReleasedWhenClosed = false
                probeWindow = win
            }
            win.received = nil
            guard let ev = NSEvent.mouseEvent(
                with: .leftMouseDown,
                location: NSPoint(x: x, y: y),
                modifierFlags: [],
                timestamp: ProcessInfo.processInfo.systemUptime,
                windowNumber: win.windowNumber,
                context: nil,
                eventNumber: clickCount,
                clickCount: clickCount,
                pressure: 1.0
            ) else {
                return ["dispatched": false]
            }
            NSApp.sendEvent(ev)
            guard let delivered = win.received else {
                return ["dispatched": false]
            }
            return [
                "dispatched": true,
                "x": delivered.locationInWindow.x,
                "y": delivered.locationInWindow.y,
                "clickCount": delivered.clickCount,
            ]
        }
        NacreModule.register(probe)

        if let scripts = Bundle.main.url(forResource: "JS", withExtension: nil) {
            runtime.start(withScriptsDirectory: scripts)
        } else {
            print("[nacre] JS directory not found in app bundle")
        }
    }
}

@main
enum AppMain {
    static func main() {
        let app = NSApplication.shared
        let delegate = AppDelegate()
        app.delegate = delegate
        app.run()
    }
}
