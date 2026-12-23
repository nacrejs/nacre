// Notifications: UNUserNotificationCenter. Sending local notifications, querying and removing
// them, and the two events for a notification arriving while the app is in the foreground and the
// user tapping a notification.
//
// This is a capability package (@nacrejs/user-notifications) compiled into a separate framework,
// so it uses only the header meant for capability packages and doesn't touch the core's internal
// header NacreBridge.h. The core's argument macros (NACRE_NUM and the like), the bitmask macros and
// EncodeJSON are all in the internal header and unavailable here: values from JS are validated
// below. It is the same rule: a wrong type is an error, with no conversion.
//
// Done:
//   - Requesting authorization, reading settings
//   - Sending notifications (content; two triggers, after a number of seconds and matching date
//     components; none means immediately)
//   - Querying and removing pending and delivered ones; setting the badge
//   - The delegate's two methods become events: notification /
//     notificationclick
//   - "Whether to show in the foreground": the system asks on the spot and is answered directly
//     with the value JS set in advance
//
// Not done (the JS side doesn't have these names at all): registering with Apple for remote push
// and device tokens, categories and custom buttons, attachments, location triggers, custom sounds,
// notification extensions.
//
// Only the notification center is a wrapper of a native object. Content, triggers, requests,
// notifications, user responses and settings aren't wrapped: they are immutable (or copied as soon
// as they are handed to the system), cross the bridge as a JSON object, and the JS side builds
// them into read-only values.
#import <Nacre/NacreExtension.h>

#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <UserNotifications/UserNotifications.h>

#include <cmath>

// ---- Bitmask tables ----
// The core has a macro of the same name in its internal header, unavailable to capability
// packages. One is defined here the same way (with the same name, check-api.sh checks the names in
// the table against the union type of the same name in the type definitions).
// If it ever moves into NacreExtension.h, this section gives way automatically
#ifndef NACRE_MASK_MAP
#define NACRE_MASK_MAP(FuncName, Type, ...)                                      \
  static NSDictionary<NSString*, NSNumber*>* FuncName##Table(void) {             \
    static NSDictionary<NSString*, NSNumber*>* table;                            \
    static dispatch_once_t once;                                                 \
    dispatch_once(&once, ^{ table = @{__VA_ARGS__}; });                          \
    return table;                                                                \
  }                                                                              \
  /* "Not an array" and "unknown name" are two different errors, reported separately */                              \
  __attribute__((unused))                                                        \
  static BOOL FuncName##FromNames(id value, Type* out, id* bad) {                \
    *bad = nil;                                                                  \
    if (![value isKindOfClass:NSArray.class]) return NO;                         \
    NSDictionary<NSString*, NSNumber*>* table = FuncName##Table();               \
    Type mask = (Type)0;                                                         \
    for (id name in (NSArray*)value) {                                           \
      NSNumber* bit = [name isKindOfClass:NSString.class] ? table[name] : nil;   \
      if (bit == nil) { *bad = name; return NO; }                                \
      mask = (Type)(mask | (Type)bit.unsignedIntegerValue);                      \
    }                                                                            \
    *out = mask;                                                                 \
    return YES;                                                                  \
  }                                                                              \
  /* Reads come out sorted by bit value, smallest first */                                                \
  __attribute__((unused))                                                        \
  static NSArray<NSString*>* NamesIn##FuncName(Type value) {                     \
    NSDictionary<NSString*, NSNumber*>* table = FuncName##Table();               \
    NSArray<NSString*>* keys = [table.allKeys                                    \
        sortedArrayUsingComparator:^NSComparisonResult(NSString* a, NSString* b) { \
          return [table[a] compare:table[b]];                                    \
        }];                                                                      \
    NSMutableArray<NSString*>* out = [NSMutableArray array];                     \
    for (NSString* key in keys) {                                                \
      if (value & (Type)table[key].unsignedIntegerValue) [out addObject:key];    \
    }                                                                            \
    return out;                                                                  \
  }                                                                              \
  __attribute__((unused))                                                        \
  static NSString* NamesFor##FuncName(void) {                                    \
    return nacre_bridge::JoinEnumNames(FuncName##Table());                       \
  }
#endif

// ---- Delegate ----
//
// The notification center's delegate. One per process, **installed when this framework is
// loaded** (see +load at the end of the file), because the system requires it to be in place
// before the app finishes launching; otherwise the tap that "launches the app from a
// notification" isn't delivered.
//
// It holds no JS functions. It does two things:
//   - The system asks "whether to show in the foreground": answer straight from presentation,
//     without entering JS
//   - Turn the two delegate methods into events. A "notification was tapped" with no listener is
//     kept until the first listener
//
// If the slot already holds someone else's delegate when installing (the host's, another SDK's):
// don't push it out; record it as next and forward every call from the system to it unchanged.
@interface NacreNotificationHub : NSObject <UNUserNotificationCenterDelegate>
// The notification center obtained the first time. All events are sent on it, and it is also what
// JS gets. nil when it couldn't be obtained (the system threw)
@property(nonatomic, strong, readonly) UNUserNotificationCenter* center;
// Whether the delegate was ever installed. Installed only once: if someone replaces it later, it
// isn't installed again (see checkStillInstalled)
@property(nonatomic) BOOL installed;
// The delegate that was in the slot before installing. The notification center references its
// delegate weakly, and so does this
@property(atomic, weak) id<UNUserNotificationCenterDelegate> next;
// "How to show in the foreground" as set in advance by JS. Default 0: not shown
@property(atomic) UNNotificationPresentationOptions presentation;
// Whether each of the two events has listeners. Read and written only on the main thread
@property(nonatomic) BOOL wantsPresent;
@property(nonatomic) BOOL wantsResponse;
// Taps that arrived with nobody listening, each a piece of JSON text. Read and written only on the
// main thread
@property(nonatomic, strong) NSMutableArray<NSString*>* heldResponses;
// "The delegate was replaced by someone else" is reported only once
@property(nonatomic) BOOL warnedReplaced;
+ (instancetype)shared;
- (void)installIfNeeded;
- (void)checkStillInstalled;
- (void)flushHeldResponses;
@end

