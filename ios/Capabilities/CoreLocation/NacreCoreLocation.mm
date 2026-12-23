// Location: CLLocationManager, "while using the app" location only.
//
// This is a capability package (@nacrejs/core-location), compiled into a separate framework, so it
// uses only the header meant for capability packages and doesn't touch the core's internal header
// NacreBridge.h. The core's argument macros (NACRE_NUM and the like) are in the internal header
// and unavailable here: values from JS are validated in MetersFromJS below. It is the same rule:
// a wrong type is an error, with no conversion.
//
// Registered with NacreRegisterDomain (one table), not the older two-handler style the keychain
// uses.
//
// Done:
//   - Construction, authorization status (two read-only properties), requesting "while in use"
//     authorization
//   - desiredAccuracy, distanceFilter
//   - Continuous updates (start / stop), a single request (requestLocation), the most recent
//     location
//   - The delegate's three methods become events: locationupdate / locationerror /
//     authorizationchange
//
// Not done (the JS side doesn't have these names at all): always-on location, background
// location, geofencing, the compass, temporary precise location, geocoding.
//
// Locations (CLLocation) aren't wrapped as native objects: they are immutable values, crossing the
// bridge as a JSON object, and the JS side builds them into read-only values.
#import <Nacre/NacreExtension.h>

#import <CoreLocation/CoreLocation.h>
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>

#include <cmath>

// ---- Delegate ----
//
// CLLocationManager.delegate is its own slot that no other domain uses, so install it directly.
// **Install it when the object is created**, without waiting for the first listener: after the
// object is created, the system proactively reports the authorization status once, and only to a
// delegate installed at that moment (measured on a Mac: a delegate installed right after creation
// received it, one installed 1.5 seconds later didn't, and switching delegates doesn't report
// again).
//
// It holds no JS functions. The manager holds it through an associated object;
// manager.delegate is weak.
@interface NacreLocationDelegate : NSObject <CLLocationManagerDelegate>
// Whether each of the three events has listeners. Not dispatched when it has none
@property(nonatomic) BOOL wantsUpdates;
@property(nonatomic) BOOL wantsErrors;
@property(nonatomic) BOOL wantsAuthorization;
// After startUpdatingLocation, before stopUpdatingLocation
@property(nonatomic) BOOL updating;
// requestLocation() / requestWhenInUseAuthorization() calls not yet settled
@property(nonatomic, strong) NSMutableArray<NacreAsyncDone>* locationWaiters;
@property(nonatomic, strong) NSMutableArray<NacreAsyncDone>* authorizationWaiters;
- (void)rejectLocationWaiters:(NacreAsyncResult*)failure;
@end

static const void* kNacreLocationDelegateKey = &kNacreLocationDelegateKey;

