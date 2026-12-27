// The native half of Intl: format a number as a string according to a set of resolved options.
//
// The runtime has two Swift files, this one and NacreIntlDate.swift, for one reason only: the
// system API that matches Intl in web pages item for item is Foundation's FormatStyle, and only
// Swift can call it. Measured,
// NSNumberFormatter does not match (∞, NaN, percent rounding and long decimals all differ, and it
// cannot do compact notation or sign display), and the system's ICU library is not a public API.
//
// Only formatting is done here. How options are read, their defaults and which errors are reported
// are defined by the standard and live in core/builtin/parts/26-intl.js; options arriving here are
// already resolved and validated.
//
// The class has internal visibility and is handed to the bridge by its @objc name (NacreIntl.mm has
// a hand-written declaration). It is not part of the framework's public surface.
import Foundation

@objc(NacreIntlNumberFormat)
final class NacreIntlNumberFormat: NSObject {
  // The same set of options is built only once. JS is on the main thread, so no lock here
  private static var formatters: [NacreNumberStyle] = []
  private static var ids: [String: Int] = [:]

  /// Build a formatter from a set of resolved options and return its id. Returns -1 if this set of
  /// options cannot be honored
  @objc static func create(_ key: String, options: [String: Any]) -> Int {
    if let id = ids[key] { return id }
    guard let made = NacreNumberStyle(options) else { return -1 }
    formatters.append(made)
    ids[key] = formatters.count - 1
    return formatters.count - 1
  }

  /// value is "d:<number>" (a double) or "n:<decimal digit string>" (an exact decimal).
  /// Returns nil if it cannot be formatted
  @objc static func format(_ id: Int, value: String) -> String? {
    guard id >= 0, id < formatters.count else { return nil }
    return formatters[id].format(value)
  }

  /// How many decimal places this currency uses by default (JPY 0, USD 2, KWD 3). Unknown ones use
  /// 2
  @objc static func currencyDigits(_ code: String) -> Int {
    let formatter = NumberFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.numberStyle = .currency
    formatter.currencyCode = code
    return formatter.maximumFractionDigits
  }

  // ---- Locales ----

  /// The default locale: the system's preferred language (the first one in Settings), followed as
  /// is, only shortened: the script subtag is dropped when it is already implied by the language
  /// and region (zh-Hans-CN -> zh-CN, sr-Latn-RS unchanged, en -> en).
  ///
  /// This **deliberately differs from the Web**. To resist fingerprinting, web pages first squash
  /// the system language into a small set (zh-Hans-HK -> zh-CN, de-AT -> de-DE, en-IE -> en-GB),
  /// using a private system API. JS in an app is the developer's own code and needs no
  /// fingerprinting protection; whatever region the user picked is the region whose conventions
  /// should be used.
  @objc static func defaultLocale() -> String {
    let preferred = Locale.preferredLanguages.first ?? "en-US"
    let language = Locale.Language(identifier: preferred)
    guard let code = language.languageCode?.identifier else { return "en-US" }
    guard let region = language.region?.identifier else {
      // Only a language, no region. Locale.Language fills in the implied script (en's script is
      // Latn); appending it directly would turn en into en-Latn. It is kept only when it differs
      // from the implied one (zh-Hant is kept, zh-Hans shrinks to zh)
      guard let script = language.script?.identifier else { return code }
      let implied = Locale.Language(identifier: code).maximalIdentifier
      return implied == language.maximalIdentifier ? code : "\(code)-\(script)"
    }
    let short = "\(code)-\(region)"
    guard let script = language.script?.identifier else { return short }
    let implied = Locale.Language(identifier: short).maximalIdentifier
    return implied == language.maximalIdentifier ? short : "\(code)-\(script)-\(region)"
  }

  /// Locales the system has data for, in BCP 47 form. Those with a script also get an alias without
  /// it (zh-CN besides zh-Hans-CN); Intl in web pages recognizes them the same way
  @objc static func availableLocales() -> [String] {
    var out = Set<String>()
    for identifier in Locale.availableIdentifiers {
      let parts = identifier.split(separator: "_").map(String.init)
      // Skip those with @ keywords and POSIX-style variants
      if identifier.contains("@") || parts.contains("POSIX") { continue }
      out.insert(parts.joined(separator: "-"))
      if parts.count == 3, parts[1].count == 4 { out.insert("\(parts[0])-\(parts[2])") }
    }
    return Array(out)
  }