namespace nacre_bridge {

NACRE_ENUM_MAP(NotificationAuthorizationStatus, UNAuthorizationStatus,
               @"notDetermined": @(UNAuthorizationStatusNotDetermined),
               @"denied": @(UNAuthorizationStatusDenied),
               @"authorized": @(UNAuthorizationStatusAuthorized),
               @"provisional": @(UNAuthorizationStatusProvisional),
               @"ephemeral": @(UNAuthorizationStatusEphemeral))

NACRE_ENUM_MAP(NotificationSettingState, UNNotificationSetting,
               @"notSupported": @(UNNotificationSettingNotSupported),
               @"disabled": @(UNNotificationSettingDisabled),
               @"enabled": @(UNNotificationSettingEnabled))

NACRE_ENUM_MAP(NotificationAlertStyle, UNAlertStyle,
               @"none": @(UNAlertStyleNone),
               @"banner": @(UNAlertStyleBanner),
               @"alert": @(UNAlertStyleAlert))

NACRE_ENUM_MAP(NotificationShowPreviews, UNShowPreviewsSetting,
               @"always": @(UNShowPreviewsSettingAlways),
               @"whenAuthenticated": @(UNShowPreviewsSettingWhenAuthenticated),
               @"never": @(UNShowPreviewsSettingNever))

// What to ask for when requesting authorization. announcement and timeSensitive are deprecated by
// the system (the former is now always included, the latter became an entitlement) and aren't
// accepted
NACRE_MASK_MAP(NotificationAuthorizationOptions, UNAuthorizationOptions,
               @"badge": @(UNAuthorizationOptionBadge),
               @"sound": @(UNAuthorizationOptionSound),
               @"alert": @(UNAuthorizationOptionAlert),
               @"carPlay": @(UNAuthorizationOptionCarPlay),
               @"criticalAlert": @(UNAuthorizationOptionCriticalAlert),
               @"providesAppNotificationSettings":
                   @(UNAuthorizationOptionProvidesAppNotificationSettings),
               @"provisional": @(UNAuthorizationOptionProvisional))

// How to show in the foreground. alert is the old name, which the system split into list and
// banner; not accepted
NACRE_MASK_MAP(NotificationPresentationOptions, UNNotificationPresentationOptions,
               @"badge": @(UNNotificationPresentationOptionBadge),
               @"sound": @(UNNotificationPresentationOptionSound),
               @"list": @(UNNotificationPresentationOptionList),
               @"banner": @(UNNotificationPresentationOptionBanner))

namespace {

NSString* const kPresentEvent = @"notification";
NSString* const kResponseEvent = @"notificationclick";
NSString* const kEventNames = @"notification / notificationclick";
const char* const kCenterClass = "UNUserNotificationCenter";

// At most how many taps to keep with nobody listening. The number has no external basis: usually
// there is only one (the tap that launches the app from a notification); keeping a few is so that
// several tapped in a row aren't lost
const NSUInteger kMaxHeldResponses = 8;

// ---- JSON ----
// This file can't use the core's EncodeJSON, so it encodes on its own. Everything encoded is a
// dictionary built by the functions below, with values already cleaned (see Plain)
NSString* JSONText(id value) {
  NSData* data = [NSJSONSerialization dataWithJSONObject:value
                                                 options:NSJSONWritingFragmentsAllowed
                                                   error:nil];
  return data != nil ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]
                     : @"null";
}

BOOL IsBoolean(id value) {
  return [value isKindOfClass:NSNumber.class] &&
         CFGetTypeID((__bridge CFTypeRef)value) == CFBooleanGetTypeID();
}

BOOL IsNumber(id value) {
  return [value isKindOfClass:NSNumber.class] && !IsBoolean(value);
}

// Values from JS are only validated, never converted: take a number only if it is a number, a
// boolean only if it is a boolean, and reject everything else
double NumberOrNaN(id value) {
  return IsNumber(value) ? ((NSNumber*)value).doubleValue : NAN;
}

BOOL IsTrue(id value) {
  return IsBoolean(value) && ((NSNumber*)value).boolValue;
}

// Clean userInfo before handing it to JS: it comes from the system (a remote push payload) or
// other native code and can contain things JSON can't write. Strings, numbers, booleans, arrays
// and dictionaries stay as they are; dates become ISO 8601 strings; anything else (NSData and the
// like) is dropped; non-string keys are written as strings
id Plain(id value) {
  if ([value isKindOfClass:NSString.class] || value == NSNull.null) return value;
  if ([value isKindOfClass:NSNumber.class]) {
    if (IsBoolean(value)) return value;
    return std::isfinite(((NSNumber*)value).doubleValue) ? value : (id)NSNull.null;
  }
  if ([value isKindOfClass:NSArray.class]) {
    NSMutableArray* out = [NSMutableArray array];
    for (id item in (NSArray*)value) [out addObject:Plain(item) ?: (id)NSNull.null];
    return out;
  }
  if ([value isKindOfClass:NSDictionary.class]) {
    NSMutableDictionary* out = [NSMutableDictionary dictionary];
    [(NSDictionary*)value enumerateKeysAndObjectsUsingBlock:^(id key, id item, BOOL* stop) {
      id plain = Plain(item);
      if (plain == nil) return;
      NSString* name = [key isKindOfClass:NSString.class] ? key : [key description];
      out[name] = plain;
    }];
    return out;
  }
  if ([value isKindOfClass:NSDate.class]) {
    return [[NSISO8601DateFormatter new] stringFromDate:(NSDate*)value];
  }
  return nil;
}

// ---- Date components ----
// Names are NSDateComponents' property names; the JS side has the same table (to list them in
// errors).
// "Not specified" is NSDateComponentUndefined on the system side; JS gets no such key
NSArray<NSString*>* DateComponentNames() {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = @[
      @"era", @"year", @"month", @"day", @"hour", @"minute", @"second", @"nanosecond",
      @"weekday", @"weekdayOrdinal", @"quarter", @"weekOfMonth", @"weekOfYear",
      @"yearForWeekOfYear", @"dayOfYear",
    ];
  });
  return names;
}