namespace nacre_bridge {

// No aliases (kCLAuthorizationStatusAuthorized is the old name of authorizedAlways, deprecated
// since iOS 8, not accepted)
NACRE_ENUM_MAP(LocationAuthorizationStatus, CLAuthorizationStatus,
               @"notDetermined": @(kCLAuthorizationStatusNotDetermined),
               @"restricted": @(kCLAuthorizationStatusRestricted),
               @"denied": @(kCLAuthorizationStatusDenied),
               @"authorizedAlways": @(kCLAuthorizationStatusAuthorizedAlways),
               @"authorizedWhenInUse": @(kCLAuthorizationStatusAuthorizedWhenInUse))

NACRE_ENUM_MAP(LocationAccuracyAuthorization, CLAccuracyAuthorization,
               @"fullAccuracy": @(CLAccuracyAuthorizationFullAccuracy),
               @"reducedAccuracy": @(CLAccuracyAuthorizationReducedAccuracy))

namespace {

NSString* const kEventNames = @"locationupdate / locationerror / authorizationchange";
NSString* const kAccuracyNames = @"best / bestForNavigation / reduced";
NSString* const kDistanceFilterNames = @"none";
NSString* const kUsageKey = @"NSLocationWhenInUseUsageDescription";

NacreLocationDelegate* DelegateOf(CLLocationManager* manager) {
  return objc_getAssociatedObject(manager, kNacreLocationDelegateKey);
}

NSString* StatusName(CLAuthorizationStatus status) {
  return NameForLocationAuthorizationStatus(status) ?: @"notDetermined";
}

// ---- JSON ----
// This file can't use the core's EncodeJSON, so it encodes on its own. Everything encoded is a
// dictionary built by the functions below, whose numbers have gone through Number(), so there
// are no NaN or infinities
NSString* JSONText(id value) {
  NSData* data = [NSJSONSerialization dataWithJSONObject:value
                                                 options:NSJSONWritingFragmentsAllowed
                                                   error:nil];
  return data != nil ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]
                     : @"null";
}

id Number(double v) {
  return std::isfinite(v) ? @(v) : @0;
}

// Accuracy, speed, course: the header says "a negative number means this quantity is invalid".
// A negative number isn't a quantity but a marker for "none", so JS gets null
id ValidOrNull(double v) {
  return std::isfinite(v) && v >= 0 ? (id) @(v) : (id)NSNull.null;
}

// Altitude: the header says "a negative vertical accuracy means the altitude is invalid". The
// number in altitude then (0 in the simulator) wasn't measured, so both altitudes are null too.
// Consistent with the Web's coords.altitude: null when unavailable
id AltitudeOrNull(double altitude, double verticalAccuracy) {
  bool valid = std::isfinite(verticalAccuracy) && verticalAccuracy >= 0;
  return valid && std::isfinite(altitude) ? (id) @(altitude) : (id)NSNull.null;
}

NSDictionary* LocationToJSON(CLLocation* location) {
  CLLocationSourceInformation* source = location.sourceInformation;
  return @{
    @"latitude": Number(location.coordinate.latitude),
    @"longitude": Number(location.coordinate.longitude),
    @"altitude": AltitudeOrNull(location.altitude, location.verticalAccuracy),
    @"ellipsoidalAltitude": AltitudeOrNull(location.ellipsoidalAltitude,
                                           location.verticalAccuracy),
    @"horizontalAccuracy": ValidOrNull(location.horizontalAccuracy),
    @"verticalAccuracy": ValidOrNull(location.verticalAccuracy),
    @"speed": ValidOrNull(location.speed),
    @"speedAccuracy": ValidOrNull(location.speedAccuracy),
    @"course": ValidOrNull(location.course),
    @"courseAccuracy": ValidOrNull(location.courseAccuracy),
    // Milliseconds, the quantity of Date.prototype.getTime(). The JS side builds a Date
    @"timestamp": Number(std::round(location.timestamp.timeIntervalSince1970 * 1000.0)),
    @"sourceInformation": source != nil
        ? (id) @{@"isSimulatedBySoftware": @(source.isSimulatedBySoftware),
                 @"isProducedByAccessory": @(source.isProducedByAccessory)}
        : (id)NSNull.null,
  };
}

// ---- desiredAccuracy / distanceFilter ----
// "Meters, or a name". Behind the names are the system's sentinel constants (best is -1,
// bestForNavigation is -2, reduced is 6380000, none is -1, measured on a Mac); they are markers,
// not quantities, so JS writes a name and reads back a name; the mapping stays here, the same rule
// as other sentinel constants (UIStackView's spacing = 'system')
id AccuracyToJS(CLLocationAccuracy v) {
  if (v == kCLLocationAccuracyBest) return @"best";
  if (v == kCLLocationAccuracyBestForNavigation) return @"bestForNavigation";
  if (v == kCLLocationAccuracyReduced) return @"reduced";
  return Number(v);
}

id DistanceFilterToJS(CLLocationDistance v) {
  if (v == kCLDistanceFilterNone) return @"none";
  return Number(v);
}

// The JS side has already converted it to "a number, or a string" (toNumberOrName). This only
// validates: a string must be a known name, a number must be finite and not below 0 (negative
// numbers are sentinel territory and can only be written as names). On failure, fill error and
// return false, leaving the native property unchanged
bool MetersFromJS(id value, NSString* key, NSDictionary<NSString*, NSNumber*>* names,
                  NSString* choices, double* out, std::string* error) {
  if ([value isKindOfClass:NSString.class]) {
    NSNumber* named = names[(NSString*)value];
    if (named == nil) {
      *error = EnumError(key, value, choices);
      return false;
    }
    *out = named.doubleValue;
    return true;
  }
  BOOL isNumber = [value isKindOfClass:NSNumber.class] &&
                  CFGetTypeID((__bridge CFTypeRef)value) != CFBooleanGetTypeID();
  double meters = isNumber ? ((NSNumber*)value).doubleValue : NAN;
  if (!std::isfinite(meters) || meters < 0) {
    *error = [NSString stringWithFormat:
                  @"%@ must be a non-negative number of meters or one of: %@", key, choices]
                 .UTF8String;
    return false;
  }
  *out = meters;
  return true;
}

// ---- Errors ----
// The upper layer gets a usable category (name), and the lower layer passes the NSError's code and
// domain through as is: the same division of labor as file I/O and the keychain
NSString* LocationErrorName(NSError* error) {
  if (![error.domain isEqualToString:kCLErrorDomain]) return @"NSError";
  switch ((CLError)error.code) {
    case kCLErrorDenied:
      return @"NotAllowedError";
    case kCLErrorLocationUnknown:
      return @"LocationUnknownError";
    case kCLErrorNetwork:
      return @"NetworkError";
    default:
      return @"NSError";
  }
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
  return Failure(LocationErrorName(error), error.localizedDescription ?: @"",
                 error.code, error.domain ?: @"");
}

NacreAsyncResult* DoneJSON(id value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.json = value;
  return r;
}

// requestLocation() is cancelled by start / stop. The header: startUpdatingLocation immediately
// cancels the one that hasn't completed, and stopUpdatingLocation can be used to cancel it
// explicitly; in both cases the system doesn't call back again, so it is settled here
NacreAsyncResult* Aborted(NSString* by) {
  return Failure(@"AbortError",
                 [NSString stringWithFormat:@"requestLocation was cancelled by %@", by], 0,
                 @"");
}

static void Manager_Ctor(nacre::NativeCall& call, void*) {
  CLLocationManager* manager = [[CLLocationManager alloc] init];
  NacreLocationDelegate* hop = [NacreLocationDelegate new];
  hop.locationWaiters = [NSMutableArray array];
  hop.authorizationWaiters = [NSMutableArray array];
  objc_setAssociatedObject(manager, kNacreLocationDelegateKey, hop,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  manager.delegate = hop;
  call.BindSelf({NacreKeep(manager), "CLLocationManager"});
}

static void Manager_authorizationStatus_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("authorizationStatus: Illegal invocation"); return; }
  call.ReturnString(StatusName(((__bridge CLLocationManager*)raw).authorizationStatus).UTF8String);
}

