// Face ID / Touch ID authentication: LAContext.
//
// This is a capability package, not part of the core: apps that use it must put
// NSFaceIDUsageDescription in their Info.plist, and not every app does authentication.
// So it is compiled into its own framework, embedded only when the project installs
// @nacrejs/local-authentication.
//
// Uses only the header meant for capability packages and doesn't touch the core's internal header
// NacreBridge.h. Its argument macros (NACRE_NUM / NACRE_BOOL) are therefore unavailable, and type
// validation is written in this file: the rule is the same, conversion is done on the JS side,
// this only validates, and a wrong type fills in an error.
//
// The exposed surface:
//   new LAContext()
//   canEvaluatePolicy:error:            synchronous, split into two methods: canEvaluatePolicy()
//                                       returns a boolean, canEvaluatePolicyError() returns the
//                                       out-parameter error (null when authentication is possible)
//   evaluatePolicy:localizedReason:reply:   async, Promise
//   invalidate
//   biometryType (read-only), localizedFallbackTitle, localizedCancelTitle,
//   touchIDAuthenticationAllowableReuseDuration, interactionNotAllowed
#import <Nacre/NacreExtension.h>

#import <Foundation/Foundation.h>
#import <LocalAuthentication/LocalAuthentication.h>

#include <cmath>

namespace nacre_bridge {

// Authentication policies. iOS also has two for companion devices (the watch) since iOS 18,
// not exposed: there's no device at hand to verify them.
NACRE_ENUM_MAP(LocalAuthPolicy, LAPolicy,
               @"deviceOwnerAuthenticationWithBiometrics":
                   @(LAPolicyDeviceOwnerAuthenticationWithBiometrics),
               @"deviceOwnerAuthentication": @(LAPolicyDeviceOwnerAuthentication))

// Which biometric authentication the device supports. opticID never shows up on iPhone, but every
// value that can be read must have a name
NACRE_ENUM_MAP(LocalAuthBiometryType, LABiometryType,
               @"none": @(LABiometryTypeNone),
               @"touchID": @(LABiometryTypeTouchID),
               @"faceID": @(LABiometryTypeFaceID),
               @"opticID": @(LABiometryTypeOpticID))

static void LAContext_Ctor(nacre::NativeCall& call, void*) {
  call.BindSelf({NacreKeep([[LAContext alloc] init]), "LAContext"});
}

static void LAContext_biometryType_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("biometryType: Illegal invocation"); return; }
  LAContext* context = (__bridge LAContext*)raw;
  NSString* name = NameForLocalAuthBiometryType(context.biometryType);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static void LAContext_localizedFallbackTitle_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("localizedFallbackTitle: Illegal invocation"); return; }
  NSString* s = ((__bridge LAContext*)raw).localizedFallbackTitle;
  if (s == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(s));
}

static void LAContext_localizedFallbackTitle_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("localizedFallbackTitle: Illegal invocation"); return; }
  bool isNull = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &isNull, &u16)) return;
  ((__bridge LAContext*)raw).localizedFallbackTitle = isNull ? nil : NSStringFromUtf16(u16);
}

static void LAContext_localizedCancelTitle_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("localizedCancelTitle: Illegal invocation"); return; }
  NSString* s = ((__bridge LAContext*)raw).localizedCancelTitle;
  if (s == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(s));
}

static void LAContext_localizedCancelTitle_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("localizedCancelTitle: Illegal invocation"); return; }
  bool isNull = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &isNull, &u16)) return;
  ((__bridge LAContext*)raw).localizedCancelTitle = isNull ? nil : NSStringFromUtf16(u16);
}

static void LAContext_touchIDDuration_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError("touchIDAuthenticationAllowableReuseDuration: Illegal invocation");
    return;
  }
  call.ReturnNumber(((__bridge LAContext*)raw).touchIDAuthenticationAllowableReuseDuration);
}

static void LAContext_touchIDDuration_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError("touchIDAuthenticationAllowableReuseDuration: Illegal invocation");
    return;
  }
  double val = 0;
  if (!call.AsDouble(0, "touchIDAuthenticationAllowableReuseDuration", &val)) return;
  if (val < 0) {
    call.ThrowTypeError("touchIDAuthenticationAllowableReuseDuration must not be negative");
    return;
  }
  ((__bridge LAContext*)raw).touchIDAuthenticationAllowableReuseDuration = val;
}