NSDictionary* DateComponentsToJSON(NSDateComponents* components) {
  NSMutableDictionary* out = [NSMutableDictionary dictionary];
  for (NSString* name in DateComponentNames()) {
    // All fifteen are NSInteger properties, read by name
    NSNumber* value = [components valueForKey:name];
    if (value != nil && value.integerValue != NSDateComponentUndefined) out[name] = value;
  }
  return out;
}

// The JS side has already converted to integers. This only validates: keys must be known and
// values must be integers
NSDateComponents* DateComponentsFromJSON(id json, NSString** error) {
  if (![json isKindOfClass:NSDictionary.class]) {
    *error = @"dateComponents must be an object";
    return nil;
  }
  NSDateComponents* components = [NSDateComponents new];
  for (NSString* key in (NSDictionary*)json) {
    id value = ((NSDictionary*)json)[key];
    if (![DateComponentNames() containsObject:key]) {
      *error = [NSString stringWithFormat:@"dateComponents has no component \"%@\"", key];
      return nil;
    }
    double number = NumberOrNaN(value);
    if (!std::isfinite(number) || number != std::trunc(number)) {
      *error = [NSString stringWithFormat:@"dateComponents.%@ must be an integer", key];
      return nil;
    }
    [components setValue:@((NSInteger)number) forKey:key];
  }
  return components;
}

// ---- System objects -> JSON ----
NSDictionary* SettingsToJSON(UNNotificationSettings* settings) {
  NSString* (^state)(UNNotificationSetting) = ^NSString*(UNNotificationSetting value) {
    return NameForNotificationSettingState(value) ?: @"notSupported";
  };
  return @{
    @"authorizationStatus":
        NameForNotificationAuthorizationStatus(settings.authorizationStatus) ?: @"notDetermined",
    @"soundSetting": state(settings.soundSetting),
    @"badgeSetting": state(settings.badgeSetting),
    @"alertSetting": state(settings.alertSetting),
    @"notificationCenterSetting": state(settings.notificationCenterSetting),
    @"lockScreenSetting": state(settings.lockScreenSetting),
    @"carPlaySetting": state(settings.carPlaySetting),
    @"criticalAlertSetting": state(settings.criticalAlertSetting),
    @"announcementSetting": state(settings.announcementSetting),
    @"timeSensitiveSetting": state(settings.timeSensitiveSetting),
    @"scheduledDeliverySetting": state(settings.scheduledDeliverySetting),
    @"directMessagesSetting": state(settings.directMessagesSetting),
    @"alertStyle": NameForNotificationAlertStyle(settings.alertStyle) ?: @"none",
    @"showPreviewsSetting":
        NameForNotificationShowPreviews(settings.showPreviewsSetting) ?: @"always",
    @"providesAppNotificationSettings": @(settings.providesAppNotificationSettings),
  };
}

NSDictionary* ContentToJSON(UNNotificationContent* content) {
  // Sound: none, default, other. The system doesn't expose sound names, so "other" is all that can be
  // said. The default one is a new object on every read (measured on a Mac); compare with isEqual:
  UNNotificationSound* sound = content.sound;
  id soundName = NSNull.null;
  if (sound != nil) {
    soundName = [sound isEqual:UNNotificationSound.defaultSound] ? @"default" : @"other";
  }
  NSNumber* badge = content.badge;
  id userInfo = Plain(content.userInfo ?: @{});
  return @{
    // The header marks it non-null, yet new content reads nil (measured on a Mac). Give an empty
    // string
    @"title": content.title ?: @"",
    @"subtitle": content.subtitle ?: @"",
    @"body": content.body ?: @"",
    @"badge": badge != nil ? (id)@(badge.integerValue) : (id)NSNull.null,
    @"sound": soundName,
    @"threadIdentifier": content.threadIdentifier ?: @"",
    @"userInfo": [userInfo isKindOfClass:NSDictionary.class] ? userInfo : @{},
  };
}