static void Manager_accuracyAuthorization_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("accuracyAuthorization: Illegal invocation"); return; }
  NSString* s = NameForLocationAccuracyAuthorization(
                    ((__bridge CLLocationManager*)raw).accuracyAuthorization)
                    ?: @"fullAccuracy";
  call.ReturnString(s.UTF8String);
}

static void Manager_desiredAccuracy_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("desiredAccuracy: Illegal invocation"); return; }
  id v = AccuracyToJS(((__bridge CLLocationManager*)raw).desiredAccuracy);
  if ([v isKindOfClass:NSString.class]) call.ReturnString(((NSString*)v).UTF8String);
  else call.ReturnNumber([v doubleValue]);
}

static void Manager_desiredAccuracy_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("desiredAccuracy: Illegal invocation"); return; }
  id value = nil;
  if (call.ArgCount() > 0) {
    if (call.IsStringValue(call.Arg(0))) {
      std::u16string u16;
      if (!call.AsUtf16(0, &u16)) return;
      value = NSStringFromUtf16(u16);
    } else if (call.IsNumberValue(call.Arg(0))) {
      double d = 0;
      if (!call.AsDouble(0, "desiredAccuracy", &d)) return;
      value = @(d);
    }
  }
  double meters = 0;
  std::string err;
  NSDictionary<NSString*, NSNumber*>* names = @{
    @"best": @(kCLLocationAccuracyBest),
    @"bestForNavigation": @(kCLLocationAccuracyBestForNavigation),
    @"reduced": @(kCLLocationAccuracyReduced),
  };
  if (!MetersFromJS(value, @"desiredAccuracy", names, kAccuracyNames, &meters, &err)) {
    if ([value isKindOfClass:NSString.class]) call.Warn(err);
    else call.ThrowTypeError(err);
    return;
  }
  ((__bridge CLLocationManager*)raw).desiredAccuracy = meters;
}

