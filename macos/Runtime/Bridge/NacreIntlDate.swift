// Whether the hour is written with one digit or two in date formatting.
//
// Intl in web pages passes an option when asking the system for a pattern string: the hour's digit
// count follows what was requested (UDATPG_MATCH_HOUR_FIELD_LENGTH). NSDateFormatter's public API
// cannot pass it, and whether the hour shrinks to one digit depends on which pattern the system
// matched internally: in Chinese, "hour + two-digit minute" is 3:04 while "hour + one-digit minute"
// is 03:04, which cannot be inferred from outside.
//
// Foundation's Date.FormatStyle passes that option internally, and measured, it matches the Web. So
// this digit count is asked of it: build a style from the same fields, format an instant whose hour
// is 3, and count the characters of the hour piece. Only Swift can call it, so it is in this file.
import Foundation

@objc(NacreIntlHourDigits)
final class NacreIntlHourDigits: NSObject {
  /// skeleton is the skeleton string (field letters); locale is a locale identifier with keywords.
  /// Returns 1 or 2; returns 0 when it cannot tell (no hour field)
  @objc static func digits(_ skeleton: String, locale: String) -> Int {
    var counts: [Character: Int] = [:]
    for c in skeleton { counts[c, default: 0] += 1 }
    func n(_ c: Character) -> Int { counts[c] ?? 0 }
    let hours = n("j") + n("h") + n("H") + n("k") + n("K")
    guard hours > 0 else { return 0 }

    var style = Date.FormatStyle(date: .omitted, time: .omitted)
    style.locale = Locale(identifier: locale)
    style.timeZone = TimeZone(identifier: "Etc/UTC") ?? .gmt
    if n("E") > 0 { style = style.weekday(n("E") == 5 ? .narrow : n("E") == 4 ? .wide : .abbreviated) }
    if n("G") > 0 { style = style.era(n("G") == 5 ? .narrow : n("G") == 4 ? .wide : .abbreviated) }
    if n("y") > 0 { style = style.year(n("y") == 2 ? .twoDigits : .defaultDigits) }
    switch n("M") {
    case 1: style = style.month(.defaultDigits)
    case 2: style = style.month(.twoDigits)
    case 3: style = style.month(.abbreviated)
    case 4: style = style.month(.wide)
    case 5: style = style.month(.narrow)
    default: break
    }
    if n("d") > 0 { style = style.day(n("d") == 2 ? .twoDigits : .defaultDigits) }
    style = style.hour(hours >= 2 ? .twoDigits(amPM: .abbreviated) : .defaultDigits(amPM: .abbreviated))
    if n("m") > 0 { style = style.minute(n("m") == 2 ? .twoDigits : .defaultDigits) }
    if n("s") > 0 { style = style.second(n("s") == 2 ? .twoDigits : .defaultDigits) }
    if n("S") > 0 { style = style.secondFraction(.fractional(n("S"))) }
    if n("z") > 0 { style = style.timeZone(.specificName(n("z") == 4 ? .long : .short)) }
    if n("O") > 0 { style = style.timeZone(.localizedGMT(n("O") == 4 ? .long : .short)) }
    if n("v") > 0 { style = style.timeZone(.genericName(n("v") == 4 ? .long : .short)) }

    // 1970-01-01 03:04:05 UTC: the hour is 3, so one digit or two is visible
    let text = style.attributed.format(Date(timeIntervalSince1970: 3 * 3600 + 4 * 60 + 5))
    for run in text.runs where run.dateField == .hour {
      return text[run.range].characters.count
    }
    return 0
  }
}
