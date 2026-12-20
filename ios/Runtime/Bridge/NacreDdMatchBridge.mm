// Handwritten C++ native bindings for the DDMatch data-detection family.
#import "NacreBridge.h"

#import <DataDetection/DataDetection.h>

#include <cmath>
#include <string>

namespace nacre_bridge {

static void* RequireDdSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static void ReturnNonNullUtf16(nacre::NativeCall& call, NSString* s) {
  call.ReturnUtf16(Utf16FromNSString(s ?: @""));
}

static void ReturnNullableUtf16(nacre::NativeCall& call, NSString* s) {
  if (s == nil) { call.ReturnNull(); return; }
  call.ReturnUtf16(Utf16FromNSString(s));
}

static void DdMatch_matchedString_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "matchedString");
  if (!raw) return;
  ReturnNonNullUtf16(call, ((__bridge DDMatch*)raw).matchedString);
}

static void DdLink_URL_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "URL");
  if (!raw) return;
  ReturnNonNullUtf16(call, ((__bridge DDMatchLink*)raw).URL.absoluteString);
}

static void DdPhone_phoneNumber_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "phoneNumber");
  if (!raw) return;
  ReturnNonNullUtf16(call, ((__bridge DDMatchPhoneNumber*)raw).phoneNumber);
}

static void DdPhone_label_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "label");
  if (!raw) return;
  ReturnNullableUtf16(call, ((__bridge DDMatchPhoneNumber*)raw).label);
}

static void DdEmail_emailAddress_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "emailAddress");
  if (!raw) return;
  ReturnNonNullUtf16(call, ((__bridge DDMatchEmailAddress*)raw).emailAddress);
}

static void DdEmail_label_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "label");
  if (!raw) return;
  ReturnNullableUtf16(call, ((__bridge DDMatchEmailAddress*)raw).label);
}

static void DdPostal_street_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "street");
  if (!raw) return;
  ReturnNullableUtf16(call, ((__bridge DDMatchPostalAddress*)raw).street);
}

static void DdPostal_city_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "city");
  if (!raw) return;
  ReturnNullableUtf16(call, ((__bridge DDMatchPostalAddress*)raw).city);
}

static void DdPostal_state_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "state");
  if (!raw) return;
  ReturnNullableUtf16(call, ((__bridge DDMatchPostalAddress*)raw).state);
}

static void DdPostal_postalCode_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "postalCode");
  if (!raw) return;
  ReturnNullableUtf16(call, ((__bridge DDMatchPostalAddress*)raw).postalCode);
}

static void DdPostal_country_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "country");
  if (!raw) return;
  ReturnNullableUtf16(call, ((__bridge DDMatchPostalAddress*)raw).country);
}

static void DdCal_isAllDay_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "isAllDay");
  if (!raw) return;
  call.ReturnBool(((__bridge DDMatchCalendarEvent*)raw).isAllDay);
}

static void DdCal_startDate_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "startDate");
  if (!raw) return;
  NSDate* d = ((__bridge DDMatchCalendarEvent*)raw).startDate;
  if (d == nil) { call.ReturnNull(); return; }
  call.ReturnDateMs(std::round(d.timeIntervalSince1970 * 1000.0));
}

static void DdCal_startTimeZone_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "startTimeZone");
  if (!raw) return;
  ReturnNullableUtf16(call, ((__bridge DDMatchCalendarEvent*)raw).startTimeZone.name);
}

static void DdCal_endDate_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "endDate");
  if (!raw) return;
  NSDate* d = ((__bridge DDMatchCalendarEvent*)raw).endDate;
  if (d == nil) { call.ReturnNull(); return; }
  call.ReturnDateMs(std::round(d.timeIntervalSince1970 * 1000.0));
}

static void DdCal_endTimeZone_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "endTimeZone");
  if (!raw) return;
  ReturnNullableUtf16(call, ((__bridge DDMatchCalendarEvent*)raw).endTimeZone.name);
}