static void Manager_distanceFilter_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("distanceFilter: Illegal invocation"); return; }
  id v = DistanceFilterToJS(((__bridge CLLocationManager*)raw).distanceFilter);
  if ([v isKindOfClass:NSString.class]) call.ReturnString(((NSString*)v).UTF8String);
  else call.ReturnNumber([v doubleValue]);
}

static void Manager_distanceFilter_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("distanceFilter: Illegal invocation"); return; }
  id value = nil;
  if (call.ArgCount() > 0) {
    if (call.IsStringValue(call.Arg(0))) {
      std::u16string u16;
      if (!call.AsUtf16(0, &u16)) return;
      value = NSStringFromUtf16(u16);
    } else if (call.IsNumberValue(call.Arg(0))) {
      double d = 0;
      if (!call.AsDouble(0, "distanceFilter", &d)) return;
      value = @(d);
    }
  }
  double meters = 0;
  std::string err;
  NSDictionary<NSString*, NSNumber*>* names = @{@"none": @(kCLDistanceFilterNone)};
  if (!MetersFromJS(value, @"distanceFilter", names, kDistanceFilterNames, &meters, &err)) {
    if ([value isKindOfClass:NSString.class]) call.Warn(err);
    else call.ThrowTypeError(err);
    return;
  }
  ((__bridge CLLocationManager*)raw).distanceFilter = meters;
}

static void Manager_locationRaw_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("location: Illegal invocation"); return; }
  CLLocation* location = ((__bridge CLLocationManager*)raw).location;
  if (location == nil) { call.ReturnNull(); return; }
  call.ReturnJson(EncodeJSON(LocationToJSON(location)));
}

static void Manager_startUpdatingLocation(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("startUpdatingLocation: Illegal invocation"); return; }
  CLLocationManager* manager = (__bridge CLLocationManager*)raw;
  NacreLocationDelegate* hop = DelegateOf(manager);
  [hop rejectLocationWaiters:Aborted(@"startUpdatingLocation()")];
  hop.updating = YES;
  [manager startUpdatingLocation];
  call.ReturnUndefined();
}

static void Manager_stopUpdatingLocation(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("stopUpdatingLocation: Illegal invocation"); return; }
  CLLocationManager* manager = (__bridge CLLocationManager*)raw;
  NacreLocationDelegate* hop = DelegateOf(manager);
  [hop rejectLocationWaiters:Aborted(@"stopUpdatingLocation()")];
  hop.updating = NO;
  [manager stopUpdatingLocation];
  call.ReturnUndefined();
}