static void LAContext_interactionNotAllowed_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("interactionNotAllowed: Illegal invocation"); return; }
  call.ReturnBool(((__bridge LAContext*)raw).interactionNotAllowed);
}

static void LAContext_interactionNotAllowed_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("interactionNotAllowed: Illegal invocation"); return; }
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  ((__bridge LAContext*)raw).interactionNotAllowed = val;
}

static NSString* LocalAuthenticationErrorName(NSError* error);

static std::string PolicyErrorJSON(NSError* error) {
  NSString* message = error.localizedDescription.length ? error.localizedDescription
                                                        : @"Policy cannot be evaluated";
  NSDictionary* fields = @{
    @"name": error != nil ? LocalAuthenticationErrorName(error) : @"NSError",
    @"message": message,
    @"code": @(error != nil ? error.code : 0),
    @"domain": error.domain ?: LAErrorDomain,
  };
  NSData* data = [NSJSONSerialization dataWithJSONObject:fields options:0 error:nil];
  NSString* text = data != nil ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]
                               : nil;
  return text != nil ? std::string(text.UTF8String) : "null";
}

static bool ReadPolicyArg(nacre::NativeCall& call, const char* what, LAPolicy* outPolicy) {
  if (call.ArgCount() < 1 || !call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError(EnumError(
        @(what), call.ArgCount() > 0 ? @(call.DescribeValue(call.Arg(0)).c_str()) : nil,
        NamesForLocalAuthPolicy()));
    return false;
  }
  std::string name;
  if (!call.AsString(0, &name)) return false;
  NSString* nsName = @(name.c_str());
  if (!LocalAuthPolicyFromName(nsName, outPolicy)) {
    call.ThrowTypeError(EnumError(@(what), nsName, NamesForLocalAuthPolicy()));
    return false;
  }
  return true;
}

static void LAContext_canEvaluatePolicy(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("canEvaluatePolicy: Illegal invocation"); return; }
  LAPolicy policy;
  if (!ReadPolicyArg(call, "canEvaluatePolicy", &policy)) return;
  call.ReturnBool([(__bridge LAContext*)raw canEvaluatePolicy:policy error:nil]);
}

static void LAContext_canEvaluatePolicyErrorRaw(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("canEvaluatePolicyError: Illegal invocation"); return; }
  LAPolicy policy;
  if (!ReadPolicyArg(call, "canEvaluatePolicyError", &policy)) return;
  NSError* why = nil;
  BOOL can = [(__bridge LAContext*)raw canEvaluatePolicy:policy error:&why];
  if (can) {
    call.ReturnNull();
    return;
  }
  call.ReturnJson(PolicyErrorJSON(why));
}

static void LAContext_invalidate(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("invalidate: Illegal invocation"); return; }
  [(__bridge LAContext*)raw invalidate];
  call.ReturnUndefined();
}

static void LAContext_checkPolicy(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("evaluatePolicy: Illegal invocation"); return; }
  LAPolicy policy;
  if (!ReadPolicyArg(call, "evaluatePolicy", &policy)) return;
  call.ReturnUndefined();
}

// ---- Authentication ----
// LAError -> err.name. The name is the constant without the LAError prefix plus an Error suffix;
// the raw value is in err.code. Only those that occur on iOS with these two policies are listed;
// the rest are all called NSError
static NSString* LocalAuthenticationErrorName(NSError* error) {
  if (![error.domain isEqualToString:LAErrorDomain]) return @"NSError";
  switch (error.code) {
    case LAErrorAuthenticationFailed: return @"AuthenticationFailedError";
    case LAErrorUserCancel: return @"UserCancelError";
    case LAErrorUserFallback: return @"UserFallbackError";
    case LAErrorSystemCancel: return @"SystemCancelError";
    case LAErrorPasscodeNotSet: return @"PasscodeNotSetError";
    case LAErrorBiometryNotAvailable: return @"BiometryNotAvailableError";
    case LAErrorBiometryNotEnrolled: return @"BiometryNotEnrolledError";
    case LAErrorBiometryLockout: return @"BiometryLockoutError";
    case LAErrorAppCancel: return @"AppCancelError";
    case LAErrorInvalidContext: return @"InvalidContextError";
    case LAErrorNotInteractive: return @"NotInteractiveError";
    default: return @"NSError";
  }
}