static void DdTrack_carrier_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "carrier");
  if (!raw) return;
  ReturnNonNullUtf16(call, ((__bridge DDMatchShipmentTrackingNumber*)raw).carrier);
}

static void DdTrack_trackingNumber_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "trackingNumber");
  if (!raw) return;
  ReturnNonNullUtf16(call, ((__bridge DDMatchShipmentTrackingNumber*)raw).trackingNumber);
}

static void DdFlight_airline_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "airline");
  if (!raw) return;
  ReturnNonNullUtf16(call, ((__bridge DDMatchFlightNumber*)raw).airline);
}

static void DdFlight_flightNumber_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "flightNumber");
  if (!raw) return;
  ReturnNonNullUtf16(call, ((__bridge DDMatchFlightNumber*)raw).flightNumber);
}

static void DdMoney_currency_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "currency");
  if (!raw) return;
  ReturnNonNullUtf16(call, ((__bridge DDMatchMoneyAmount*)raw).currency);
}

static void DdMoney_amount_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDdSelf(call, "amount");
  if (!raw) return;
  call.ReturnNumber(((__bridge DDMatchMoneyAmount*)raw).amount);
}

}  // namespace nacre_bridge

@interface NacreDdMatchBridgeRegistration : NSObject
@end
@implementation NacreDdMatchBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  {
    nacre::NativeClassDef d;
    d.name = "DDMatch";
    d.super_name = "NSObject";
    d.constructable = false;
    d.unconstructable_hint = "cannot be constructed";
    d.properties.push_back({"matchedString", DdMatch_matchedString_Get, nullptr, nullptr});
    NacreRegisterNativeClass(std::move(d));
  }
  auto reg = [&](const char* name, std::vector<nacre::NativePropertyDef> props) {
    nacre::NativeClassDef d;
    d.name = name;
    d.super_name = "DDMatch";
    d.constructable = false;
    d.unconstructable_hint = "is created by the runtime, not by new";
    d.properties = std::move(props);
    NacreRegisterNativeClass(std::move(d));
  };
  reg("DDMatchLink", {{"URL", DdLink_URL_Get, nullptr, nullptr}});
  reg("DDMatchPhoneNumber", {
      {"phoneNumber", DdPhone_phoneNumber_Get, nullptr, nullptr},
      {"label", DdPhone_label_Get, nullptr, nullptr},
  });
  reg("DDMatchEmailAddress", {
      {"emailAddress", DdEmail_emailAddress_Get, nullptr, nullptr},
      {"label", DdEmail_label_Get, nullptr, nullptr},
  });
  reg("DDMatchPostalAddress", {
      {"street", DdPostal_street_Get, nullptr, nullptr},
      {"city", DdPostal_city_Get, nullptr, nullptr},
      {"state", DdPostal_state_Get, nullptr, nullptr},
      {"postalCode", DdPostal_postalCode_Get, nullptr, nullptr},
      {"country", DdPostal_country_Get, nullptr, nullptr},
  });
  reg("DDMatchCalendarEvent", {
      {"isAllDay", DdCal_isAllDay_Get, nullptr, nullptr},
      {"startDate", DdCal_startDate_Get, nullptr, nullptr},
      {"startTimeZone", DdCal_startTimeZone_Get, nullptr, nullptr},
      {"endDate", DdCal_endDate_Get, nullptr, nullptr},
      {"endTimeZone", DdCal_endTimeZone_Get, nullptr, nullptr},
  });
  reg("DDMatchShipmentTrackingNumber", {
      {"carrier", DdTrack_carrier_Get, nullptr, nullptr},
      {"trackingNumber", DdTrack_trackingNumber_Get, nullptr, nullptr},
  });
  reg("DDMatchFlightNumber", {
      {"airline", DdFlight_airline_Get, nullptr, nullptr},
      {"flightNumber", DdFlight_flightNumber_Get, nullptr, nullptr},
  });
  reg("DDMatchMoneyAmount", {
      {"currency", DdMoney_currency_Get, nullptr, nullptr},
      {"amount", DdMoney_amount_Get, nullptr, nullptr},
  });
}
@end