// ---- The two that return Promises ----
//
// Neither of these system methods returns anything; results come from the delegate. They are
// one-off requests, so the JS side gets a Promise; here done is stored on the delegate and
// settled when the delegate's callback arrives.
//
// **Every path must settle.** In several cases the system does nothing and never calls back (per
// the header): the status is already decided, Info.plist lacks the usage description, the app
// isn't in use. All of these are checked before calling the system and settled on the spot, so no
// Promise is left that never settles.
bool CoreLocationCallAsync(id object, const std::string& name, const std::string& argsJSON,
                           const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:CLLocationManager.class]) return false;
  CLLocationManager* manager = (CLLocationManager*)object;
  NacreLocationDelegate* hop = DelegateOf(manager);
  CLAuthorizationStatus status = manager.authorizationStatus;

  if (name == "requestWhenInUseAuthorization") {
    // Already asked: the system won't prompt again and won't call back. Give the current status
    if (status != kCLAuthorizationStatusNotDetermined) {
      done(DoneJSON(StatusName(status)));
      return true;
    }
    if ([NSBundle.mainBundle objectForInfoDictionaryKey:kUsageKey] == nil) {
      done(Failure(@"InvalidStateError",
                   @"requestWhenInUseAuthorization: NSLocationWhenInUseUsageDescription is "
                   @"missing from Info.plist, so the system will not ask; add it under "
                   @"infoPlist in nacre.config.json",
                   0, @""));
      return true;
    }
    if (UIApplication.sharedApplication.applicationState == UIApplicationStateBackground) {
      done(Failure(@"InvalidStateError",
                   @"requestWhenInUseAuthorization: the app is in the background, and the "
                   @"system only asks while the app is in use",
                   0, @""));
      return true;
    }
    [hop.authorizationWaiters addObject:[done copy]];
    // If one is already waiting, don't call again: there is only one prompt, and everyone waiting
    // settles together
    if (hop.authorizationWaiters.count == 1) [manager requestWhenInUseAuthorization];
    return true;
  }

  if (name == "requestLocation") {
    // Whether the system calls back without authorization varies by status and hasn't been measured;
    // don't depend on it here and reject on the spot. The error code and domain are the pair the
    // system gives for "denied"
    if (status != kCLAuthorizationStatusAuthorizedWhenInUse &&
        status != kCLAuthorizationStatusAuthorizedAlways) {
      NSString* why = status == kCLAuthorizationStatusNotDetermined
          ? @"requestLocation: location authorization has not been requested yet; call "
            @"requestWhenInUseAuthorization() first"
          : [NSString stringWithFormat:@"requestLocation: location access is %@",
                                       StatusName(status)];
      done(Failure(@"NotAllowedError", why, kCLErrorDenied, kCLErrorDomain));
      return true;
    }
    // The header: requestLocation can't be used together with startUpdatingLocation
    if (hop.updating) {
      done(Failure(@"InvalidStateError",
                   @"requestLocation: location updates are running; read the locationupdate "
                   @"event instead, or call stopUpdatingLocation() first",
                   0, @""));
      return true;
    }
    [hop.locationWaiters addObject:[done copy]];
    // The header: only one request can be outstanding at a time. Later ones settle together with it
    if (hop.locationWaiters.count == 1) [manager requestLocation];
    return true;
  }
  return false;
}

// ---- Subscriptions ----
// The delegate stays installed; this only records "whether anyone listens to this event"
NacreSubscribed CoreLocationSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  if (![object isKindOfClass:CLLocationManager.class]) return false;
  NacreLocationDelegate* hop = DelegateOf((CLLocationManager*)object);
  if ([type isEqualToString:@"locationupdate"]) {
    hop.wantsUpdates = on;
  } else if ([type isEqualToString:@"locationerror"]) {
    hop.wantsErrors = on;
  } else if ([type isEqualToString:@"authorizationchange"]) {
    hop.wantsAuthorization = on;
  } else {
    return NacreSubscribed::UnknownEvent;
  }
  return true;
}

}  // namespace

}  // namespace nacre_bridge

@implementation NacreLocationDelegate

- (void)rejectLocationWaiters:(NacreAsyncResult*)failure {
  if (self.locationWaiters.count == 0) return;
  NSArray<NacreAsyncDone>* waiters = [self.locationWaiters copy];
  [self.locationWaiters removeAllObjects];
  for (NacreAsyncDone done in waiters) done(failure);
}

// locations has at least one, ordered from oldest to newest, the last being the latest.
// The event carries this batch of locations: events are dispatched on the next turn, when
// manager.location may already be a newer one, and the earlier ones in this batch could never be
// read again
- (void)locationManager:(CLLocationManager*)manager
     didUpdateLocations:(NSArray<CLLocation*>*)locations {
  if (locations.count == 0) return;
  if (self.locationWaiters.count > 0) {
    NSArray<NacreAsyncDone>* waiters = [self.locationWaiters copy];
    [self.locationWaiters removeAllObjects];
    NacreAsyncResult* result = nacre_bridge::DoneJSON(
        nacre_bridge::LocationToJSON(locations.lastObject));
    for (NacreAsyncDone done in waiters) done(result);
  }
  if (!self.wantsUpdates) return;
  NSMutableArray* list = [NSMutableArray arrayWithCapacity:locations.count];
  for (CLLocation* location in locations) {
    [list addObject:nacre_bridge::LocationToJSON(location)];
  }
  nacre_bridge::NacreEmitEventWithJSON(manager, "CLLocationManager", @"locationupdate",
                                       nacre_bridge::JSONText(@{@"locations": list}),
                                       "CLLocationUpdateEvent");
}

