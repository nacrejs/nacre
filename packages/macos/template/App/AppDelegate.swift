import AppKit
import Nacre

final class AppDelegate: NSObject, NSApplicationDelegate {
    let runtime = NacreRuntime()

    func applicationWillFinishLaunching(_ notification: Notification) {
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
