// The native half of Intl.PluralRules on iOS: CLDR cardinal & ordinal rules backed by
// NacreIntlNumberFormat for exact ECMA-402 digit/rounding formatting.
#import "NacreBridge.h"

#include <cctype>
#include <cstdint>
#include <string>
#include <unordered_map>
#include <vector>

@interface NacreIntlNumberFormat : NSObject
+ (NSInteger)create:(NSString*)key options:(NSDictionary<NSString*, id>*)options;
+ (nullable NSString*)format:(NSInteger)formatter value:(NSString*)value;
@end

namespace nacre_bridge {

namespace {

enum CatBit : uint8_t {
  kZero  = 1 << 0,
  kOne   = 1 << 1,
  kTwo   = 1 << 2,
  kFew   = 1 << 3,
  kMany  = 1 << 4,
  kOther = 1 << 5,
};

struct PluralOps {
  std::string iStr;
  std::string fStr;
  std::string fNz;
  size_t v = 0;
  size_t w = 0;

  static PluralOps Parse(const std::string& s) {
    PluralOps o;
    size_t dot = s.find('.');
    std::string rawInt = (dot == std::string::npos) ? s : s.substr(0, dot);
    std::string rawFrac = (dot == std::string::npos) ? "" : s.substr(dot + 1);
    for (char ch : rawInt) {
      if (ch >= '0' && ch <= '9') o.iStr.push_back(ch);
    }
    if (o.iStr.empty()) o.iStr = "0";
    // Strip leading zeros on iStr while keeping at least "0".
    size_t nz = o.iStr.find_first_not_of('0');
    o.iStr = (nz == std::string::npos) ? "0" : o.iStr.substr(nz);

    for (char ch : rawFrac) {
      if (ch >= '0' && ch <= '9') o.fStr.push_back(ch);
    }
    o.v = o.fStr.size();
    o.fNz = o.fStr;
    while (!o.fNz.empty() && o.fNz.back() == '0') o.fNz.pop_back();
    o.w = o.fNz.size();
    return o;
  }

  static uint64_t ModStr(const std::string& d, uint64_t m) {
    uint64_t acc = 0;
    for (char ch : d) acc = (acc * 10 + static_cast<uint64_t>(ch - '0')) % m;
    return acc;
  }

  static bool EqStr(const std::string& d, uint64_t x) {
    std::string t = std::to_string(x);
    return d == t;
  }

  static bool InStr(const std::string& d, uint64_t a, uint64_t b) {
    if (d.size() > 19) return false;
    uint64_t val = 0;
    for (char ch : d) val = val * 10 + static_cast<uint64_t>(ch - '0');
    return val >= a && val <= b;
  }