static NacreAsyncResult* ArgumentFailure(const std::string& message) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = @"TypeError";
  r.errorMessage = @(message.c_str());
  r.errorCode = 0;
  r.errorDomain = @"";
  return r;
}

static bool LocalAuthenticationCallAsync(id object, const std::string& name,
                                         const std::string& argsJSON,
                                         const std::vector<void*>& argPtrs,
                                         NacreAsyncDone done) {
  if (![object isKindOfClass:LAContext.class]) return false;
  NSString* sel = @(name.c_str());
  if (![sel isEqualToString:@"evaluatePolicy:localizedReason:"]) return false;
  LAContext* context = (LAContext*)object;
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  id policyName = args.count > 0 ? args[0] : nil;
  id reason = args.count > 1 ? args[1] : nil;

  // The JS side has already validated synchronously; this is native code's own floor: in these two
  // cases the system throws NSInvalidArgumentException (measured), and it must not get that far
  LAPolicy policy;
  if (!LocalAuthPolicyFromName(policyName, &policy)) {
    done(ArgumentFailure(EnumError(@"evaluatePolicy", policyName, NamesForLocalAuthPolicy())));
    return true;
  }
  if (![reason isKindOfClass:NSString.class] || [(NSString*)reason length] == 0) {
    done(ArgumentFailure("evaluatePolicy: localizedReason must be a non-empty string"));
    return true;
  }

  // reply is called on a private system queue (measured: not the main thread). done can be called on
  // any thread; going back to the main thread to settle is the core's job. The block captures
  // context, so it isn't released during authentication
  [context evaluatePolicy:policy
          localizedReason:(NSString*)reason
                    reply:^(BOOL success, NSError* error) {
    NacreAsyncResult* r = [NacreAsyncResult new];
    if (success) {
      r.boolValue = YES;
    } else {
      r.isError = YES;
      r.errorName = LocalAuthenticationErrorName(error);
      r.errorMessage = error.localizedDescription.length ? error.localizedDescription
                                                         : @"Authentication failed";
      r.errorCode = error.code;
      r.errorDomain = error.domain ?: LAErrorDomain;
    }
    (void)context;
    done(r);
  }];
  return true;
}

}  // namespace nacre_bridge

// ---- Registration ----
// +load is called automatically when the framework is loaded: always reached once embedded in the
// app, with no code needed in the host.
@interface NacreLocalAuthenticationRegistration : NSObject
@end

@implementation NacreLocalAuthenticationRegistration
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "LAContext";
  def.super_name = "NSObject";
  def.constructable = true;
  def.ctor = LAContext_Ctor;
  def.properties = {
      {"biometryType", LAContext_biometryType_Get, nullptr, nullptr},
      {"localizedFallbackTitle", LAContext_localizedFallbackTitle_Get,
       LAContext_localizedFallbackTitle_Set, nullptr},
      {"localizedCancelTitle", LAContext_localizedCancelTitle_Get,
       LAContext_localizedCancelTitle_Set, nullptr},
      {"touchIDAuthenticationAllowableReuseDuration", LAContext_touchIDDuration_Get,
       LAContext_touchIDDuration_Set, nullptr},
      {"interactionNotAllowed", LAContext_interactionNotAllowed_Get,
       LAContext_interactionNotAllowed_Set, nullptr},
  };
  def.methods = {
      {"canEvaluatePolicy", LAContext_canEvaluatePolicy, nullptr},
      {"__canEvaluatePolicyErrorRaw", LAContext_canEvaluatePolicyErrorRaw, nullptr},
      {"__checkPolicy", LAContext_checkPolicy, nullptr},
      {"invalidate", LAContext_invalidate, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));

  NacreDomain d;
  d.name = "local-authentication";
  d.classes = {LAContext.class};
  d.callAsync = LocalAuthenticationCallAsync;
  NacreRegisterDomain(d);
  NacreRegisterBuiltinParts(self);
}
@end