  @objc static func numberingSystems() -> [String] {
    return Locale.NumberingSystem.availableNumberingSystems.map { $0.identifier }
  }

  /// Which digits this locale uses by default (latn for en-US, arab for ar-EG)
  @objc static func numberingSystem(_ locale: String) -> String {
    return Locale(identifier: locale).numberingSystem.identifier
  }
}

// How the sign is displayed. negative is not here: it formats with auto and then swaps one value
private enum SignMode { case auto, always, exceptZero, never }

// A built formatter.
//
// FormatStyle comes in two sets by value type (double, exact decimal), written the same way but
// with no common protocol, so each style is written twice. Each gives two closures: one that
// produces the string directly (normal use, about 1 µs), and one with parts (only used when the
// result must be adjusted, much slower)
private final class NacreNumberStyle {
  private typealias Plain<V> = (V, SignMode) -> String
  private typealias Parts<V> = (V, SignMode) -> AttributedString

  private let doublePlain: Plain<Double>
  private let doubleParts: Parts<Double>
  private let decimalPlain: Plain<Decimal>?
  private let decimalParts: Parts<Decimal>?
  private let locale: Locale
  private let signMode: SignMode
  private let negativeOnly: Bool
  private let grouping: String   // auto / always / min2 / never

  init?(_ o: [String: Any]) {
    guard let tag = o["locale"] as? String, let style = o["style"] as? String else { return nil }
    let numbers = o["numbers"] as? String
    let locale = Locale(identifier: numbers == nil ? tag : "\(tag)@numbers=\(numbers!)")
    self.locale = locale

    let rule: FloatingPointRoundingRule
    switch o["roundingMode"] as? String {
    case "halfExpand": rule = .toNearestOrAwayFromZero
    case "halfEven": rule = .toNearestOrEven
    case "trunc": rule = .towardZero
    case "expand": rule = .awayFromZero
    case "ceil": rule = .up
    case "floor": rule = .down
    default: return nil
    }

    // Precision. default is compact notation's default (two significant digits), left for the
    // system to decide
    let minInteger = o["minimumIntegerDigits"] as? Int ?? 1
    var precision: NumberFormatStyleConfiguration.Precision?
    var maxFraction = 0
    switch o["precision"] as? String {
    case "fraction":
      guard let low = o["minimumFractionDigits"] as? Int, let high = o["maximumFractionDigits"] as? Int,
            low <= high else { return nil }
      maxFraction = high
      precision = .integerAndFractionLength(integerLimits: minInteger..., fractionLimits: low...high)
    case "significant":
      guard let low = o["minimumSignificantDigits"] as? Int,
            let high = o["maximumSignificantDigits"] as? Int, low <= high, minInteger == 1 else { return nil }
      precision = .significantDigits(low...high)
    case "default":
      precision = nil
    default:
      return nil
    }

    // The rounding increment is "how many units of the last decimal place": two decimal places with
    // increment 5 means 0.05
    let step = o["roundingIncrement"] as? Int ?? 1
    let doubleIncrement: Double? = step == 1 ? nil : Double(step) / pow(10, Double(maxFraction))
    // In the decimal set the increment can only be an integer, so it only applies when there are no
    // decimal places
    let decimalIncrement: Int? = step == 1 ? nil : step
    let decimalUsable = step == 1 || maxFraction == 0

    let useGrouping = o["useGrouping"]
    self.grouping = (useGrouping as? Bool) == false ? "never" : (useGrouping as? String ?? "auto")
    let group: NumberFormatStyleConfiguration.Grouping = self.grouping == "never" ? .never : .automatic

    var mode = SignMode.auto
    var negativeOnly = false
    switch o["signDisplay"] as? String {
    case "auto": mode = .auto
    case "always": mode = .always
    case "exceptZero": mode = .exceptZero
    case "never": mode = .never
    case "negative": negativeOnly = true
    default: return nil
    }
    self.signMode = mode
    self.negativeOnly = negativeOnly

    let notation: NumberFormatStyleConfiguration.Notation
    switch o["notation"] as? String {
    case "standard": notation = .automatic
    case "compact": notation = .compactName
    case "scientific": notation = .scientific
    default: return nil
    }

    func plain(_ mode: SignMode) -> NumberFormatStyleConfiguration.SignDisplayStrategy {
      switch mode {
      case .auto: return .automatic
      case .always: return .always(includingZero: true)
      case .exceptZero: return .always(includingZero: false)
      case .never: return .never
      }
    }

    switch style {
    case "decimal":
      func forDouble(_ mode: SignMode) -> FloatingPointFormatStyle<Double> {
        let s = FloatingPointFormatStyle<Double>.number.locale(locale).grouping(group)
          .notation(notation).sign(strategy: plain(mode)).rounded(rule: rule, increment: doubleIncrement)
        return precision.map { s.precision($0) } ?? s
      }
      func forDecimal(_ mode: SignMode) -> Decimal.FormatStyle {
        let s = Decimal.FormatStyle.number.locale(locale).grouping(group)
          .notation(notation).sign(strategy: plain(mode)).rounded(rule: rule, increment: decimalIncrement)
        return precision.map { s.precision($0) } ?? s
      }
      doublePlain = { forDouble($1).format($0) }
      doubleParts = { forDouble($1).attributed.format($0) }
      decimalPlain = decimalUsable ? { forDecimal($1).format($0) } : nil
      decimalParts = decimalUsable ? { forDecimal($1).attributed.format($0) } : nil
    case "percent":
      func forDouble(_ mode: SignMode) -> FloatingPointFormatStyle<Double>.Percent {
        let s = FloatingPointFormatStyle<Double>.Percent().locale(locale).grouping(group)
          .notation(notation).sign(strategy: plain(mode)).rounded(rule: rule, increment: doubleIncrement)
        return precision.map { s.precision($0) } ?? s
      }
      func forDecimal(_ mode: SignMode) -> Decimal.FormatStyle.Percent {
        let s = Decimal.FormatStyle.Percent().locale(locale).grouping(group)
          .notation(notation).sign(strategy: plain(mode)).rounded(rule: rule, increment: decimalIncrement)
        return precision.map { s.precision($0) } ?? s
      }
      doublePlain = { forDouble($1).format($0) }
      doubleParts = { forDouble($1).attributed.format($0) }
      decimalPlain = decimalUsable ? { forDecimal($1).format($0) } : nil
      decimalParts = decimalUsable ? { forDecimal($1).attributed.format($0) } : nil
    case "currency":
      guard let code = o["currency"] as? String else { return nil }
      let presentation: CurrencyFormatStyleConfiguration.Presentation
      switch o["currencyDisplay"] as? String {
      case "symbol": presentation = .standard
      case "code": presentation = .isoCode
      case "name": presentation = .fullName
      case "narrowSymbol": presentation = .narrow
      default: return nil
      }
      let accounting = (o["currencySign"] as? String) == "accounting"
      func money(_ mode: SignMode) -> CurrencyFormatStyleConfiguration.SignDisplayStrategy {
        switch mode {
        case .auto: return accounting ? .accounting : .automatic
        case .always: return accounting ? .accountingAlways(showZero: true) : .always(showZero: true)
        case .exceptZero: return accounting ? .accountingAlways(showZero: false) : .always(showZero: false)
        case .never: return .never
        }
      }
      func forDouble(_ mode: SignMode) -> FloatingPointFormatStyle<Double>.Currency {
        var s = FloatingPointFormatStyle<Double>.Currency(code: code).locale(locale).grouping(group)
          .presentation(presentation).sign(strategy: money(mode))
          .rounded(rule: rule, increment: doubleIncrement)
        if #available(macOS 15.0, *) { s = s.notation(notation) }
        return precision.map { s.precision($0) } ?? s
      }
      func forDecimal(_ mode: SignMode) -> Decimal.FormatStyle.Currency {
        var s = Decimal.FormatStyle.Currency(code: code).locale(locale).grouping(group)
          .presentation(presentation).sign(strategy: money(mode))
          .rounded(rule: rule, increment: decimalIncrement)
        if #available(macOS 15.0, *) { s = s.notation(notation) }
        return precision.map { s.precision($0) } ?? s
      }
      doublePlain = { forDouble($1).format($0) }
      doubleParts = { forDouble($1).attributed.format($0) }
      decimalPlain = decimalUsable ? { forDecimal($1).format($0) } : nil
      decimalParts = decimalUsable ? { forDecimal($1).attributed.format($0) } : nil
    default:
      return nil
    }
  }