id TriggerToJSON(UNNotificationTrigger* trigger) {
  if (trigger == nil) return NSNull.null;
  if ([trigger isKindOfClass:UNTimeIntervalNotificationTrigger.class]) {
    return @{
      @"type": @"timeInterval",
      @"timeInterval": @(((UNTimeIntervalNotificationTrigger*)trigger).timeInterval),
      @"repeats": @(trigger.repeats),
    };
  }
  if ([trigger isKindOfClass:UNCalendarNotificationTrigger.class]) {
    return @{
      @"type": @"calendar",
      @"dateComponents":
          DateComponentsToJSON(((UNCalendarNotificationTrigger*)trigger).dateComponents),
      @"repeats": @(trigger.repeats),
    };
  }
  if ([trigger isKindOfClass:UNPushNotificationTrigger.class]) {
    return @{@"type": @"push", @"repeats": @(trigger.repeats)};
  }
  // Location triggers (not done in this package; only present if other native code scheduled them)
  return @{@"type": @"unknown", @"repeats": @(trigger.repeats)};
}

NSDictionary* RequestToJSON(UNNotificationRequest* request) {
  return @{
    @"identifier": request.identifier ?: @"",
    @"content": ContentToJSON(request.content),
    @"trigger": TriggerToJSON(request.trigger),
  };
}

NSDictionary* NotificationToJSON(UNNotification* notification) {
  return @{
    // Milliseconds, the quantity of Date.prototype.getTime(). The JS side builds a Date
    @"date": @(std::round(notification.date.timeIntervalSince1970 * 1000.0)),
    @"request": RequestToJSON(notification.request),
  };
}

// What the user did. The system's two constants become short names; others (custom button
// identifiers) are given as is
NSString* ActionName(NSString* identifier) {
  if ([identifier isEqualToString:UNNotificationDefaultActionIdentifier]) return @"default";
  if ([identifier isEqualToString:UNNotificationDismissActionIdentifier]) return @"dismiss";
  return identifier ?: @"";
}

NSDictionary* ResponseToJSON(UNNotificationResponse* response) {
  return @{
    @"actionIdentifier": ActionName(response.actionIdentifier),
    @"notification": NotificationToJSON(response.notification),
  };
}

// ---- JSON -> system request ----
// The JS side has already converted each field to the right type; this only validates. On failure,
// fill error and return nil. The two cases where the system itself throws (an interval not greater
// than 0, a repeating interval under 60 seconds) were already stopped on the JS side; stop them
// again here: this function must not throw
NSString* StringField(NSDictionary* from, NSString* key, NSString** error) {
  id value = from[key];
  if (![value isKindOfClass:NSString.class]) {
    *error = [NSString stringWithFormat:@"%@ must be a string", key];
    return nil;
  }
  return value;
}

UNNotificationRequest* RequestFromJSON(id json, NSString** error) {
  if (![json isKindOfClass:NSDictionary.class]) {
    *error = @"request must be a UNNotificationRequest";
    return nil;
  }
  NSDictionary* wire = (NSDictionary*)json;
  NSString* identifier = StringField(wire, @"identifier", error);
  if (identifier == nil) return nil;
  NSDictionary* from = wire[@"content"];
  if (![from isKindOfClass:NSDictionary.class]) {
    *error = @"content must be a UNNotificationContent";
    return nil;
  }

  UNMutableNotificationContent* content = [UNMutableNotificationContent new];
  // Take them one at a time: report the first wrong one, so later ones don't overwrite the error
  NSString* title = StringField(from, @"title", error);
  if (title == nil) return nil;
  NSString* subtitle = StringField(from, @"subtitle", error);
  if (subtitle == nil) return nil;
  NSString* body = StringField(from, @"body", error);
  if (body == nil) return nil;
  NSString* thread = StringField(from, @"threadIdentifier", error);
  if (thread == nil) return nil;
  content.title = title;
  content.subtitle = subtitle;
  content.body = body;
  content.threadIdentifier = thread;

  id badge = from[@"badge"];
  if (badge != nil && badge != NSNull.null) {
    double number = NumberOrNaN(badge);
    if (!std::isfinite(number) || number < 0 || number != std::trunc(number)) {
      *error = @"badge must be a non-negative integer or null";
      return nil;
    }
    content.badge = @((NSInteger)number);
  }

  id sound = from[@"sound"];
  if ([sound isEqual:@"default"]) {
    content.sound = UNNotificationSound.defaultSound;
  } else if (sound != nil && sound != NSNull.null) {
    *error = @"sound must be UNNotificationSound.defaultSound or null";
    return nil;
  }

  id userInfo = from[@"userInfo"];
  if (![userInfo isKindOfClass:NSDictionary.class]) {
    *error = @"userInfo must be an object";
    return nil;
  }
  content.userInfo = userInfo;

  UNNotificationTrigger* trigger = nil;
  id how = wire[@"trigger"];
  if (how != nil && how != NSNull.null) {
    if (![how isKindOfClass:NSDictionary.class]) {
      *error = @"trigger must be a trigger or null";
      return nil;
    }
    NSDictionary* t = (NSDictionary*)how;
    BOOL repeats = IsTrue(t[@"repeats"]);
    if ([t[@"type"] isEqual:@"timeInterval"]) {
      double seconds = NumberOrNaN(t[@"timeInterval"]);
      if (!std::isfinite(seconds) || seconds <= 0) {
        *error = @"timeInterval must be greater than 0";
        return nil;
      }
      if (repeats && seconds < 60) {
        *error = @"timeInterval must be at least 60 seconds when repeats is true";
        return nil;
      }
      trigger = [UNTimeIntervalNotificationTrigger triggerWithTimeInterval:seconds
                                                                   repeats:repeats];
    } else if ([t[@"type"] isEqual:@"calendar"]) {
      NSDateComponents* components = DateComponentsFromJSON(t[@"dateComponents"], error);
      if (components == nil) return nil;
      trigger = [UNCalendarNotificationTrigger triggerWithDateMatchingComponents:components
                                                                         repeats:repeats];
    } else {
      *error = @"trigger must be a UNTimeIntervalNotificationTrigger or a "
               @"UNCalendarNotificationTrigger";
      return nil;
    }
  }
  return [UNNotificationRequest requestWithIdentifier:identifier content:content trigger:trigger];
}