  bool isInt() const { return w == 0; }
  bool iEq(uint64_t x) const { return EqStr(iStr, x); }
  bool iIn(uint64_t a, uint64_t b) const { return InStr(iStr, a, b); }
  bool nEq(uint64_t x) const { return w == 0 && iEq(x); }
  bool nIn(uint64_t a, uint64_t b) const { return w == 0 && iIn(a, b); }
  uint64_t iMod(uint64_t m) const { return ModStr(iStr, m); }
  int64_t nMod(uint64_t m) const { return w == 0 ? static_cast<int64_t>(iMod(m)) : -1; }
  uint64_t fMod(uint64_t m) const { return ModStr(fStr, m); }
  uint64_t tMod(uint64_t m) const { return ModStr(fNz, m); }
  bool fIn(uint64_t a, uint64_t b) const { return InStr(fStr.empty() ? "0" : fStr, a, b); }
  bool tIn(uint64_t a, uint64_t b) const { return InStr(fNz.empty() ? "0" : fNz, a, b); }
  bool fEq(uint64_t x) const { return EqStr(fStr.empty() ? "0" : fStr, x); }
  bool tEq(uint64_t x) const { return EqStr(fNz.empty() ? "0" : fNz, x); }
  bool isMillionMultiple() const {
    return v == 0 && !iEq(0) && iMod(1000000) == 0;
  }
};

using RuleFn = const char* (*)(const PluralOps& p);

struct RuleDef {
  uint8_t mask;
  RuleFn fn;
};

// ---- Cardinal rules ----
static const char* CardOtherOnly(const PluralOps&) { return "other"; }
static const char* CardEn(const PluralOps& p) { return (p.iEq(1) && p.v == 0) ? "one" : "other"; }
static const char* CardZeroOneInt(const PluralOps& p) { return p.iIn(0, 1) ? "one" : "other"; }
static const char* CardZeroIntOrOne(const PluralOps& p) {
  return (p.iEq(0) || p.nEq(1)) ? "one" : "other";
}
static const char* CardPt(const PluralOps& p) {
  if (p.iIn(0, 1)) return "one";
  if (p.isMillionMultiple()) return "many";
  return "other";
}
static const char* CardFr(const PluralOps& p) {
  if (p.iEq(0) || p.iEq(1)) return "one";
  if (p.isMillionMultiple()) return "many";
  return "other";
}
static const char* CardEsItCa(const PluralOps& p) {
  if (p.nEq(1)) return "one";
  if (p.isMillionMultiple()) return "many";
  return "other";
}
static const char* CardDa(const PluralOps& p) {
  return (p.nEq(1) || (!p.tEq(0) && p.iIn(0, 1))) ? "one" : "other";
}
static const char* CardIs(const PluralOps& p) {
  return ((p.tEq(0) && p.iMod(10) == 1 && p.iMod(100) != 11) || p.tMod(10) == 1 && p.tMod(100) != 11)
             ? "one"
             : "other";
}
static const char* CardMk(const PluralOps& p) {
  return ((p.v == 0 && p.iMod(10) == 1 && p.iMod(100) != 11) || (p.fMod(10) == 1 && p.fMod(100) != 11))
             ? "one"
             : "other";
}
static const char* CardFil(const PluralOps& p) {
  if (p.v == 0 && (p.iEq(1) || p.iEq(2) || p.iEq(3))) return "one";
  if (p.v == 0 && p.iMod(10) != 4 && p.iMod(10) != 6 && p.iMod(10) != 9) return "one";
  if (p.v != 0 && p.fMod(10) != 4 && p.fMod(10) != 6 && p.fMod(10) != 9) return "one";
  return "other";
}
static const char* CardZeroOrOne(const PluralOps& p) {
  return (p.nEq(0) || p.nEq(1)) ? "one" : "other";
}
static const char* CardRuUk(const PluralOps& p) {
  if (p.v != 0) return "other";
  uint64_t m10 = p.iMod(10), m100 = p.iMod(100);
  if (m10 == 1 && m100 != 11) return "one";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "few";
  if (m10 == 0 || (m10 >= 5 && m10 <= 9) || (m100 >= 11 && m100 <= 14)) return "many";
  return "other";
}
static const char* CardPl(const PluralOps& p) {
  if (p.v != 0) return "other";
  if (p.iEq(1)) return "one";
  uint64_t m10 = p.iMod(10), m100 = p.iMod(100);
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "few";
  return "many";
}
static const char* CardCsSk(const PluralOps& p) {
  if (p.v != 0) return "many";
  if (p.iEq(1)) return "one";
  if (p.iIn(2, 4)) return "few";
  return "other";
}
static const char* CardRo(const PluralOps& p) {
  if (p.v == 0 && p.iEq(1)) return "one";
  if (p.v != 0 || p.nEq(0) || (p.nMod(100) >= 2 && p.nMod(100) <= 19)) return "few";
  return "other";
}
static const char* CardHrSrBs(const PluralOps& p) {
  if (p.v == 0) {
    uint64_t m10 = p.iMod(10), m100 = p.iMod(100);
    if (m10 == 1 && m100 != 11) return "one";
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "few";
    return "other";
  }
  uint64_t f10 = p.fMod(10), f100 = p.fMod(100);
  if (f10 == 1 && f100 != 11) return "one";
  if (f10 >= 2 && f10 <= 4 && (f100 < 12 || f100 > 14)) return "few";
  return "other";
}
static const char* CardSl(const PluralOps& p) {
  if (p.v != 0) return "few";
  uint64_t m100 = p.iMod(100);
  if (m100 == 1) return "one";
  if (m100 == 2) return "two";
  if (m100 == 3 || m100 == 4) return "few";
  return "other";
}
static const char* CardBe(const PluralOps& p) {
  int64_t m10 = p.nMod(10), m100 = p.nMod(100);
  if (m10 == 1 && m100 != 11) return "one";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "few";
  if (m10 == 0 || (m10 >= 5 && m10 <= 9) || (m100 >= 11 && m100 <= 14)) return "many";
  return "other";
}
static const char* CardLt(const PluralOps& p) {
  int64_t m10 = p.nMod(10), m100 = p.nMod(100);
  if (m10 == 1 && (m100 < 11 || m100 > 19)) return "one";
  if (m10 >= 2 && m10 <= 9 && (m100 < 11 || m100 > 19)) return "few";
  if (!p.fEq(0)) return "many";
  return "other";
}
static const char* CardLv(const PluralOps& p) {
  int64_t m10 = p.nMod(10), m100 = p.nMod(100);
  if (p.nEq(0) || m10 == 0 || (m100 >= 11 && m100 <= 19) ||
      (p.v == 2 && p.fMod(100) >= 11 && p.fMod(100) <= 19)) {
    return "zero";
  }
  if ((m10 == 1 && m100 != 11) || (p.v == 2 && p.fMod(10) == 1 && p.fMod(100) != 11) ||
      (p.v != 2 && p.fMod(10) == 1)) {
    return "one";
  }
  return "other";
}
static const char* CardHe(const PluralOps& p) {
  if (p.iEq(1) && p.v == 0) return "one";
  if (p.iEq(2) && p.v == 0) return "two";
  return "other";
}
static const char* CardAr(const PluralOps& p) {
  if (p.nEq(0)) return "zero";
  if (p.nEq(1)) return "one";
  if (p.nEq(2)) return "two";
  int64_t m100 = p.nMod(100);
  if (m100 >= 3 && m100 <= 10) return "few";
  if (m100 >= 11 && m100 <= 99) return "many";
  return "other";
}
static const char* CardCy(const PluralOps& p) {
  if (p.nEq(0)) return "zero";
  if (p.nEq(1)) return "one";
  if (p.nEq(2)) return "two";
  if (p.nEq(3)) return "few";
  if (p.nEq(6)) return "many";
  return "other";
}
static const char* CardGa(const PluralOps& p) {
  if (p.nEq(1)) return "one";
  if (p.nEq(2)) return "two";
  if (p.nIn(3, 6)) return "few";
  if (p.nIn(7, 10)) return "many";
  return "other";
}
static const char* CardSe(const PluralOps& p) {
  if (p.nEq(1)) return "one";
  if (p.nEq(2)) return "two";
  return "other";
}
static const char* CardMt(const PluralOps& p) {
  if (p.nEq(1)) return "one";
  if (p.nEq(2)) return "two";
  int64_t m100 = p.nMod(100);
  if (p.nEq(0) || (m100 >= 3 && m100 <= 10)) return "few";
  if (m100 >= 11 && m100 <= 19) return "many";
  return "other";
}
static const char* CardGd(const PluralOps& p) {
  if (p.nEq(1) || p.nEq(11)) return "one";
  if (p.nEq(2) || p.nEq(12)) return "two";
  if (p.nIn(3, 10) || p.nIn(13, 19)) return "few";
  return "other";
}
static const char* CardBr(const PluralOps& p) {
  int64_t m10 = p.nMod(10), m100 = p.nMod(100);
  auto bad = [&](int64_t x) { return x == 11 || x == 71 || x == 91; };
  if (m10 == 1 && !bad(m100)) return "one";
  if (m10 == 2 && m100 != 12 && m100 != 72 && m100 != 92) return "two";
  if ((m10 == 3 || m10 == 4 || m10 == 9) &&
      !(m100 >= 10 && m100 <= 19) && !(m100 >= 70 && m100 <= 79) && !(m100 >= 90 && m100 <= 99)) {
    return "few";
  }
  if (!p.nEq(0) && p.nMod(1000000) == 0) return "many";
  return "other";
}
static const char* CardGv(const PluralOps& p) {
  if (p.v != 0) return "other";
  uint64_t m10 = p.iMod(10), m20 = p.iMod(20);
  if (m10 == 1) return "one";
  if (m10 == 2) return "two";
  if (m20 == 0) return "few";
  return "other";
}

// ---- Ordinal rules ----
static const char* OrdOtherOnly(const PluralOps&) { return "other"; }
static const char* OrdEn(const PluralOps& p) {
  int64_t m10 = p.nMod(10), m100 = p.nMod(100);
  if (m10 == 1 && m100 != 11) return "one";
  if (m10 == 2 && m100 != 12) return "two";
  if (m10 == 3 && m100 != 13) return "few";
  return "other";
}
static const char* OrdOneAt1(const PluralOps& p) { return p.nEq(1) ? "one" : "other"; }
static const char* OrdSv(const PluralOps& p) {
  int64_t m10 = p.nMod(10), m100 = p.nMod(100);
  return ((m10 == 1 || m10 == 2) && m100 != 11 && m100 != 12) ? "one" : "other";
}
static const char* OrdUk(const PluralOps& p) {
  return (p.nMod(10) == 3 && p.nMod(100) != 13) ? "few" : "other";
}
static const char* OrdCy(const PluralOps& p) {
  if (p.nEq(0) || p.nIn(7, 9)) return "zero";
  if (p.nEq(1)) return "one";
  if (p.nEq(2)) return "two";
  if (p.nEq(3) || p.nEq(4)) return "few";
  if (p.nEq(5) || p.nEq(6)) return "many";
  return "other";
}
static const char* OrdIt(const PluralOps& p) {
  return (p.nEq(11) || p.nEq(8) || p.nEq(80) || p.nEq(800)) ? "many" : "other";
}
static const char* OrdCa(const PluralOps& p) {
  if (p.nEq(1) || p.nEq(3)) return "one";
  if (p.nEq(2)) return "two";
  if (p.nEq(4)) return "few";
  return "other";
}
static const char* OrdHu(const PluralOps& p) {
  return (p.nEq(1) || p.nEq(5)) ? "one" : "other";
}
static const char* OrdBnAs(const PluralOps& p) {
  if (p.nEq(1) || p.nEq(5) || p.nIn(7, 10)) return "one";
  if (p.nEq(2) || p.nEq(3)) return "two";
  if (p.nEq(4)) return "few";
  if (p.nEq(6)) return "many";
  return "other";
}
static const char* OrdHi(const PluralOps& p) {
  if (p.nEq(1)) return "one";
  if (p.nEq(2) || p.nEq(3)) return "two";
  if (p.nEq(4)) return "few";
  if (p.nEq(6)) return "many";
  return "other";
}
static const char* OrdMr(const PluralOps& p) {
  if (p.nEq(1)) return "one";
  if (p.nEq(2) || p.nEq(3)) return "two";
  if (p.nEq(4)) return "few";
  return "other";
}
static const char* OrdGu(const PluralOps& p) {
  if (p.nEq(1)) return "one";
  if (p.nEq(2) || p.nEq(3)) return "two";
  if (p.nEq(4)) return "few";
  if (p.nEq(6)) return "many";
  return "other";
}
static const char* OrdNe(const PluralOps& p) {
  return p.nIn(1, 4) ? "one" : "other";
}
static const char* OrdKa(const PluralOps& p) {
  if (p.iEq(1)) return "one";
  int64_t m100 = p.nMod(100);
  if (p.iEq(0) || (m100 >= 2 && m100 <= 20) || m100 == 40 || m100 == 60 || m100 == 80) {
    return "many";
  }
  return "other";
}
static const char* OrdAz(const PluralOps& p) {
  int64_t m10 = p.nMod(10), m100 = p.nMod(100), m1000 = p.nMod(1000);
  if (m10 == 1 || m10 == 2 || m10 == 5 || m10 == 7 || m10 == 8 ||
      m100 == 20 || m100 == 50 || m100 == 70 || m100 == 80) {
    return "one";
  }
  if (m10 == 3 || m10 == 4 || m1000 == 100 || m1000 == 200 || m1000 == 300 || m1000 == 400 ||
      m1000 == 500 || m1000 == 600 || m1000 == 700 || m1000 == 800 || m1000 == 900) {
    return "few";
  }
  if (p.nEq(0) || m10 == 6 || m100 == 40 || m100 == 60 || m100 == 90) return "many";
  return "other";
}
static const char* OrdMk(const PluralOps& p) {
  int64_t m10 = p.nMod(10), m100 = p.nMod(100);
  if (m10 == 1 && m100 != 11) return "one";
  if (m10 == 2 && m100 != 12) return "two";
  if ((m10 == 7 || m10 == 8) && m100 != 17 && m100 != 18) return "many";
  return "other";
}
static const char* OrdSq(const PluralOps& p) {
  if (p.nEq(1)) return "one";
  if (p.nMod(10) == 4 && p.nMod(100) != 14) return "many";
  return "other";
}
static const char* OrdGd(const PluralOps& p) {
  if (p.nEq(1) || p.nEq(11)) return "one";
  if (p.nEq(2) || p.nEq(12)) return "two";
  if (p.nEq(3) || p.nEq(13)) return "few";
  return "other";
}
static const char* OrdBe(const PluralOps& p) {
  int64_t m10 = p.nMod(10), m100 = p.nMod(100);
  return ((m10 == 2 || m10 == 3) && m100 != 12 && m100 != 13) ? "few" : "other";
}
static const char* OrdKk(const PluralOps& p) {
  int64_t m10 = p.nMod(10);
  return (m10 == 6 || m10 == 9 || (m10 == 0 && !p.nEq(0))) ? "many" : "other";
}
static const char* OrdTk(const PluralOps& p) {
  int64_t m10 = p.nMod(10);
  return (m10 == 6 || m10 == 9 || p.nEq(10)) ? "many" : "other";
}

static std::string LanguageKey(NSString* tag) {
  NSArray<NSString*>* parts = [tag componentsSeparatedByString:@"-"];
  NSString* lang = parts.count > 0 ? parts[0].lowercaseString : @"und";
  if ([lang isEqualToString:@"iw"]) lang = @"he";
  else if ([lang isEqualToString:@"in"]) lang = @"id";
  else if ([lang isEqualToString:@"ji"]) lang = @"yi";
  else if ([lang isEqualToString:@"jw"]) lang = @"jv";
  else if ([lang isEqualToString:@"mo"]) lang = @"ro";
  else if ([lang isEqualToString:@"tl"]) lang = @"fil";
  else if ([lang isEqualToString:@"sh"]) lang = @"sr";
  else if ([lang isEqualToString:@"no"]) lang = @"nb";
  if ([lang isEqualToString:@"pt"]) {
    for (NSUInteger i = 1; i < parts.count; i++) {
      if ([parts[i].uppercaseString isEqualToString:@"PT"]) return "pt-PT";
    }
  }
  return lang.UTF8String;
}

static RuleDef LookupCardinal(const std::string& lang) {
  static const auto* table = new std::unordered_map<std::string, RuleDef>{
    // one (i = 1, v = 0) | other
    {"en", {kOne | kOther, CardEn}}, {"de", {kOne | kOther, CardEn}},
    {"nl", {kOne | kOther, CardEn}}, {"sv", {kOne | kOther, CardEn}},
    {"et", {kOne | kOther, CardEn}}, {"fi", {kOne | kOther, CardEn}},
    {"gl", {kOne | kOther, CardEn}}, {"el", {kOne | kOther, CardEn}},
    {"hu", {kOne | kOther, CardEn}}, {"nb", {kOne | kOther, CardEn}},
    {"nn", {kOne | kOther, CardEn}}, {"sw", {kOne | kOther, CardEn}},
    {"tr", {kOne | kOther, CardEn}}, {"ur", {kOne | kOther, CardEn}},
    {"af", {kOne | kOther, CardEn}}, {"bg", {kOne | kOther, CardEn}},
    {"eu", {kOne | kOther, CardEn}}, {"ka", {kOne | kOther, CardEn}},
    {"kk", {kOne | kOther, CardEn}}, {"ku", {kOne | kOther, CardEn}},
    {"ky", {kOne | kOther, CardEn}}, {"mn", {kOne | kOther, CardEn}},
    {"ne", {kOne | kOther, CardEn}}, {"or", {kOne | kOther, CardEn}},
    {"ps", {kOne | kOther, CardEn}}, {"sq", {kOne | kOther, CardEn}},
    {"ta", {kOne | kOther, CardEn}}, {"te", {kOne | kOther, CardEn}},
    {"ml", {kOne | kOther, CardEn}}, {"tk", {kOne | kOther, CardEn}},
    {"uz", {kOne | kOther, CardEn}}, {"az", {kOne | kOther, CardEn}},
    {"yi", {kOne | kOther, CardEn}}, {"ckb", {kOne | kOther, CardEn}},
    {"pt-PT", {kOne | kMany | kOther, CardEsItCa}},
    {"es", {kOne | kMany | kOther, CardEsItCa}},
    {"it", {kOne | kMany | kOther, CardEsItCa}},
    {"ca", {kOne | kMany | kOther, CardEsItCa}},
    {"pt", {kOne | kMany | kOther, CardPt}},
    {"fr", {kOne | kMany | kOther, CardFr}},
    {"hy", {kOne | kOther, CardZeroOneInt}}, {"ff", {kOne | kOther, CardZeroOneInt}},
    {"hi", {kOne | kOther, CardZeroIntOrOne}}, {"bn", {kOne | kOther, CardZeroIntOrOne}},
    {"gu", {kOne | kOther, CardZeroIntOrOne}}, {"kn", {kOne | kOther, CardZeroIntOrOne}},
    {"mr", {kOne | kOther, CardZeroIntOrOne}}, {"fa", {kOne | kOther, CardZeroIntOrOne}},
    {"zu", {kOne | kOther, CardZeroIntOrOne}}, {"am", {kOne | kOther, CardZeroIntOrOne}},
    {"si", {kOne | kOther, CardZeroIntOrOne}}, {"as", {kOne | kOther, CardZeroIntOrOne}},
    {"da", {kOne | kOther, CardDa}}, {"is", {kOne | kOther, CardIs}},
    {"mk", {kOne | kOther, CardMk}}, {"fil", {kOne | kOther, CardFil}},
    {"pa", {kOne | kOther, CardZeroOrOne}},
    // other only
    {"zh", {kOther, CardOtherOnly}}, {"ja", {kOther, CardOtherOnly}},
    {"ko", {kOther, CardOtherOnly}}, {"th", {kOther, CardOtherOnly}},
    {"vi", {kOther, CardOtherOnly}}, {"id", {kOther, CardOtherOnly}},
    {"ms", {kOther, CardOtherOnly}}, {"lo", {kOther, CardOtherOnly}},
    {"km", {kOther, CardOtherOnly}}, {"my", {kOther, CardOtherOnly}},
    {"bo", {kOther, CardOtherOnly}}, {"jv", {kOther, CardOtherOnly}},
    // Multi-category
    {"ru", {kOne | kFew | kMany | kOther, CardRuUk}},
    {"uk", {kOne | kFew | kMany | kOther, CardRuUk}},
    {"pl", {kOne | kFew | kMany | kOther, CardPl}},
    {"cs", {kOne | kFew | kMany | kOther, CardCsSk}},
    {"sk", {kOne | kFew | kMany | kOther, CardCsSk}},
    {"ro", {kOne | kFew | kOther, CardRo}},
    {"hr", {kOne | kFew | kOther, CardHrSrBs}},
    {"sr", {kOne | kFew | kOther, CardHrSrBs}},
    {"bs", {kOne | kFew | kOther, CardHrSrBs}},
    {"sl", {kOne | kTwo | kFew | kOther, CardSl}},
    {"be", {kOne | kFew | kMany | kOther, CardBe}},
    {"lt", {kOne | kFew | kMany | kOther, CardLt}},
    {"lv", {kZero | kOne | kOther, CardLv}},
    {"he", {kOne | kTwo | kOther, CardHe}},
    {"ar", {kZero | kOne | kTwo | kFew | kMany | kOther, CardAr}},
    {"cy", {kZero | kOne | kTwo | kFew | kMany | kOther, CardCy}},
    {"ga", {kOne | kTwo | kFew | kMany | kOther, CardGa}},
    {"se", {kOne | kTwo | kOther, CardSe}}, {"iu", {kOne | kTwo | kOther, CardSe}},
    {"smn", {kOne | kTwo | kOther, CardSe}},
    {"mt", {kOne | kTwo | kFew | kMany | kOther, CardMt}},
    {"gd", {kOne | kTwo | kFew | kOther, CardGd}},
    {"br", {kOne | kTwo | kFew | kMany | kOther, CardBr}},
    {"gv", {kOne | kTwo | kFew | kOther, CardGv}},
  };
  auto it = table->find(lang);
  if (it != table->end()) return it->second;
  if (lang == "pt-PT") {
    it = table->find("pt");
    if (it != table->end()) return it->second;
  }
  return {kOther, CardOtherOnly};
}

static RuleDef LookupOrdinal(const std::string& lang) {
  static const auto* table = new std::unordered_map<std::string, RuleDef>{
    {"en", {kOne | kTwo | kFew | kOther, OrdEn}},
    {"sv", {kOne | kOther, OrdSv}},
    {"uk", {kFew | kOther, OrdUk}},
    {"cy", {kZero | kOne | kTwo | kFew | kMany | kOther, OrdCy}},
    {"it", {kMany | kOther, OrdIt}},
    {"ca", {kOne | kTwo | kFew | kOther, OrdCa}},
    {"hu", {kOne | kOther, OrdHu}},
    {"bn", {kOne | kTwo | kFew | kMany | kOther, OrdBnAs}},
    {"as", {kOne | kTwo | kFew | kMany | kOther, OrdBnAs}},
    {"hi", {kOne | kTwo | kFew | kMany | kOther, OrdHi}},
    {"gu", {kOne | kTwo | kFew | kMany | kOther, OrdGu}},
    {"mr", {kOne | kTwo | kFew | kOther, OrdMr}},
    {"ne", {kOne | kOther, OrdNe}},
    {"ka", {kOne | kMany | kOther, OrdKa}},
    {"az", {kOne | kFew | kMany | kOther, OrdAz}},
    {"mk", {kOne | kTwo | kMany | kOther, OrdMk}},
    {"sq", {kOne | kMany | kOther, OrdSq}},
    {"gd", {kOne | kTwo | kFew | kOther, OrdGd}},
    {"be", {kFew | kOther, OrdBe}},
    {"kk", {kMany | kOther, OrdKk}},
    {"tk", {kMany | kOther, OrdTk}},
    {"fr", {kOne | kOther, OrdOneAt1}}, {"hy", {kOne | kOther, OrdOneAt1}},
    {"ga", {kOne | kOther, OrdOneAt1}}, {"fil", {kOne | kOther, OrdOneAt1}},
    {"ms", {kOne | kOther, OrdOneAt1}}, {"vi", {kOne | kOther, OrdOneAt1}},
    {"lo", {kOne | kOther, OrdOneAt1}}, {"scn", {kMany | kOther, OrdIt}},
    {"vec", {kMany | kOther, OrdIt}},
  };
  std::string base = (lang == "pt-PT") ? "pt" : lang;
  auto it = table->find(base);
  if (it != table->end()) return it->second;
  return {kOther, OrdOtherOnly};
}

static NSArray<NSString*>* CategoriesFromMask(uint8_t mask) {
  NSMutableArray<NSString*>* out = [NSMutableArray array];
  if (mask & kZero)  [out addObject:@"zero"];
  if (mask & kOne)   [out addObject:@"one"];
  if (mask & kTwo)   [out addObject:@"two"];
  if (mask & kFew)   [out addObject:@"few"];
  if (mask & kMany)  [out addObject:@"many"];
  if (mask & kOther) [out addObject:@"other"];
  return out;
}

struct PluralEntry {
  NSInteger formatterId = -1;
  RuleDef rule{kOther, CardOtherOnly};
  NSArray<NSString*>* categories = @[@"other"];
};

static std::vector<PluralEntry>& PluralCache() {
  static auto* cache = new std::vector<PluralEntry>();
  return *cache;
}

static std::unordered_map<std::string, NSInteger>& PluralIds() {
  static auto* ids = new std::unordered_map<std::string, NSInteger>();
  return *ids;
}

}  // namespace

bool IntlPluralCallClassMethod(NSString* sel, const NacreArgs& args, std::string* out,
                               std::string* error) {
  if ([sel isEqualToString:@"pluralRules:"]) {
    id key = args.value(0);
    id o = args.value(1);
    if (![key isKindOfClass:NSString.class] || ![o isKindOfClass:NSDictionary.class]) {
      *error = "pluralRules needs a key and resolved options";
      return true;
    }
    std::string keyStr = ((NSString*)key).UTF8String ?: "";
    auto& ids = PluralIds();
    auto& cache = PluralCache();
    auto it = ids.find(keyStr);
    if (it != ids.end()) {
      const PluralEntry& e = cache[static_cast<size_t>(it->second)];
      *out = EncodeJSON(@{@"id": @(it->second), @"categories": e.categories});
      return true;
    }

    NSDictionary* opts = (NSDictionary*)o;
    id localeTag = opts[@"locale"];
    id typeName = opts[@"type"];
    if (![localeTag isKindOfClass:NSString.class] || ![typeName isKindOfClass:NSString.class]) {
      *error = "pluralRules needs locale and type";
      return true;
    }

    NSDictionary* fmtOpts = @{
      @"locale": @"en-US",
      @"style": @"decimal",
      @"useGrouping": @NO,
      @"notation": @"standard",
      @"signDisplay": @"never",
      @"minimumIntegerDigits": opts[@"minimumIntegerDigits"] ?: @1,
      @"precision": opts[@"precision"] ?: @"fraction",
      @"minimumFractionDigits": opts[@"minimumFractionDigits"] ?: NSNull.null,
      @"maximumFractionDigits": opts[@"maximumFractionDigits"] ?: NSNull.null,
      @"minimumSignificantDigits": opts[@"minimumSignificantDigits"] ?: NSNull.null,
      @"maximumSignificantDigits": opts[@"maximumSignificantDigits"] ?: NSNull.null,
      @"roundingIncrement": opts[@"roundingIncrement"] ?: @1,
      @"roundingMode": opts[@"roundingMode"] ?: @"halfExpand",
    };
    NSString* fmtKey = [NSString stringWithFormat:@"plural|%@", key];
    NSInteger fmtId = [NacreIntlNumberFormat create:fmtKey options:fmtOpts];
    if (fmtId < 0) {
      *error = "these plural rules options are not supported by this runtime";
      return true;
    }

    std::string lang = LanguageKey((NSString*)localeTag);
    RuleDef rule = [(NSString*)typeName isEqualToString:@"ordinal"]
                       ? LookupOrdinal(lang)
                       : LookupCardinal(lang);

    PluralEntry entry;
    entry.formatterId = fmtId;
    entry.rule = rule;
    entry.categories = CategoriesFromMask(rule.mask);

    NSInteger newId = static_cast<NSInteger>(cache.size());
    cache.push_back(entry);
    ids[keyStr] = newId;
    *out = EncodeJSON(@{@"id": @(newId), @"categories": entry.categories});
    return true;
  }

  if ([sel isEqualToString:@"selectPlural:"]) {
    id ruleIdObj = args.value(0);
    id valObj = args.value(1);
    if (![ruleIdObj isKindOfClass:NSNumber.class] || ![valObj isKindOfClass:NSString.class]) {
      *error = "selectPlural needs a rule id and an encoded value";
      return true;
    }
    NSInteger ruleId = (NSInteger)SafeNumber(ruleIdObj);
    const auto& cache = PluralCache();
    if (ruleId < 0 || static_cast<size_t>(ruleId) >= cache.size()) {
      *error = "selectPlural: unknown rule id";
      return true;
    }
    const PluralEntry& entry = cache[static_cast<size_t>(ruleId)];
    NSString* formatted = [NacreIntlNumberFormat format:entry.formatterId value:(NSString*)valObj];
    if (formatted == nil) {
      *out = EncodeJSON(@"other");
      return true;
    }
    PluralOps ops = PluralOps::Parse(formatted.UTF8String ?: "0");
    *out = EncodeJSON(@(entry.rule.fn(ops)));
    return true;
  }

  return false;
}

}  // namespace nacre_bridge