- (void)locationManager:(CLLocationManager*)manager didFailWithError:(NSError*)error {
  BOOL promptDeclined = [error.domain isEqualToString:kCLErrorDomain] &&
                        error.code == kCLErrorPromptDeclined;
  if (promptDeclined && self.authorizationWaiters.count > 0) {
    // The system says the prompt wasn't shown to the user: the authorization request ends here
    NSArray<NacreAsyncDone>* waiters = [self.authorizationWaiters copy];
    [self.authorizationWaiters removeAllObjects];
    NacreAsyncResult* failure = nacre_bridge::FailureFromError(error);
    for (NacreAsyncDone done in waiters) done(failure);
  } else if (!promptDeclined) {
    // A waiting requestLocation() exists only without continuous updates (see above), so this error
    // is the result of that request
    [self rejectLocationWaiters:nacre_bridge::FailureFromError(error)];
  }
  if (!self.wantsErrors) return;
  NSDictionary* fields = @{
    @"name": nacre_bridge::LocationErrorName(error),
    @"message": error.localizedDescription ?: @"",
    @"code": @(error.code),
    @"domain": error.domain ?: @"",
  };
  nacre_bridge::NacreEmitEventWithJSON(manager, "CLLocationManager", @"locationerror",
                                       nacre_bridge::JSONText(fields), "CLLocationErrorEvent");
}

// The authorization status or accuracy authorization changed; the system also calls this once
// after the object is created.
// The event doesn't carry the status: it can be read from the manager at dispatch time, and what
// is read is the value at that time
- (void)locationManagerDidChangeAuthorization:(CLLocationManager*)manager {
  CLAuthorizationStatus status = manager.authorizationStatus;
  if (status != kCLAuthorizationStatusNotDetermined && self.authorizationWaiters.count > 0) {
    NSArray<NacreAsyncDone>* waiters = [self.authorizationWaiters copy];
    [self.authorizationWaiters removeAllObjects];
    NacreAsyncResult* result = nacre_bridge::DoneJSON(nacre_bridge::StatusName(status));
    for (NacreAsyncDone done in waiters) done(result);
  }
  if (self.wantsAuthorization) {
    nacre_bridge::NacreEmitEvent(manager, "CLLocationManager", @"authorizationchange");
  }
}

@end

// ---- Registration ----
// Reached once the framework is embedded in the app, with no code needed in the host
@interface NacreCoreLocationRegistration : NSObject
@end
@implementation NacreCoreLocationRegistration
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "CLLocationManager";
  def.super_name = "NSObject";
  def.constructable = true;
  def.ctor = Manager_Ctor;
  def.properties = {
      {"authorizationStatus", Manager_authorizationStatus_Get, nullptr, nullptr},
      {"accuracyAuthorization", Manager_accuracyAuthorization_Get, nullptr, nullptr},
      {"desiredAccuracy", Manager_desiredAccuracy_Get, Manager_desiredAccuracy_Set, nullptr},
      {"distanceFilter", Manager_distanceFilter_Get, Manager_distanceFilter_Set, nullptr},
      {"location", Manager_locationRaw_Get, nullptr, nullptr},
  };
  def.methods = {
      {"startUpdatingLocation", Manager_startUpdatingLocation, nullptr},
      {"stopUpdatingLocation", Manager_stopUpdatingLocation, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));

  NacreDomain d;
  d.name = "core-location";
  d.classes = {CLLocationManager.class};
  d.callAsync = CoreLocationCallAsync;
  d.subscribe = CoreLocationSubscribe;
  NacreRegisterDomain(d);
  NacreRegisterBuiltinParts(self);
}
@end