// ---- Async results ----
// The upper layer gets a usable category (name), and the lower layer passes the NSError's code and
// domain through as is: the same division of labor as file I/O, the keychain and location
NSString* ErrorName(NSError* error) {
  if ([error.domain isEqualToString:UNErrorDomain] &&
      error.code == UNErrorCodeNotificationsNotAllowed) {
    return @"NotAllowedError";
  }
  return @"NSError";
}

NacreAsyncResult* Failure(NSString* name, NSString* message, NSInteger code,
                          NSString* domain) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = name;
  r.errorMessage = message;
  r.errorCode = code;
  r.errorDomain = domain;
  return r;
}

NacreAsyncResult* FailureFromError(NSError* error) {
  return Failure(ErrorName(error), error.localizedDescription ?: @"", error.code,
                 error.domain ?: @"");
}

// Bad arguments. The JS side already validated, so reaching here means the two sides' validations
// disagree
NacreAsyncResult* BadArgument(NSString* message) {
  return Failure(@"TypeError", message, 0, @"");
}

NacreAsyncResult* DoneJSON(id value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.json = value;
  return r;
}

// Calls with no result (addNotificationRequest, setBadgeCount) and calls whose result is a boolean
// (requesting authorization) both go this way. For the former the JS side ignores the value
NacreAsyncResult* DoneBool(BOOL value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.boolValue = value;
  return r;
}

// ---- UNUserNotificationCenter NativeClassDef helpers ----
static UNUserNotificationCenter* SelfCenter(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(std::string(what) + ": Illegal invocation");
    return nil;
  }
  id obj = (__bridge id)raw;
  if (![obj isKindOfClass:UNUserNotificationCenter.class]) {
    call.ThrowTypeError(std::string(what) + ": Illegal invocation");
    return nil;
  }
  return (UNUserNotificationCenter*)obj;
}

static void Center_Static_currentNotificationCenter(nacre::NativeCall& call, void*) {
  NacreNotificationHub* hub = NacreNotificationHub.shared;
  // Normally +load has already installed it, and this line does nothing
  [hub installIfNeeded];
  if (hub.center == nil) {
    call.ThrowTypeError(
        "UNUserNotificationCenter.currentNotificationCenter is not available in this process");
    return;
  }
  // If someone replaced it, report once
  [hub checkStillInstalled];
  call.ReturnNative({NacreKeep(hub.center), kCenterClass});
}

static void Center_foregroundPresentationOptions_Get(nacre::NativeCall& call, void*) {
  if (!SelfCenter(call, "foregroundPresentationOptions")) return;
  NSArray<NSString*>* names =
      NamesInNotificationPresentationOptions(NacreNotificationHub.shared.presentation);
  std::vector<std::string> out;
  out.reserve(names.count);
  for (NSString* n in names) out.push_back(n.UTF8String ?: "");
  call.ReturnStringArray(out);
}

static void Center_foregroundPresentationOptions_Set(nacre::NativeCall& call, void*) {
  if (!SelfCenter(call, "foregroundPresentationOptions")) return;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "foregroundPresentationOptions must be an array of names", false, nullptr,
                      &items)) {
    return;
  }
  NSMutableArray* rawNames = [NSMutableArray arrayWithCapacity:items.size()];
  for (nacre::JsValue item : items) {
    if (call.IsStringValue(item)) {
      std::u16string u16;
      if (!call.AsUtf16Value(item, &u16)) return;
      [rawNames addObject:NSStringFromUtf16(u16)];
    } else {
      [rawNames addObject:@(call.DescribeValue(item).c_str())];
    }
  }
  UNNotificationPresentationOptions options = 0;
  id bad = nil;
  if (!NotificationPresentationOptionsFromNames(rawNames, &options, &bad)) {
    if (bad != nil) {
      call.Warn(EnumError(@"foregroundPresentationOptions", bad,
                          NamesForNotificationPresentationOptions()));
    } else {
      call.ThrowTypeError("foregroundPresentationOptions must be an array of names");
    }
    return;
  }
  NacreNotificationHub.shared.presentation = options;
}

static void Center_checkAuthorizationOptions(nacre::NativeCall& call, void*) {
  if (!SelfCenter(call, "requestAuthorizationWithOptions")) return;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "requestAuthorizationWithOptions: options must be an array of names",
                      false, nullptr, &items)) {
    return;
  }
  NSMutableArray* rawNames = [NSMutableArray arrayWithCapacity:items.size()];
  for (nacre::JsValue item : items) {
    if (call.IsStringValue(item)) {
      std::u16string u16;
      if (!call.AsUtf16Value(item, &u16)) return;
      [rawNames addObject:NSStringFromUtf16(u16)];
    } else {
      [rawNames addObject:@(call.DescribeValue(item).c_str())];
    }
  }
  UNAuthorizationOptions options = 0;
  id bad = nil;
  if (!NotificationAuthorizationOptionsFromNames(rawNames, &options, &bad)) {
    call.ThrowTypeError(bad != nil ? EnumError(@"requestAuthorizationWithOptions", bad,
                                               NamesForNotificationAuthorizationOptions())
                                   : std::string("requestAuthorizationWithOptions: options must "
                                                 "be an array of names"));
    return;
  }
  call.ReturnUndefined();
}