  func format(_ encoded: String) -> String? {
    let body = String(encoded.dropFirst(2))
    if encoded.hasPrefix("n:") {
      // Decimals have at most 38 significant digits; anything beyond cannot be represented exactly.
      // The JS side already checked; this is a second guard
      let digits = body.filter { $0.isNumber }.drop { $0 == "0" }.count
      guard digits <= 38, let decimalPlain, let decimalParts,
            let value = Decimal(string: body, locale: Locale(identifier: "en_US_POSIX")) else { return nil }
      return finish(plain: { decimalPlain($0 ? -value : value, $1) },
                    parts: { decimalParts($0 ? -value : value, $1) },
                    zero: { decimalPlain(0, .auto) }, negative: value < 0, isNaN: false)
    }
    guard encoded.hasPrefix("d:"), let value = Double(body) else { return nil }
    return finish(plain: { self.doublePlain($0 ? -value : value, $1) },
                  parts: { self.doubleParts($0 ? -value : value, $1) },
                  zero: { self.doublePlain(0, .auto) }, negative: value.sign == .minus, isNaN: value.isNaN)
  }

  // The second half shared by both value types. The first argument of plain / parts means "negate
  // before formatting"
  private func finish(plain: (Bool, SignMode) -> String, parts: (Bool, SignMode) -> AttributedString,
                      zero: () -> String, negative: Bool, isNaN: Bool) -> String {
    var flip = false
    if negativeOnly && negative && !isNaN {
      // signDisplay: negative -- like auto, except that a negative number that rounds to zero gets
      // no minus sign.
      // "Rounds to zero" check: after removing the minus sign, it equals what zero formats as
      if plain(true, .auto) == zero() { flip = true }
    }
    guard grouping == "always" || grouping == "min2" else { return plain(flip, signMode) }

    // The system API only has "group by the locale's convention" and "no grouping". The other two
    // differ from it only on four-digit integers: in some locales and notations four-digit numbers
    // are not grouped (Spanish 1234, compact 1234), and always must add the separator; min2 is the
    // reverse, never grouping four-digit numbers
    var text = parts(flip, signMode)
    var digits = 0
    var separator: Range<AttributedString.Index>?
    var firstInteger: Range<AttributedString.Index>?
    for piece in text.runs {
      if piece.numberSymbol == .groupingSeparator {
        if separator == nil { separator = piece.range }
      } else if piece.numberPart == .integer {
        if firstInteger == nil { firstInteger = piece.range }
        digits += text[piece.range].characters.count
      }
    }
    if grouping == "always", digits == 4, separator == nil, let firstInteger {
      // The separator is not guessed: it is taken from formatting a five-digit number with the same
      // options. In compact notation five-digit numbers have no separator either, so fall back to
      // this locale's ordinary decimal notation
      if let mark = groupingMark(in: doubleParts(12345, .never)) ??
                    groupingMark(in: FloatingPointFormatStyle<Double>.number.locale(locale).attributed.format(12345)) {
        text.insert(AttributedString(mark), at: text.characters.index(after: firstInteger.lowerBound))
      }
    } else if grouping == "min2", digits == 4, let separator {
      text.removeSubrange(separator)
    }
    return String(text.characters)
  }

  private func groupingMark(in sample: AttributedString) -> String? {
    guard let found = sample.runs.first(where: { $0.numberSymbol == .groupingSeparator }) else { return nil }
    return String(sample[found.range].characters)
  }
}
