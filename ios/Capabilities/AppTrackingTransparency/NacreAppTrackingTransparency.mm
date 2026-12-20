// Tracking authorization and the advertising identifier: ATTrackingManager, ASIdentifierManager.
//
// This is a capability package, not part of the core: it is compiled into its own framework,
// embedded only in projects that install @nacrejs/app-tracking-transparency. It is split out
// because once these two system frameworks are linked, the app has to put
// NSUserTrackingUsageDescription (a sentence shown to the user) in its Info.plist, and most apps
// don't need the advertising identifier.
//
// It uses only the header meant for capability packages and doesn't touch the core's internal
// header NacreBridge.h.
//
// Neither class has instances to manage:
//   ATTrackingManager    All members are class-level; it can't be created (the header marks
//                        both init and new unavailable)
//   ASIdentifierManager  Obtained from +sharedManager. Despite the name shared, measured, the
//                        system gives a new object each time; "the same one every time" is
//                        guaranteed on the JS side (see the part)
#import <Nacre/NacreExtension.h>

#import <AdSupport/AdSupport.h>
#import <AppTrackingTransparency/AppTrackingTransparency.h>
#import <Foundation/Foundation.h>

namespace nacre_bridge {

// Authorization status. On the JS side it is a string: the constant without its prefix, with a
// lowercase first letter
NACRE_ENUM_MAP(TrackingAuthorizationStatus, ATTrackingManagerAuthorizationStatus,
               @"notDetermined": @(ATTrackingManagerAuthorizationStatusNotDetermined),
               @"restricted": @(ATTrackingManagerAuthorizationStatusRestricted),
               @"denied": @(ATTrackingManagerAuthorizationStatusDenied),
               @"authorized": @(ATTrackingManagerAuthorizationStatusAuthorized))

// Without this usage description, the system terminates the app the moment authorization is
// requested, and JS can't catch it. The CLI already checks this when generating the project (this
// package's manifest has requires.infoPlist); checking again here is for host projects built by
// hand without the CLI: it turns the termination into an error
static BOOL HasUsageDescription() {
  id text = [NSBundle.mainBundle objectForInfoDictionaryKey:@"NSUserTrackingUsageDescription"];
  return [text isKindOfClass:NSString.class] && ((NSString*)text).length > 0;
}

static void ATTrackingManager_Static_status_Get(nacre::NativeCall& call, void*) {
  const ATTrackingManagerAuthorizationStatus status =
      ATTrackingManager.trackingAuthorizationStatus;
  NSString* name = NameForTrackingAuthorizationStatus(status);
  if (name == nil) {
    call.ThrowTypeError("trackingAuthorizationStatus has a value this runtime does not know (" +
                        std::to_string((unsigned long)status) + ")");
    return;
  }
  call.ReturnString(name.UTF8String);
}

static void ATTrackingManager_Static_request(nacre::NativeCall& call, void*) {
  double blockId = 0;
  if (!call.AsDouble(0, "completion", &blockId)) return;
  const NSInteger completion = static_cast<NSInteger>(blockId);
  if (!HasUsageDescription()) {
    call.ThrowTypeError("requestTrackingAuthorization needs NSUserTrackingUsageDescription in "
                        "Info.plist; without it the system terminates the app");
    return;
  }
  [ATTrackingManager requestTrackingAuthorizationWithCompletionHandler:^(
                         ATTrackingManagerAuthorizationStatus status) {
    NSString* name = NameForTrackingAuthorizationStatus(status);
    NSString* json = name != nil
                         ? [NSString stringWithFormat:@"[\"%@\"]", name]
                         : [NSString stringWithFormat:@"[null,%lu]", (unsigned long)status];
    dispatch_async(dispatch_get_main_queue(), ^{
      NacreCallBlockLater(completion, json);
    });
  }];
  call.ReturnUndefined();
}

static void ASIdentifierManager_Static_shared(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep([ASIdentifierManager sharedManager]), "ASIdentifierManager"});
}

static void ASIdentifierManager_advertisingIdentifier_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError("advertisingIdentifier: Illegal invocation");
    return;
  }
  ASIdentifierManager* manager = (__bridge ASIdentifierManager*)raw;
  NSString* uuid = manager.advertisingIdentifier.UUIDString;
  if (uuid == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(uuid));
}

}  // namespace nacre_bridge

@interface NacreAppTrackingTransparencyDomain : NSObject
@end
@implementation NacreAppTrackingTransparencyDomain
+ (void)load {
  using namespace nacre_bridge;
  {
    nacre::NativeClassDef def;
    def.name = "ATTrackingManager";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint =
        "has no instances; use ATTrackingManager.trackingAuthorizationStatus and "
        "ATTrackingManager.requestTrackingAuthorization()";
    def.static_properties = {
        {"trackingAuthorizationStatus", ATTrackingManager_Static_status_Get, nullptr, nullptr},
    };
    def.static_methods = {
        {"__requestTrackingAuthorization", ATTrackingManager_Static_request, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "ASIdentifierManager";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "is created by the runtime, not by new";
    def.properties = {
        {"advertisingIdentifier", ASIdentifierManager_advertisingIdentifier_Get, nullptr, nullptr},
    };
    def.static_methods = {
        {"__sharedManager", ASIdentifierManager_Static_shared, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  NacreRegisterBuiltinParts(self);
}
@end