static NSArray<NSString*>* ReadIdentifierArrayArg(nacre::NativeCall& call, const char* what) {
  std::vector<nacre::JsValue> items;
  std::string msg = std::string(what) + ": identifiers must be an array of strings";
  if (!call.AsJsArray(0, msg.c_str(), false, nullptr, &items)) return nil;
  NSMutableArray<NSString*>* out = [NSMutableArray arrayWithCapacity:items.size()];
  for (nacre::JsValue item : items) {
    if (!call.IsStringValue(item)) {
      call.ThrowTypeError(msg);
      return nil;
    }
    std::u16string u16;
    if (!call.AsUtf16Value(item, &u16)) return nil;
    [out addObject:NSStringFromUtf16(u16)];
  }
  return out;
}

static void Center_removePendingNotificationRequestsWithIdentifiers(nacre::NativeCall& call,
                                                                    void*) {
  UNUserNotificationCenter* center =
      SelfCenter(call, "removePendingNotificationRequestsWithIdentifiers");
  if (!center) return;
  NSArray<NSString*>* ids =
      ReadIdentifierArrayArg(call, "removePendingNotificationRequestsWithIdentifiers");
  if (ids == nil) return;
  [center removePendingNotificationRequestsWithIdentifiers:ids];
  call.ReturnUndefined();
}

static void Center_removeAllPendingNotificationRequests(nacre::NativeCall& call, void*) {
  UNUserNotificationCenter* center = SelfCenter(call, "removeAllPendingNotificationRequests");
  if (!center) return;
  [center removeAllPendingNotificationRequests];
  call.ReturnUndefined();
}

static void Center_removeDeliveredNotificationsWithIdentifiers(nacre::NativeCall& call, void*) {
  UNUserNotificationCenter* center =
      SelfCenter(call, "removeDeliveredNotificationsWithIdentifiers");
  if (!center) return;
  NSArray<NSString*>* ids =
      ReadIdentifierArrayArg(call, "removeDeliveredNotificationsWithIdentifiers");
  if (ids == nil) return;
  [center removeDeliveredNotificationsWithIdentifiers:ids];
  call.ReturnUndefined();
}

static void Center_removeAllDeliveredNotifications(nacre::NativeCall& call, void*) {
  UNUserNotificationCenter* center = SelfCenter(call, "removeAllDeliveredNotifications");
  if (!center) return;
  [center removeAllDeliveredNotifications];
  call.ReturnUndefined();
}

// ---- Methods that return Promises ----
//
// These system methods all take a block called on completion, which may come on a background
// thread (per Apple's documentation; a background thread was measured on a Mac as well). done can
// be called on any thread; going back to the main thread to settle is the core's job.
//
// **Every path must settle, exactly once**: bad arguments reject on the spot; the call into the
// system is wrapped in @try, and if the system throws, reject rather than letting it propagate
bool UserNotificationsCallAsync(id object, const std::string& name,
                                const std::string& argsJSON,
                                const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:UNUserNotificationCenter.class]) return false;
  UNUserNotificationCenter* center = (UNUserNotificationCenter*)object;
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  id first = args.count > 0 ? args[0] : nil;
  NacreAsyncDone finish = [done copy];

  @try {
    if (name == "requestAuthorizationWithOptions:") {
      UNAuthorizationOptions options = 0;
      id bad = nil;
      if (!NotificationAuthorizationOptionsFromNames(first, &options, &bad)) {
        finish(BadArgument(@"requestAuthorizationWithOptions: options must be an array of "
                           @"known names"));
        return true;
      }
      [center requestAuthorizationWithOptions:options
                            completionHandler:^(BOOL granted, NSError* error) {
                              finish(error != nil ? FailureFromError(error) : DoneBool(granted));
                            }];
      return true;
    }

    if (name == "getNotificationSettings") {
      [center getNotificationSettingsWithCompletionHandler:^(UNNotificationSettings* settings) {
        finish(DoneJSON(SettingsToJSON(settings)));
      }];
      return true;
    }

    if (name == "addNotificationRequest:") {
      NSString* why = nil;
      UNNotificationRequest* request = RequestFromJSON(first, &why);
      if (request == nil) {
        finish(BadArgument([@"addNotificationRequest: " stringByAppendingString:why ?: @""]));
        return true;
      }
      [center addNotificationRequest:request
               withCompletionHandler:^(NSError* error) {
                 finish(error != nil ? FailureFromError(error) : DoneBool(YES));
               }];
      return true;
    }

    if (name == "getPendingNotificationRequests") {
      [center getPendingNotificationRequestsWithCompletionHandler:^(
                  NSArray<UNNotificationRequest*>* requests) {
        NSMutableArray* list = [NSMutableArray arrayWithCapacity:requests.count];
        for (UNNotificationRequest* request in requests) [list addObject:RequestToJSON(request)];
        finish(DoneJSON(list));
      }];
      return true;
    }

    if (name == "getDeliveredNotifications") {
      [center getDeliveredNotificationsWithCompletionHandler:^(
                  NSArray<UNNotification*>* notifications) {
        NSMutableArray* list = [NSMutableArray arrayWithCapacity:notifications.count];
        for (UNNotification* notification in notifications) {
          [list addObject:NotificationToJSON(notification)];
        }
        finish(DoneJSON(list));
      }];
      return true;
    }

    if (name == "setBadgeCount:") {
      double number = NumberOrNaN(first);
      if (!std::isfinite(number) || number < 0 || number != std::trunc(number)) {
        finish(BadArgument(@"setBadgeCount: count must be a non-negative integer"));
        return true;
      }
      [center setBadgeCount:(NSInteger)number
          withCompletionHandler:^(NSError* error) {
            finish(error != nil ? FailureFromError(error) : DoneBool(YES));
          }];
      return true;
    }
  } @catch (NSException* exception) {
    // The exception was thrown synchronously in the call into the system; the completion block hasn't
    // been called yet
    finish(Failure(@"TypeError",
                   [NSString stringWithFormat:@"%s raised %@: %@", name.c_str(), exception.name,
                                              exception.reason ?: @"(no reason)"],
                   0, @""));
    return true;
  }
  return false;
}

