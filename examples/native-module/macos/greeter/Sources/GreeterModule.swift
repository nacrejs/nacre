import Foundation
import Nacre

@objc(GreeterModuleProvider)
final class GreeterModuleProvider: NSObject, NacreModuleProvider {
  static func nacreModules() -> [NacreModule] {
    let module = NacreModule(name: "greeter")

    module.addMethod("greet") { arguments in
      guard let name = arguments.first as? String, !name.isEmpty else {
        return NacreModule.error(name: "TypeError", message: "greet needs a non-empty name")
      }
      return "Hello, \(name)! (from Swift on macOS)"
    }

    module.addAsyncMethod("countPrimes") { arguments, resolve, reject in
      guard let limit = arguments.first as? NSNumber, !NacreModule.isBoolean(limit) else {
        reject(NacreModule.error(name: "TypeError", message: "countPrimes needs a number"))
        return
      }
      guard limit.intValue <= 20_000_000 else {
        reject(NacreModule.error(name: "TooLarge", message: "the limit can be at most 20,000,000", code: 413))
        return
      }
      DispatchQueue.global(qos: .userInitiated).async {
        let started = Date()
        let count = countPrimes(below: max(limit.intValue, 0))
        resolve(["count": count, "milliseconds": Int(Date().timeIntervalSince(started) * 1000)])
      }
    }

    module.addEvent("tick")
    var timer: Timer?
    var ticks = 0
    module.addMethod("startTicking") { [unowned module] _ in
      timer?.invalidate()
      ticks = 0
      timer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in
        ticks += 1
        module.emit("tick", detail: ["count": ticks])
      }
      return nil
    }
    module.addMethod("stopTicking") { _ in
      timer?.invalidate()
      timer = nil
      return nil
    }

    return [module]
  }
}

private func countPrimes(below limit: Int) -> Int {
  guard limit > 2 else { return 0 }
  var composite = [Bool](repeating: false, count: limit)
  var count = 0
  for n in 2..<limit where !composite[n] {
    count += 1
    var multiple = n * n
    while multiple < limit {
      composite[multiple] = true
      multiple += n
    }
  }
  return count
}