// ---- Subscriptions ----
// The delegate stays installed; this only records "whether anyone listens to this event".
// The moment "notification was tapped" goes from no listeners to having one, send out the kept
// ones: events are dispatched on the next turn, by which time this listener is registered
NacreSubscribed UserNotificationsSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:UNUserNotificationCenter.class]) return false;
  NacreNotificationHub* hub = NacreNotificationHub.shared;
  if ([type isEqualToString:kPresentEvent]) {
    hub.wantsPresent = on;
  } else if ([type isEqualToString:kResponseEvent]) {
    hub.wantsResponse = on;
    if (on) [hub flushHeldResponses];
  } else {
    return NacreSubscribed::UnknownEvent;
  }
  if (on) [hub checkStillInstalled];
  return true;
}

void OnMain(dispatch_block_t block) {
  if (NSThread.isMainThread) {
    block();
  } else {
    dispatch_async(dispatch_get_main_queue(), block);
  }
}

static void RegisterUserNotificationsClasses() {
  nacre::NativeClassDef def;
  def.name = "UNUserNotificationCenter";
  def.super_name = "NSObject";
  def.constructable = false;
  def.unconstructable_hint = "uses UNUserNotificationCenter.currentNotificationCenter(), not new";
  def.static_methods = {
      {"currentNotificationCenter", Center_Static_currentNotificationCenter, nullptr},
  };
  def.properties = {
      {"foregroundPresentationOptions", Center_foregroundPresentationOptions_Get,
       Center_foregroundPresentationOptions_Set, nullptr},
  };
  def.methods = {
      {"__checkAuthorizationOptions", Center_checkAuthorizationOptions, nullptr},
      {"removePendingNotificationRequestsWithIdentifiers",
       Center_removePendingNotificationRequestsWithIdentifiers, nullptr},
      {"removeAllPendingNotificationRequests", Center_removeAllPendingNotificationRequests,
       nullptr},
      {"removeDeliveredNotificationsWithIdentifiers",
       Center_removeDeliveredNotificationsWithIdentifiers, nullptr},
      {"removeAllDeliveredNotifications", Center_removeAllDeliveredNotifications, nullptr},
  };
  nacre_bridge::NacreRegisterNativeClass(std::move(def));
}

}  // namespace

}  // namespace nacre_bridge

@implementation NacreNotificationHub

@synthesize center = _center;

+ (instancetype)shared {
  static NacreNotificationHub* hub;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    hub = [NacreNotificationHub new];
    hub.heldResponses = [NSMutableArray array];
  });
  return hub;
}

// Obtained the first time it is used, and the same one from then on. Called only on the main
// thread (+load and JS are both on the main thread). The fetch is wrapped in @try: the first call
// is in +load, before main() starts, and failing to get it must not keep the app from starting
- (UNUserNotificationCenter*)center {
  if (_center == nil) {
    @try {
      _center = [UNUserNotificationCenter currentNotificationCenter];
    } @catch (NSException* exception) {
      NSLog(@"[nacre] @nacrejs/user-notifications could not get the notification center: %@",
            exception.reason);
    }
  }
  return _center;
}

// Installs itself as the notification center's delegate. If the slot already has someone else's:
// record it as next and forward to it every time, without pushing it out
- (void)installIfNeeded {
  if (self.installed) return;
  UNUserNotificationCenter* center = self.center;
  if (center == nil) return;
  self.installed = YES;
  id<UNUserNotificationCenterDelegate> existing = center.delegate;
  if (existing == self) return;
  if (existing != nil) {
    self.next = existing;
    NSLog(@"[nacre] UNUserNotificationCenter already had a delegate (%@). "
          @"@nacrejs/user-notifications forwards every callback to it; it also keeps deciding "
          @"how notifications are presented in the foreground when it implements "
          @"willPresentNotification, so foregroundPresentationOptions has no effect then.",
          NSStringFromClass([(NSObject*)existing class]));
  }
  center.delegate = self;
}

// After installing, the delegate was replaced by someone else (the host or another SDK assigned it
// directly). Don't take it back: if we took it back and forwarded to it, and it also recorded the
// previous delegate (this one) and forwarded back, that would loop forever.
// Just say so. If it forwards callbacks to the previous delegate, events reach JS as usual;
// otherwise they don't
- (void)checkStillInstalled {
  if (!self.installed || self.warnedReplaced) return;
  id<UNUserNotificationCenterDelegate> now = self.center.delegate;
  if (now == self) return;
  self.warnedReplaced = YES;
  NSLog(@"[nacre] UNUserNotificationCenter.delegate is now %@, not the one "
        @"@nacrejs/user-notifications installed at launch. The notification and "
        @"notificationclick events reach JS only if that delegate forwards its "
        @"callbacks to the previous delegate, and foregroundPresentationOptions is ignored "
        @"unless it does.",
        now != nil ? NSStringFromClass([(NSObject*)now class]) : @"nil");
}

- (void)applicationDidFinishLaunching:(NSNotification*)note {
  [self checkStillInstalled];
}

- (void)flushHeldResponses {
  if (self.heldResponses.count == 0) return;
  NSArray<NSString*>* held = [self.heldResponses copy];
  [self.heldResponses removeAllObjects];
  for (NSString* json in held) {
    nacre_bridge::NacreEmitEventWithJSON(self.center, nacre_bridge::kCenterClass,
                                         nacre_bridge::kResponseEvent, json,
                                         "UNNotificationResponseEvent");
  }
}

// ---- Delegate methods not implemented here are forwarded to next ----
// Only openSettingsForNotification: for now; new ones the system adds later are forwarded the same
// way
- (BOOL)respondsToSelector:(SEL)selector {
  return [super respondsToSelector:selector] || [(id)self.next respondsToSelector:selector];
}

- (id)forwardingTargetForSelector:(SEL)selector {
  id next = self.next;
  return [next respondsToSelector:selector] ? next : nil;
}

// A notification arrived while the app is in the foreground, and the system asks how to show it.
// Neither the documentation nor the header says which thread this callback comes on, so the main
// thread isn't assumed here.
//
// The event carries this notification: events are dispatched on the next turn, and when the
// foreground presentation is empty, this notification can't be read anywhere afterwards
- (void)userNotificationCenter:(UNUserNotificationCenter*)center
       willPresentNotification:(UNNotification*)notification
         withCompletionHandler:(void (^)(UNNotificationPresentationOptions))completionHandler {
  NSString* json =
      nacre_bridge::JSONText(@{@"notification": nacre_bridge::NotificationToJSON(notification)});
  nacre_bridge::OnMain(^{
    if (!self.wantsPresent) return;
    nacre_bridge::NacreEmitEventWithJSON(self.center, nacre_bridge::kCenterClass,
                                         nacre_bridge::kPresentEvent, json,
                                         "UNNotificationPresentEvent");
  });
  id<UNUserNotificationCenterDelegate> next = self.next;
  if ([next respondsToSelector:_cmd]) {
    // The previous delegate answers the system itself, so it decides how to show it
    [next userNotificationCenter:center
         willPresentNotification:notification
           withCompletionHandler:completionHandler];
    return;
  }
  // Answer with the value JS set in advance, without entering JS
  completionHandler(self.presentation);
}

// The user acted on a notification: opened it, swiped it away, tapped a custom button. Both local
// and remote notifications come through here.
//
// With listeners, dispatch; without, keep it, at most kMaxHeldResponses, dropping the oldest
// beyond that. The tap that launches the app from a notification is exactly this case: when the
// system hands it over, JS hasn't yet reached the line that registers the listener
- (void)userNotificationCenter:(UNUserNotificationCenter*)center
    didReceiveNotificationResponse:(UNNotificationResponse*)response
             withCompletionHandler:(void (^)(void))completionHandler {
  NSString* json =
      nacre_bridge::JSONText(@{@"response": nacre_bridge::ResponseToJSON(response)});
  id<UNUserNotificationCenterDelegate> next = self.next;
  BOOL forwards = [next respondsToSelector:_cmd];
  nacre_bridge::OnMain(^{
    if (self.wantsResponse) {
      nacre_bridge::NacreEmitEventWithJSON(self.center, nacre_bridge::kCenterClass,
                                           nacre_bridge::kResponseEvent, json,
                                         "UNNotificationResponseEvent");
    } else {
      [self.heldResponses addObject:json];
      while (self.heldResponses.count > nacre_bridge::kMaxHeldResponses) {
        [self.heldResponses removeObjectAtIndex:0];
      }
    }
    // Tell the system "done handling". Queued one turn after the event: listeners run synchronously in
    // that turn, so when the system gets "done handling", whatever the listeners did synchronously is
    // finished
    if (!forwards) dispatch_async(dispatch_get_main_queue(), completionHandler);
  });
  if (forwards) {
    // The previous delegate tells the system "done handling" itself
    [next userNotificationCenter:center
        didReceiveNotificationResponse:response
                 withCompletionHandler:completionHandler];
  }
}

@end

// ---- Registration ----
// Reached once the framework is embedded in the app, with no code needed in the host
@interface NacreUserNotificationsRegistration : NSObject
@end
@implementation NacreUserNotificationsRegistration
+ (void)load {
  nacre_bridge::RegisterUserNotificationsClasses();
  nacre_bridge::NacreDomain d;
  d.name = "user-notifications";
  d.classes = {UNUserNotificationCenter.class};
  d.callAsync = nacre_bridge::UserNotificationsCallAsync;
  d.subscribe = nacre_bridge::UserNotificationsSubscribe;
  nacre_bridge::NacreRegisterDomain(d);
  nacre_bridge::NacreRegisterBuiltinParts(self);

  // Install the delegate now. The header says: The delegate must be set before the
  // application returns from application:didFinishLaunchingWithOptions:.
  // An embedded framework can't change the host shell, and this is the only point that comes before
  // that; the system's "finished launching" notification is posted only **after** that method
  // returns (Apple's documentation).
  // main() hasn't started yet, so getting the notification center is wrapped in @try (see center):
  // if installing fails here, it is installed again the first time JS gets the notification center
  [NacreNotificationHub.shared installIfNeeded];
  // After the host's launch code has run, take a look: if the delegate was replaced, report it
  [NSNotificationCenter.defaultCenter addObserver:NacreNotificationHub.shared
                                         selector:@selector(applicationDidFinishLaunching:)
                                             name:UIApplicationDidFinishLaunchingNotification
                                           object:nil];
}
@end
