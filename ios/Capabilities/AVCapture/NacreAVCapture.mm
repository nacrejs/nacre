// Camera preview and code scanning: the AVCaptureSession group (@nacrejs/av-capture).
//
// This is a capability package, not part of the core: apps that use it must put
// NSCameraUsageDescription in their own Info.plist. So this file uses only the header meant for
// capability packages and doesn't touch the core's internal header NacreBridge.h.
//
// The classes bound and how they look in JS:
//   AVCaptureDevice             Can't be new'd. Class methods ask for authorization and find
//                               cameras; instances have torch, zoom and focus. Writing
//                               properties requires a lock; without it the system throws
//                               NSGenericException, caught here and turned into a JS TypeError
//   AVCaptureDeviceInput        new AVCaptureDeviceInput(device)
//   AVCaptureSession            Adding and removing inputs and outputs, quality, start and stop
//                               (started and stopped on a background serial queue, settled when
//                               done); five notifications become five events
//   AVCaptureMetadataOutput     Recognized types and region; delegate callbacks become the
//                               detect event
//   AVCaptureVideoPreviewLayer  A CALayer subclass: session, how the picture fills, four
//                               coordinate conversions
//
// A recognized AVMetadataObject is a read-only value on the JS side, not a wrapper of a native
// object (its fields are given once by the system and never change). But the preview layer's
// transformedMetadataObjectForMetadataObject: wants that native object, so the objects recognized
// in one frame are put into a NacreMetadataBatch and handed to JS with the internal event
// @detect; the JS value remembers which batch it came from and its index, and hands them back
// when converting. The batch is held by the JS values and released only once they are collected.
//
// Explicitly not done: photos, video recording, per-frame pixel output, microphone, multiple
// cameras, AVCaptureConnection.
#import <Nacre/NacreExtension.h>

#import <AVFoundation/AVFoundation.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>

// ---- Objects recognized in one frame ----
@interface NacreMetadataBatch : NSObject
@property(nonatomic, copy) NSArray<AVMetadataObject*>* objects;
@end
@implementation NacreMetadataBatch
@end

namespace nacre_bridge {

NACRE_ENUM_MAP(CaptureAuthorizationStatus, AVAuthorizationStatus,
               @"notDetermined": @(AVAuthorizationStatusNotDetermined),
               @"restricted": @(AVAuthorizationStatusRestricted),
               @"denied": @(AVAuthorizationStatusDenied),
               @"authorized": @(AVAuthorizationStatusAuthorized))
NACRE_ENUM_MAP(CaptureDevicePosition, AVCaptureDevicePosition,
               @"unspecified": @(AVCaptureDevicePositionUnspecified),
               @"back": @(AVCaptureDevicePositionBack),
               @"front": @(AVCaptureDevicePositionFront))
NACRE_ENUM_MAP(CaptureTorchMode, AVCaptureTorchMode,
               @"off": @(AVCaptureTorchModeOff),
               @"on": @(AVCaptureTorchModeOn),
               @"auto": @(AVCaptureTorchModeAuto))
NACRE_ENUM_MAP(CaptureFocusMode, AVCaptureFocusMode,
               @"locked": @(AVCaptureFocusModeLocked),
               @"autoFocus": @(AVCaptureFocusModeAutoFocus),
               @"continuousAutoFocus": @(AVCaptureFocusModeContinuousAutoFocus))
NACRE_ENUM_MAP(CaptureRangeRestriction, AVCaptureAutoFocusRangeRestriction,
               @"none": @(AVCaptureAutoFocusRangeRestrictionNone),
               @"near": @(AVCaptureAutoFocusRangeRestrictionNear),
               @"far": @(AVCaptureAutoFocusRangeRestrictionFar))
static NSDictionary<NSString*, NSNumber*>* CaptureInterruptionReasonTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSMutableDictionary<NSString*, NSNumber*>* t = [@{
      @"videoDeviceNotAvailableInBackground":
          @(AVCaptureSessionInterruptionReasonVideoDeviceNotAvailableInBackground),
      @"audioDeviceInUseByAnotherClient":
          @(AVCaptureSessionInterruptionReasonAudioDeviceInUseByAnotherClient),
      @"videoDeviceInUseByAnotherClient":
          @(AVCaptureSessionInterruptionReasonVideoDeviceInUseByAnotherClient),
      @"videoDeviceNotAvailableWithMultipleForegroundApps":
          @(AVCaptureSessionInterruptionReasonVideoDeviceNotAvailableWithMultipleForegroundApps),
      @"videoDeviceNotAvailableDueToSystemPressure":
          @(AVCaptureSessionInterruptionReasonVideoDeviceNotAvailableDueToSystemPressure),
    } mutableCopy];
    if (@available(iOS 26.0, *)) {
      t[@"sensitiveContentMitigationActivated"] =
          @(AVCaptureSessionInterruptionReasonSensitiveContentMitigationActivated);
    }
    table = [t copy];
  });
  return table;
}
static NSString* NameForCaptureInterruptionReason(AVCaptureSessionInterruptionReason value) {
  NSDictionary<NSString*, NSNumber*>* table = CaptureInterruptionReasonTable();
  for (NSString* key in table) {
    if (table[key].integerValue == (NSInteger)value) return key;
  }
  return nil;
}

// ---- Enums whose values are NSString constants: JS name <-> system constant ----
// Names follow the rule: the constant without its type prefix, with the leading abbreviation all
// lowercase (QRCode -> qrCode).
// Constants new in iOS 27 are wrapped in both layers: whether the SDK knows them and whether the
// running device has them

static NSDictionary<NSString*, NSString*>* DeviceTypeTable(void) {
  static NSDictionary<NSString*, NSString*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSMutableDictionary<NSString*, NSString*>* t = [@{
      @"builtInWideAngleCamera": AVCaptureDeviceTypeBuiltInWideAngleCamera,
      @"builtInTelephotoCamera": AVCaptureDeviceTypeBuiltInTelephotoCamera,
      @"builtInUltraWideCamera": AVCaptureDeviceTypeBuiltInUltraWideCamera,
      @"builtInDualCamera": AVCaptureDeviceTypeBuiltInDualCamera,
      @"builtInDualWideCamera": AVCaptureDeviceTypeBuiltInDualWideCamera,
      @"builtInTripleCamera": AVCaptureDeviceTypeBuiltInTripleCamera,
      @"builtInTrueDepthCamera": AVCaptureDeviceTypeBuiltInTrueDepthCamera,
      @"builtInLiDARDepthCamera": AVCaptureDeviceTypeBuiltInLiDARDepthCamera,
      @"continuityCamera": AVCaptureDeviceTypeContinuityCamera,
      @"external": AVCaptureDeviceTypeExternal,
    } mutableCopy];
#if __IPHONE_OS_VERSION_MAX_ALLOWED >= 270100
    if (@available(iOS 27.1, *)) {
      t[@"builtInOuterUltraWideCamera"] = AVCaptureDeviceTypeBuiltInOuterUltraWideCamera;
      t[@"builtInInnerUltraWideCamera"] = AVCaptureDeviceTypeBuiltInInnerUltraWideCamera;
    }
#endif
    table = t;
  });
  return table;
}

static NSDictionary<NSString*, NSString*>* PresetTable(void) {
  static NSDictionary<NSString*, NSString*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"photo": AVCaptureSessionPresetPhoto,
      @"high": AVCaptureSessionPresetHigh,
      @"medium": AVCaptureSessionPresetMedium,
      @"low": AVCaptureSessionPresetLow,
      @"352x288": AVCaptureSessionPreset352x288,
      @"640x480": AVCaptureSessionPreset640x480,
      @"1280x720": AVCaptureSessionPreset1280x720,
      @"1920x1080": AVCaptureSessionPreset1920x1080,
      @"3840x2160": AVCaptureSessionPreset3840x2160,
      @"iFrame960x540": AVCaptureSessionPresetiFrame960x540,
      @"iFrame1280x720": AVCaptureSessionPresetiFrame1280x720,
      @"inputPriority": AVCaptureSessionPresetInputPriority,
    };
  });
  return table;
}

static NSDictionary<NSString*, NSString*>* MetadataTypeTable(void) {
  static NSDictionary<NSString*, NSString*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSMutableDictionary<NSString*, NSString*>* t = [@{
      @"qrCode": AVMetadataObjectTypeQRCode,
      @"microQRCode": AVMetadataObjectTypeMicroQRCode,
      @"aztecCode": AVMetadataObjectTypeAztecCode,
      @"dataMatrixCode": AVMetadataObjectTypeDataMatrixCode,
      @"pdf417Code": AVMetadataObjectTypePDF417Code,
      @"microPDF417Code": AVMetadataObjectTypeMicroPDF417Code,
      @"code128Code": AVMetadataObjectTypeCode128Code,
      @"code39Code": AVMetadataObjectTypeCode39Code,
      @"code39Mod43Code": AVMetadataObjectTypeCode39Mod43Code,
      @"code93Code": AVMetadataObjectTypeCode93Code,
      @"codabarCode": AVMetadataObjectTypeCodabarCode,
      @"ean13Code": AVMetadataObjectTypeEAN13Code,
      @"ean8Code": AVMetadataObjectTypeEAN8Code,
      @"upceCode": AVMetadataObjectTypeUPCECode,
      @"interleaved2of5Code": AVMetadataObjectTypeInterleaved2of5Code,
      @"itf14Code": AVMetadataObjectTypeITF14Code,
      @"gs1DataBarCode": AVMetadataObjectTypeGS1DataBarCode,
      @"gs1DataBarExpandedCode": AVMetadataObjectTypeGS1DataBarExpandedCode,
      @"gs1DataBarLimitedCode": AVMetadataObjectTypeGS1DataBarLimitedCode,
      @"face": AVMetadataObjectTypeFace,
      @"humanBody": AVMetadataObjectTypeHumanBody,
      @"humanFullBody": AVMetadataObjectTypeHumanFullBody,
      @"catBody": AVMetadataObjectTypeCatBody,
      @"dogBody": AVMetadataObjectTypeDogBody,
      @"salientObject": AVMetadataObjectTypeSalientObject,
    } mutableCopy];
    if (@available(iOS 26.0, *)) {
      t[@"catHead"] = AVMetadataObjectTypeCatHead;
      t[@"dogHead"] = AVMetadataObjectTypeDogHead;
    }
#if __IPHONE_OS_VERSION_MAX_ALLOWED >= 270000
    if (@available(iOS 27.0, *)) {
      t[@"focusTrackedObject"] = AVMetadataObjectTypeFocusTrackedObject;
      t[@"cinematicVideoMetadata"] = AVMetadataObjectTypeCinematicVideoMetadata;
    }
#endif
    table = t;
  });
  return table;
}

static NSDictionary<NSString*, NSString*>* GravityTable(void) {
  static NSDictionary<NSString*, NSString*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"resize": AVLayerVideoGravityResize,
      @"resizeAspect": AVLayerVideoGravityResizeAspect,
      @"resizeAspectFill": AVLayerVideoGravityResizeAspectFill,
    };
  });
  return table;
}

static NSString* ConstantNamed(NSDictionary<NSString*, NSString*>* table, id name) {
  return [name isKindOfClass:NSString.class] ? table[name] : nil;
}

static NSString* NameOfConstant(NSDictionary<NSString*, NSString*>* table, NSString* value) {
  for (NSString* name in table) {
    if ([table[name] isEqualToString:value]) return name;
  }
  return nil;
}

static NSString* ChoicesOf(NSDictionary<NSString*, NSString*>* table) {
  return [[table.allKeys sortedArrayUsingSelector:@selector(compare:)] componentsJoinedByString:@", "];
}

// Array of system constants -> array of names. Ones this runtime doesn't know yet (added by
// future systems) are left out
static NSArray<NSString*>* NamesOfConstants(NSDictionary<NSString*, NSString*>* table,
                                            NSArray<NSString*>* values) {
  NSMutableArray<NSString*>* names = [NSMutableArray array];
  for (NSString* value in values) {
    NSString* name = NameOfConstant(table, value);
    if (name != nil) [names addObject:name];
  }
  return names;
}

// This package does video only. Other media types (audio, muxed…) are always an error
static bool RequireVideo(id mediaType, NSString* what, std::string* error) {
  if ([mediaType isKindOfClass:NSString.class] && [mediaType isEqualToString:@"video"]) return true;
  *error = EnumError(what, mediaType, @"video");
  return false;
}

// An exception thrown by the system -> an error for JS: the member name plus the reason the system
// gives, without guessing at the cause.
// Writing without a lock, writing torchMode without a torch, a focus mode the camera doesn't
// support: the system throws NSGenericException for all of them, so they can't be told apart by
// exception name; the system's reason explains it (without a lock it says to call
// lockForConfiguration first, measured).
// Which class to throw goes by exception name:
//   NSRangeException    -> RangeError (zoom out of range, measured)
//   NSGenericException  -> DOMException InvalidStateError (can't be done in the current state)
//   others              -> TypeError (NSInvalidArgumentException means a bad argument)
static std::string Refusal(NSString* what, NSException* e) {
  NSString* message = [NSString stringWithFormat:@"%@: the system refused (%@)", what,
                                                 e.reason ?: e.name];
  if ([e.name isEqualToString:NSRangeException]) return NacreNamedError(@"RangeError", message);
  if ([e.name isEqualToString:NSGenericException]) {
    return NacreNamedError(@"InvalidStateError", message);
  }
  return message.UTF8String;
}

static NSDictionary* PointJSON(CGPoint p) { return @{@"x": @(p.x), @"y": @(p.y)}; }
static NSDictionary* RectJSON(CGRect r) {
  return @{@"x": @(r.origin.x), @"y": @(r.origin.y), @"width": @(r.size.width),
           @"height": @(r.size.height)};
}

// The JS side has already turned the struct's fields into numbers (structArg); this only
// validates
static bool PointFrom(id value, NSString* what, CGPoint* out, std::string* error) {
  if (![value isKindOfClass:NSDictionary.class]) {
    *error = [NSString stringWithFormat:@"%@ needs a point { x, y }", what].UTF8String;
    return false;
  }
  NSDictionary* d = value;
  if (!RequireNumber(d[@"x"], what, error) || !RequireNumber(d[@"y"], what, error)) return false;
  *out = CGPointMake([(NSNumber*)d[@"x"] doubleValue], [(NSNumber*)d[@"y"] doubleValue]);
  return true;
}
static bool RectFrom(id value, NSString* what, CGRect* out, std::string* error) {
  if (![value isKindOfClass:NSDictionary.class]) {
    *error = [NSString stringWithFormat:@"%@ needs a rect { x, y, width, height }", what].UTF8String;
    return false;
  }
  NSDictionary* d = value;
  for (NSString* f in @[@"x", @"y", @"width", @"height"]) {
    if (!RequireNumber(d[f], what, error)) return false;
  }
  *out = CGRectMake([(NSNumber*)d[@"x"] doubleValue], [(NSNumber*)d[@"y"] doubleValue],
                    [(NSNumber*)d[@"width"] doubleValue], [(NSNumber*)d[@"height"] doubleValue]);
  return true;
}

// A metadata object -> data for JS to build a value from. Returns nil for unrecognized types
static NSDictionary* DescribeMetadata(AVMetadataObject* object) {
  NSString* type = NameOfConstant(MetadataTypeTable(), object.type);
  if (type == nil) return nil;
  NSMutableDictionary* d = [@{@"type": type, @"bounds": RectJSON(object.bounds)} mutableCopy];
  if ([object isKindOfClass:AVMetadataMachineReadableCodeObject.class]) {
    AVMetadataMachineReadableCodeObject* code = (AVMetadataMachineReadableCodeObject*)object;
    d[@"stringValue"] = code.stringValue ?: (id)NSNull.null;
    NSMutableArray* corners = [NSMutableArray array];
    for (NSDictionary* corner in code.corners) {
      CGPoint p = CGPointZero;
      if (CGPointMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)corner, &p)) {
        [corners addObject:PointJSON(p)];
      }
    }
    d[@"corners"] = corners;
  }
  return d;
}

// JS class names: only the kinds this package can add to a session
static const char* InputClassName(id input) {
  return [input isKindOfClass:AVCaptureDeviceInput.class] ? "AVCaptureDeviceInput" : "AVCaptureInput";
}
static const char* OutputClassName(id output) {
  return [output isKindOfClass:AVCaptureMetadataOutput.class] ? "AVCaptureMetadataOutput"
                                                              : "AVCaptureOutput";
}

}  // namespace nacre_bridge

// ---- The session's five notifications -> five events ----
// Dispatch only those subscribed to. Notifications may arrive on any thread; move to the main
// thread before dispatching
@interface NacreCaptureSessionEvents : NSObject
@property(nonatomic, weak) AVCaptureSession* session;
@property(nonatomic, strong) NSMutableSet<NSString*>* wanted;
@end

static const void* kNacreSessionEventsKey = &kNacreSessionEventsKey;

@implementation NacreCaptureSessionEvents

+ (instancetype)eventsFor:(AVCaptureSession*)session {
  NacreCaptureSessionEvents* events = objc_getAssociatedObject(session, kNacreSessionEventsKey);
  if (events != nil) return events;
  events = [NacreCaptureSessionEvents new];
  events.session = session;
  events.wanted = [NSMutableSet set];
  NSNotificationCenter* center = NSNotificationCenter.defaultCenter;
  [center addObserver:events selector:@selector(started:)
                 name:AVCaptureSessionDidStartRunningNotification object:session];
  [center addObserver:events selector:@selector(stopped:)
                 name:AVCaptureSessionDidStopRunningNotification object:session];
  [center addObserver:events selector:@selector(interrupted:)
                 name:AVCaptureSessionWasInterruptedNotification object:session];
  [center addObserver:events selector:@selector(interruptionEnded:)
                 name:AVCaptureSessionInterruptionEndedNotification object:session];
  [center addObserver:events selector:@selector(runtimeError:)
                 name:AVCaptureSessionRuntimeErrorNotification object:session];
  objc_setAssociatedObject(session, kNacreSessionEventsKey, events, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  return events;
}

- (void)emit:(NSString*)type json:(NSString*)json {
  [self emit:type json:json eventClass:nullptr];
}

// eventClass: which JS class builds an event that carries fields
- (void)emit:(NSString*)type json:(NSString*)json eventClass:(const char*)eventClass {
  dispatch_async(dispatch_get_main_queue(), ^{
    AVCaptureSession* session = self.session;
    if (session == nil || ![self.wanted containsObject:type]) return;
    if (json != nil) {
      nacre_bridge::NacreEmitEventWithJSON(session, "AVCaptureSession", type, json, eventClass);
    } else {
      nacre_bridge::NacreEmitEvent(session, "AVCaptureSession", type);
    }
  });
}

- (void)started:(NSNotification*)note { [self emit:@"start" json:nil]; }
- (void)stopped:(NSNotification*)note { [self emit:@"stop" json:nil]; }
- (void)interruptionEnded:(NSNotification*)note { [self emit:@"interruptend" json:nil]; }

- (void)interrupted:(NSNotification*)note {
  NSNumber* reason = note.userInfo[AVCaptureSessionInterruptionReasonKey];
  NSString* name = [reason isKindOfClass:NSNumber.class]
                       ? nacre_bridge::NameForCaptureInterruptionReason(
                             (AVCaptureSessionInterruptionReason)reason.integerValue)
                       : nil;
  NSDictionary* payload = @{@"reason": name ?: (id)NSNull.null};
  [self emit:@"interrupt"
          json:@(nacre_bridge::EncodeJSON(payload).c_str())
    eventClass:"AVCaptureSessionInterruptEvent"];
}

- (void)runtimeError:(NSNotification*)note {
  NSError* error = note.userInfo[AVCaptureSessionErrorKey];
  // The system's NSError is passed as is; the JS side builds it into an NSError attached to error
  const BOOL isError = [error isKindOfClass:NSError.class];
  NSDictionary* payload = @{
    @"message": isError ? (error.localizedDescription ?: @"") : @"",
    @"domain": isError ? (error.domain ?: @"") : @"",
    @"code": @(isError ? error.code : 0),
  };
  [self emit:@"runtimeerror"
          json:@(nacre_bridge::EncodeJSON(payload).c_str())
    eventClass:"AVCaptureSessionRuntimeErrorEvent"];
}

@end

// ---- The metadata output's delegate -> detect ----
// Delegate callbacks are queued on the main queue. One batch per frame, handed to JS (see the
// top of the file)
@interface NacreMetadataDelegate : NSObject <AVCaptureMetadataOutputObjectsDelegate>
@end

static const void* kNacreMetadataDelegateKey = &kNacreMetadataDelegateKey;

@implementation NacreMetadataDelegate
- (void)captureOutput:(AVCaptureOutput*)output
    didOutputMetadataObjects:(NSArray<__kindof AVMetadataObject*>*)metadataObjects
              fromConnection:(AVCaptureConnection*)connection {
  NSMutableArray<AVMetadataObject*>* known = [NSMutableArray array];
  for (AVMetadataObject* object in metadataObjects) {
    if (nacre_bridge::NameOfConstant(nacre_bridge::MetadataTypeTable(), object.type) != nil) {
      [known addObject:object];
    }
  }
  if (known.count == 0) return;
  NacreMetadataBatch* batch = [NacreMetadataBatch new];
  batch.objects = known;
  nacre_bridge::NacreEmitEventWithObject(output, "AVCaptureMetadataOutput", @"@detect", batch,
                                         "NSObject");
}
@end

namespace nacre_bridge {

// Start and stop: the system's startRunning / stopRunning are synchronous and take hundreds of
// milliseconds, so they can't be called on the main thread.
// One serial queue; starts and stops happen in the order called
static dispatch_queue_t SessionQueue(void) {
  static dispatch_queue_t queue;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    queue = dispatch_queue_create("nacre.avcapture.session", DISPATCH_QUEUE_SERIAL);
  });
  return queue;
}

// ---------------------------------------------------------------- NativeClassDef helpers

template <typename T>
static T* SelfAVAs(nacre::NativeCall& call, Class cls, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(std::string(what) + ": Illegal invocation");
    return nil;
  }
  id obj = (__bridge id)raw;
  if (![obj isKindOfClass:cls]) {
    call.ThrowTypeError(std::string(what) + ": Illegal invocation");
    return nil;
  }
  return (T*)obj;
}

static NSString* ArgAsNSString(nacre::NativeCall& call, int index, bool* isString) {
  if (index >= call.ArgCount() || !call.IsStringValue(call.Arg(index))) {
    *isString = false;
    return nil;
  }
  *isString = true;
  std::u16string u16;
  if (!call.AsUtf16(index, &u16)) return nil;
  return NSStringFromUtf16(u16);
}

static id DescribeArg(nacre::NativeCall& call, int index) {
  if (index >= call.ArgCount()) return NSNull.null;
  if (call.IsStringValue(call.Arg(index))) {
    std::u16string u16;
    if (call.AsUtf16(index, &u16)) return NSStringFromUtf16(u16);
  }
  return @(call.DescribeValue(call.Arg(index)).c_str());
}

static bool ReadEnumStringForAVSetter(nacre::NativeCall& call, const char* what,
                                      NSString* choices, NSString** outStr) {
  bool isStr = false;
  NSString* s = ArgAsNSString(call, 0, &isStr);
  if (!isStr || s == nil) {
    call.Warn(EnumError(@(what), DescribeArg(call, 0), choices));
    return false;
  }
  *outStr = s;
  return true;
}

static bool ReadPointArg(nacre::NativeCall& call, int index, const char* what, CGPoint* out) {
  if (index >= call.ArgCount() || !call.IsObjectValue(call.Arg(index))) {
    call.ThrowTypeError(std::string(what) + " needs a point { x, y }");
    return false;
  }
  nacre::JsValue obj = call.Arg(index);
  double x = 0;
  double y = 0;
  if (!call.ReadDoubleField(obj, "x", what, &x)) return false;
  if (!call.ReadDoubleField(obj, "y", what, &y)) return false;
  *out = CGPointMake(x, y);
  return true;
}

static bool ReadRectArg(nacre::NativeCall& call, int index, const char* what, CGRect* out) {
  if (index >= call.ArgCount() || !call.IsObjectValue(call.Arg(index))) {
    call.ThrowTypeError(std::string(what) + " needs a rect { x, y, width, height }");
    return false;
  }
  nacre::JsValue obj = call.Arg(index);
  double x = 0;
  double y = 0;
  double w = 0;
  double h = 0;
  if (!call.ReadDoubleField(obj, "x", what, &x)) return false;
  if (!call.ReadDoubleField(obj, "y", what, &y)) return false;
  if (!call.ReadDoubleField(obj, "width", what, &w)) return false;
  if (!call.ReadDoubleField(obj, "height", what, &h)) return false;
  *out = CGRectMake(x, y, w, h);
  return true;
}

static void ThrowRefusal(nacre::NativeCall& call, NSString* what, NSException* e) {
  NSString* message = [NSString stringWithFormat:@"%@: the system refused (%@)", what,
                                                 e.reason ?: e.name];
  if ([e.name isEqualToString:NSRangeException]) {
    call.ThrowError("RangeError", message.UTF8String ?: "");
  } else if ([e.name isEqualToString:NSGenericException]) {
    call.ThrowError("InvalidStateError", message.UTF8String ?: "");
  } else {
    call.ThrowTypeError(message.UTF8String ?: "");
  }
}

static bool RequireVideoArg(nacre::NativeCall& call, int index, NSString* what) {
  bool isStr = false;
  NSString* s = ArgAsNSString(call, index, &isStr);
  if (isStr && [s isEqualToString:@"video"]) return true;
  call.ThrowTypeError(EnumError(what, DescribeArg(call, index), @"video"));
  return false;
}

// ---------------------------------------------------------------- AVCaptureDevice

static void Device_Static_authorizationStatusForMediaType(nacre::NativeCall& call, void*) {
  if (!RequireVideoArg(call, 0, @"authorizationStatusForMediaType")) return;
  AVAuthorizationStatus status = [AVCaptureDevice authorizationStatusForMediaType:AVMediaTypeVideo];
  NSString* name = NameForCaptureAuthorizationStatus(status) ?: @"notDetermined";
  call.ReturnString(name.UTF8String ?: "notDetermined");
}

static void Device_Static_requestAccessForMediaType(nacre::NativeCall& call, void*) {
  if (!RequireVideoArg(call, 0, @"requestAccessForMediaType")) return;
  double blockDouble = 0;
  if (!call.AsDouble(1, "completion", &blockDouble)) return;
  const NSInteger completion = static_cast<NSInteger>(blockDouble);
  [AVCaptureDevice requestAccessForMediaType:AVMediaTypeVideo
                           completionHandler:^(BOOL granted) {
                             NacreCallBlockLater(completion, granted ? @"[true]" : @"[false]");
                           }];
  call.ReturnUndefined();
}

static void Device_Static_defaultDeviceWithMediaType(nacre::NativeCall& call, void*) {
  if (!RequireVideoArg(call, 0, @"defaultDeviceWithMediaType")) return;
  AVCaptureDevice* dev = [AVCaptureDevice defaultDeviceWithMediaType:AVMediaTypeVideo];
  call.ReturnNative({NacreKeep(dev), "AVCaptureDevice"});
}

static void Device_Static_defaultDeviceWithDeviceType(nacre::NativeCall& call, void*) {
  bool isStr = false;
  NSString* typeName = ArgAsNSString(call, 0, &isStr);
  NSString* type = typeName != nil ? ConstantNamed(DeviceTypeTable(), typeName) : nil;
  if (type == nil) {
    call.ThrowTypeError(
        EnumError(@"defaultDeviceWithDeviceType", DescribeArg(call, 0), ChoicesOf(DeviceTypeTable())));
    return;
  }
  AVMediaType media = nil;
  AVCaptureDevicePosition position = AVCaptureDevicePositionUnspecified;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("defaultDeviceWithDeviceType options must be an object");
      return;
    }
    nacre::JsValue opts = call.Arg(1);
    if (call.HasField(1, "mediaType")) {
      nacre::JsValue mt = call.Field(opts, "mediaType");
      bool mtStr = false;
      NSString* mtVal = nil;
      if (call.IsStringValue(mt)) {
        std::u16string u16;
        if (!call.AsUtf16Value(mt, &u16)) return;
        mtVal = NSStringFromUtf16(u16);
        mtStr = true;
      }
      if (!mtStr || ![mtVal isEqualToString:@"video"]) {
        // Note: null means unrestricted. Check for explicit null.
        std::string desc = call.DescribeValue(mt);
        if (desc != "null") {
          call.ThrowTypeError(EnumError(@"defaultDeviceWithDeviceType mediaType",
                                        mtStr ? (id)mtVal : @(desc.c_str()), @"video"));
          return;
        }
      } else {
        media = AVMediaTypeVideo;
      }
    }
    if (call.HasField(1, "position")) {
      nacre::JsValue pos = call.Field(opts, "position");
      id posVal = NSNull.null;
      if (call.IsStringValue(pos)) {
        std::u16string u16;
        if (!call.AsUtf16Value(pos, &u16)) return;
        posVal = NSStringFromUtf16(u16);
      } else {
        posVal = @(call.DescribeValue(pos).c_str());
      }
      if (!CaptureDevicePositionFromName(posVal, &position)) {
        call.ThrowTypeError(EnumError(@"defaultDeviceWithDeviceType position", posVal,
                                      NamesForCaptureDevicePosition()));
        return;
      }
    }
  }
  AVCaptureDevice* dev =
      [AVCaptureDevice defaultDeviceWithDeviceType:type mediaType:media position:position];
  call.ReturnNative({NacreKeep(dev), "AVCaptureDevice"});
}

static void Device_uniqueID_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "uniqueID");
  if (!dev) return;
  call.ReturnUtf16(Utf16FromNSString(dev.uniqueID ?: @""));
}

static void Device_localizedName_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "localizedName");
  if (!dev) return;
  call.ReturnUtf16(Utf16FromNSString(dev.localizedName ?: @""));
}

static void Device_position_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "position");
  if (!dev) return;
  NSString* name = NameForCaptureDevicePosition(dev.position) ?: @"unspecified";
  call.ReturnString(name.UTF8String ?: "unspecified");
}

static void Device_lockForConfigurationRaw(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "lockForConfiguration");
  if (!dev) return;
  NSError* failure = nil;
  if ([dev lockForConfiguration:&failure]) {
    call.ReturnNull();
    return;
  }
  call.ReturnJson(EncodeJSON(@{
    @"message": failure.localizedDescription ?: @"lockForConfiguration failed",
    @"domain": failure.domain ?: @"",
    @"code": @(failure.code),
  }));
}

static void Device_unlockForConfiguration(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "unlockForConfiguration");
  if (!dev) return;
  [dev unlockForConfiguration];
  call.ReturnUndefined();
}

static void Device_hasTorch_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "hasTorch");
  if (!dev) return;
  call.ReturnBool(dev.hasTorch ? true : false);
}

static void Device_isTorchAvailable_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "isTorchAvailable");
  if (!dev) return;
  call.ReturnBool(dev.isTorchAvailable ? true : false);
}

static void Device_torchMode_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "torchMode");
  if (!dev) return;
  NSString* name = NameForCaptureTorchMode(dev.torchMode) ?: @"off";
  call.ReturnString(name.UTF8String ?: "off");
}

static void Device_torchMode_Set(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "torchMode");
  if (!dev) return;
  NSString* s = nil;
  if (!ReadEnumStringForAVSetter(call, "torchMode", NamesForCaptureTorchMode(), &s)) return;
  AVCaptureTorchMode mode;
  if (!CaptureTorchModeFromName(s, &mode)) {
    call.Warn(EnumError(@"torchMode", s, NamesForCaptureTorchMode()));
    return;
  }
  @try {
    dev.torchMode = mode;
  } @catch (NSException* e) {
    ThrowRefusal(call, @"torchMode", e);
  }
}

static void Device_videoZoomFactor_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "videoZoomFactor");
  if (!dev) return;
  call.ReturnNumber((double)dev.videoZoomFactor);
}

static void Device_videoZoomFactor_Set(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "videoZoomFactor");
  if (!dev) return;
  double factor = 0;
  if (!call.AsDouble(0, "videoZoomFactor", &factor)) return;
  @try {
    dev.videoZoomFactor = factor;
  } @catch (NSException* e) {
    ThrowRefusal(call, @"videoZoomFactor", e);
  }
}

static void Device_minAvailableVideoZoomFactor_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "minAvailableVideoZoomFactor");
  if (!dev) return;
  call.ReturnNumber((double)dev.minAvailableVideoZoomFactor);
}

static void Device_maxAvailableVideoZoomFactor_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "maxAvailableVideoZoomFactor");
  if (!dev) return;
  call.ReturnNumber((double)dev.maxAvailableVideoZoomFactor);
}

static void Device_rampToVideoZoomFactor(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "rampToVideoZoomFactor");
  if (!dev) return;
  if (!call.HasField(1, "withRate")) {
    call.ThrowTypeError("rampToVideoZoomFactor needs options.withRate");
    return;
  }
  double factor = 0;
  double rate = 0;
  if (!call.AsDouble(0, "rampToVideoZoomFactor", &factor)) return;
  if (!call.ReadDoubleField(call.Arg(1), "withRate", "withRate", &rate)) return;
  @try {
    [dev rampToVideoZoomFactor:factor withRate:(float)rate];
  } @catch (NSException* e) {
    ThrowRefusal(call, @"rampToVideoZoomFactor", e);
  }
  call.ReturnUndefined();
}

static void Device_cancelVideoZoomRamp(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "cancelVideoZoomRamp");
  if (!dev) return;
  @try {
    [dev cancelVideoZoomRamp];
  } @catch (NSException* e) {
    ThrowRefusal(call, @"cancelVideoZoomRamp", e);
  }
  call.ReturnUndefined();
}

static void Device_focusMode_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "focusMode");
  if (!dev) return;
  NSString* name = NameForCaptureFocusMode(dev.focusMode) ?: @"locked";
  call.ReturnString(name.UTF8String ?: "locked");
}

static void Device_focusMode_Set(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev = SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "focusMode");
  if (!dev) return;
  NSString* s = nil;
  if (!ReadEnumStringForAVSetter(call, "focusMode", NamesForCaptureFocusMode(), &s)) return;
  AVCaptureFocusMode mode;
  if (!CaptureFocusModeFromName(s, &mode)) {
    call.Warn(EnumError(@"focusMode", s, NamesForCaptureFocusMode()));
    return;
  }
  @try {
    dev.focusMode = mode;
  } @catch (NSException* e) {
    ThrowRefusal(call, @"focusMode", e);
  }
}

static void Device_isFocusModeSupported(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "isFocusModeSupported");
  if (!dev) return;
  bool isStr = false;
  NSString* s = ArgAsNSString(call, 0, &isStr);
  AVCaptureFocusMode mode;
  if (!isStr || !CaptureFocusModeFromName(s, &mode)) {
    call.ThrowTypeError(
        EnumError(@"isFocusModeSupported", DescribeArg(call, 0), NamesForCaptureFocusMode()));
    return;
  }
  call.ReturnBool([dev isFocusModeSupported:mode] ? true : false);
}

static void Device_isFocusPointOfInterestSupported_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "isFocusPointOfInterestSupported");
  if (!dev) return;
  call.ReturnBool(dev.isFocusPointOfInterestSupported ? true : false);
}

static void Device_focusPointOfInterest_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "focusPointOfInterest");
  if (!dev) return;
  CGPoint p = dev.focusPointOfInterest;
  double fields[2] = {(double)p.x, (double)p.y};
  call.ReturnStruct("CGPoint", fields, 2);
}

static void Device_focusPointOfInterest_Set(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "focusPointOfInterest");
  if (!dev) return;
  CGPoint p;
  if (!ReadPointArg(call, 0, "focusPointOfInterest", &p)) return;
  @try {
    dev.focusPointOfInterest = p;
  } @catch (NSException* e) {
    ThrowRefusal(call, @"focusPointOfInterest", e);
  }
}

static void Device_autoFocusRangeRestriction_Get(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "autoFocusRangeRestriction");
  if (!dev) return;
  NSString* name = NameForCaptureRangeRestriction(dev.autoFocusRangeRestriction) ?: @"none";
  call.ReturnString(name.UTF8String ?: "none");
}

static void Device_autoFocusRangeRestriction_Set(nacre::NativeCall& call, void*) {
  AVCaptureDevice* dev =
      SelfAVAs<AVCaptureDevice>(call, AVCaptureDevice.class, "autoFocusRangeRestriction");
  if (!dev) return;
  NSString* s = nil;
  if (!ReadEnumStringForAVSetter(call, "autoFocusRangeRestriction",
                                 NamesForCaptureRangeRestriction(), &s)) {
    return;
  }
  AVCaptureAutoFocusRangeRestriction restriction;
  if (!CaptureRangeRestrictionFromName(s, &restriction)) {
    call.Warn(EnumError(@"autoFocusRangeRestriction", s, NamesForCaptureRangeRestriction()));
    return;
  }
  @try {
    dev.autoFocusRangeRestriction = restriction;
  } @catch (NSException* e) {
    ThrowRefusal(call, @"autoFocusRangeRestriction", e);
  }
}

// ---------------------------------------------------------------- AVCaptureDeviceInput

static void DeviceInput_Ctor(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNative(0, "AVCaptureDevice", false, "AVCaptureDeviceInput", &ptr)) return;
  AVCaptureDevice* dev = (__bridge AVCaptureDevice*)ptr;
  NSError* failure = nil;
  AVCaptureDeviceInput* input = [AVCaptureDeviceInput deviceInputWithDevice:dev error:&failure];
  if (input == nil) {
    NSString* detail = failure.localizedDescription ?: @"cannot open this camera";
    call.ThrowError("NSError", (std::string("cannot open this camera: ") + detail.UTF8String));
    return;
  }
  call.BindSelf({NacreKeep(input), "AVCaptureDeviceInput"});
  call.Own("device", call.Arg(0));
}

static void DeviceInput_device_Get(nacre::NativeCall& call, void*) {
  AVCaptureDeviceInput* input =
      SelfAVAs<AVCaptureDeviceInput>(call, AVCaptureDeviceInput.class, "device");
  if (!input) return;
  call.ReturnOwnedNative("device", {NacreKeep(input.device), "AVCaptureDevice"});
}

// ---------------------------------------------------------------- AVCaptureMetadataOutput

static void MetadataOutput_Ctor(nacre::NativeCall& call, void*) {
  call.BindSelf({NacreKeep([AVCaptureMetadataOutput new]), "AVCaptureMetadataOutput"});
}

static void MetadataOutput_availableMetadataObjectTypes_Get(nacre::NativeCall& call, void*) {
  AVCaptureMetadataOutput* output = SelfAVAs<AVCaptureMetadataOutput>(
      call, AVCaptureMetadataOutput.class, "availableMetadataObjectTypes");
  if (!output) return;
  NSArray<NSString*>* names =
      NamesOfConstants(MetadataTypeTable(), output.availableMetadataObjectTypes);
  std::vector<std::string> vec;
  vec.reserve(names.count);
  for (NSString* n in names) vec.push_back(n.UTF8String ?: "");
  call.ReturnStringArray(vec);
}

static void MetadataOutput_metadataObjectTypes_Get(nacre::NativeCall& call, void*) {
  AVCaptureMetadataOutput* output = SelfAVAs<AVCaptureMetadataOutput>(
      call, AVCaptureMetadataOutput.class, "metadataObjectTypes");
  if (!output) return;
  NSArray<NSString*>* names =
      NamesOfConstants(MetadataTypeTable(), output.metadataObjectTypes ?: @[]);
  std::vector<std::string> vec;
  vec.reserve(names.count);
  for (NSString* n in names) vec.push_back(n.UTF8String ?: "");
  call.ReturnStringArray(vec);
}

static void MetadataOutput_metadataObjectTypes_Set(nacre::NativeCall& call, void*) {
  AVCaptureMetadataOutput* output = SelfAVAs<AVCaptureMetadataOutput>(
      call, AVCaptureMetadataOutput.class, "metadataObjectTypes");
  if (!output) return;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "metadataObjectTypes must be an array of type names", false, nullptr,
                      &items)) {
    return;
  }
  NSMutableArray<NSString*>* types = [NSMutableArray arrayWithCapacity:items.size()];
  NSMutableArray<NSString*>* rawNames = [NSMutableArray arrayWithCapacity:items.size()];
  for (nacre::JsValue item : items) {
    id badVal = NSNull.null;
    if (call.IsStringValue(item)) {
      std::u16string u16;
      if (!call.AsUtf16Value(item, &u16)) return;
      NSString* name = NSStringFromUtf16(u16);
      NSString* t = ConstantNamed(MetadataTypeTable(), name);
      if (t != nil) {
        [types addObject:t];
        [rawNames addObject:name];
        continue;
      }
      badVal = name;
    } else {
      badVal = @(call.DescribeValue(item).c_str());
    }
    call.Warn(EnumError(@"metadataObjectTypes", badVal, ChoicesOf(MetadataTypeTable())));
    return;
  }
  NSArray<NSString*>* available = output.availableMetadataObjectTypes;
  for (NSUInteger i = 0; i < types.count; i++) {
    if (![available containsObject:types[i]]) {
      call.ThrowTypeError([NSString
          stringWithFormat:@"metadataObjectTypes \"%@\" is not available now; read "
                           @"availableMetadataObjectTypes first (it is empty until the output "
                           @"is added to a session that has a camera input)",
                           rawNames[i]]
                              .UTF8String);
      return;
    }
  }
  @try {
    output.metadataObjectTypes = types;
  } @catch (NSException* e) {
    ThrowRefusal(call, @"metadataObjectTypes", e);
  }
}

static void MetadataOutput_rectOfInterest_Get(nacre::NativeCall& call, void*) {
  AVCaptureMetadataOutput* output =
      SelfAVAs<AVCaptureMetadataOutput>(call, AVCaptureMetadataOutput.class, "rectOfInterest");
  if (!output) return;
  CGRect r = output.rectOfInterest;
  double fields[4] = {(double)r.origin.x, (double)r.origin.y, (double)r.size.width,
                      (double)r.size.height};
  call.ReturnStruct("CGRect", fields, 4);
}

static void MetadataOutput_rectOfInterest_Set(nacre::NativeCall& call, void*) {
  AVCaptureMetadataOutput* output =
      SelfAVAs<AVCaptureMetadataOutput>(call, AVCaptureMetadataOutput.class, "rectOfInterest");
  if (!output) return;
  CGRect r;
  if (!ReadRectArg(call, 0, "rectOfInterest", &r)) return;
  @try {
    output.rectOfInterest = r;
  } @catch (NSException* e) {
    ThrowRefusal(call, @"rectOfInterest", e);
  }
}

static void MetadataOutput_Static_describeBatch(nacre::NativeCall& call, void*) {
  void* ptr = call.ArgCount() > 0 ? call.RawNativePtr(call.Arg(0)) : nullptr;
  id obj = ptr ? (__bridge id)ptr : nil;
  if (![obj isKindOfClass:NacreMetadataBatch.class]) {
    call.ThrowTypeError("describeBatch needs a metadata batch");
    return;
  }
  NSMutableArray* list = [NSMutableArray array];
  for (AVMetadataObject* o in ((NacreMetadataBatch*)obj).objects) {
    [list addObject:DescribeMetadata(o) ?: (id)NSNull.null];
  }
  call.ReturnJson(EncodeJSON(list));
}

// ---------------------------------------------------------------- AVCaptureSession

static void Session_Ctor(nacre::NativeCall& call, void*) {
  call.BindSelf({NacreKeep([AVCaptureSession new]), "AVCaptureSession"});
}

static void SyncSessionIO(nacre::NativeCall& call, AVCaptureSession* session, BOOL isOutputs,
                          bool returnArray) {
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> owned;
  if (isOutputs) {
    for (AVCaptureOutput* output in session.outputs) {
      nacre::NativeObjectRef ref{NacreKeep(output), OutputClassName(output)};
      refs.push_back(ref);
      owned.push_back(call.WrapObject(ref));
    }
    call.OwnAll("outputs", owned);
  } else {
    for (AVCaptureInput* input in session.inputs) {
      nacre::NativeObjectRef ref{NacreKeep(input), InputClassName(input)};
      refs.push_back(ref);
      owned.push_back(call.WrapObject(ref));
    }
    call.OwnAll("inputs", owned);
  }
  if (returnArray) call.ReturnNativeArray(refs);
}

static void Session_inputs_Get(nacre::NativeCall& call, void*) {
  AVCaptureSession* session = SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "inputs");
  if (!session) return;
  SyncSessionIO(call, session, NO, true);
}

static void Session_outputs_Get(nacre::NativeCall& call, void*) {
  AVCaptureSession* session = SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "outputs");
  if (!session) return;
  SyncSessionIO(call, session, YES, true);
}

static void Session_sessionPreset_Get(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "sessionPreset");
  if (!session) return;
  NSString* name = NameOfConstant(PresetTable(), session.sessionPreset) ?: session.sessionPreset;
  call.ReturnString(name.UTF8String ?: "");
}

static void Session_sessionPreset_Set(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "sessionPreset");
  if (!session) return;
  NSString* s = nil;
  if (!ReadEnumStringForAVSetter(call, "sessionPreset", ChoicesOf(PresetTable()), &s)) return;
  NSString* preset = ConstantNamed(PresetTable(), s);
  if (preset == nil) {
    call.Warn(EnumError(@"sessionPreset", s, ChoicesOf(PresetTable())));
    return;
  }
  if (![session canSetSessionPreset:preset]) {
    call.ThrowTypeError([NSString
        stringWithFormat:@"sessionPreset \"%@\" is not supported by this session's current inputs "
                         @"and outputs",
                         s]
                            .UTF8String);
    return;
  }
  @try {
    session.sessionPreset = preset;
  } @catch (NSException* e) {
    ThrowRefusal(call, @"sessionPreset", e);
  }
}

static void Session_isRunning_Get(nacre::NativeCall& call, void*) {
  AVCaptureSession* session = SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "isRunning");
  if (!session) return;
  call.ReturnBool(session.isRunning ? true : false);
}

static void Session_isInterrupted_Get(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "isInterrupted");
  if (!session) return;
  call.ReturnBool(session.isInterrupted ? true : false);
}

static void Session_canSetSessionPreset(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "canSetSessionPreset");
  if (!session) return;
  bool isStr = false;
  NSString* s = ArgAsNSString(call, 0, &isStr);
  NSString* preset = isStr && s != nil ? ConstantNamed(PresetTable(), s) : nil;
  if (preset == nil) {
    call.ThrowTypeError(
        EnumError(@"canSetSessionPreset", DescribeArg(call, 0), ChoicesOf(PresetTable())));
    return;
  }
  call.ReturnBool([session canSetSessionPreset:preset] ? true : false);
}

static void Session_canAddInput(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "canAddInput");
  if (!session) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "AVCaptureInput", false, "canAddInput", &ptr)) return;
  call.ReturnBool([session canAddInput:(__bridge AVCaptureInput*)ptr] ? true : false);
}

static void Session_addInput(nacre::NativeCall& call, void*) {
  AVCaptureSession* session = SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "addInput");
  if (!session) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "AVCaptureInput", false, "addInput", &ptr)) return;
  AVCaptureInput* input = (__bridge AVCaptureInput*)ptr;
  if (![session canAddInput:input]) {
    call.ThrowTypeError("addInput: this input cannot be added to the session (check canAddInput() first)");
    return;
  }
  @try {
    [session addInput:input];
  } @catch (NSException* e) {
    ThrowRefusal(call, @"addInput", e);
    return;
  }
  SyncSessionIO(call, session, NO, false);
  call.ReturnUndefined();
}

static void Session_removeInput(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "removeInput");
  if (!session) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "AVCaptureInput", false, "removeInput", &ptr)) return;
  [session removeInput:(__bridge AVCaptureInput*)ptr];
  SyncSessionIO(call, session, NO, false);
  call.ReturnUndefined();
}

static void Session_canAddOutput(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "canAddOutput");
  if (!session) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "AVCaptureOutput", false, "canAddOutput", &ptr)) return;
  call.ReturnBool([session canAddOutput:(__bridge AVCaptureOutput*)ptr] ? true : false);
}

static void Session_addOutput(nacre::NativeCall& call, void*) {
  AVCaptureSession* session = SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "addOutput");
  if (!session) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "AVCaptureOutput", false, "addOutput", &ptr)) return;
  AVCaptureOutput* output = (__bridge AVCaptureOutput*)ptr;
  if (![session canAddOutput:output]) {
    call.ThrowTypeError(
        "addOutput: this output cannot be added to the session (check canAddOutput() first)");
    return;
  }
  @try {
    [session addOutput:output];
  } @catch (NSException* e) {
    ThrowRefusal(call, @"addOutput", e);
    return;
  }
  SyncSessionIO(call, session, YES, false);
  call.ReturnUndefined();
}

static void Session_removeOutput(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "removeOutput");
  if (!session) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "AVCaptureOutput", false, "removeOutput", &ptr)) return;
  [session removeOutput:(__bridge AVCaptureOutput*)ptr];
  SyncSessionIO(call, session, YES, false);
  call.ReturnUndefined();
}

static void Session_beginConfiguration(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "beginConfiguration");
  if (!session) return;
  [session beginConfiguration];
  call.ReturnUndefined();
}

static void Session_commitConfiguration(nacre::NativeCall& call, void*) {
  AVCaptureSession* session =
      SelfAVAs<AVCaptureSession>(call, AVCaptureSession.class, "commitConfiguration");
  if (!session) return;
  @try {
    [session commitConfiguration];
  } @catch (NSException* e) {
    ThrowRefusal(call, @"commitConfiguration", e);
  }
  call.ReturnUndefined();
}

static bool AVCaptureCallAsync(id object, const std::string& name, const std::string& argsJSON,
                               const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if ([object isKindOfClass:AVCaptureSession.class]) {
    AVCaptureSession* session = (AVCaptureSession*)object;
    if (name == "startRunning") {
      dispatch_async(SessionQueue(), ^{
        [session startRunning];
        done([NacreAsyncResult new]);
      });
      return true;
    }
    if (name == "stopRunning") {
      dispatch_async(SessionQueue(), ^{
        [session stopRunning];
        done([NacreAsyncResult new]);
      });
      return true;
    }
    return false;
  }
  return false;
}

// ---------------------------------------------------------------- AVCaptureVideoPreviewLayer

static void PreviewLayer_Ctor(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNative(0, "AVCaptureSession", false, "AVCaptureVideoPreviewLayer", &ptr)) return;
  AVCaptureSession* session = (__bridge AVCaptureSession*)ptr;
  AVCaptureVideoPreviewLayer* layer = [[AVCaptureVideoPreviewLayer alloc] initWithSession:session];
  call.BindSelf({NacreKeep(layer), "AVCaptureVideoPreviewLayer"});
  call.Own("session", call.Arg(0));
}

static void PreviewLayer_session_Get(nacre::NativeCall& call, void*) {
  AVCaptureVideoPreviewLayer* layer =
      SelfAVAs<AVCaptureVideoPreviewLayer>(call, AVCaptureVideoPreviewLayer.class, "session");
  if (!layer) return;
  call.ReturnOwnedNative("session", {NacreKeep(layer.session), "AVCaptureSession"});
}

static void PreviewLayer_session_Set(nacre::NativeCall& call, void*) {
  AVCaptureVideoPreviewLayer* layer =
      SelfAVAs<AVCaptureVideoPreviewLayer>(call, AVCaptureVideoPreviewLayer.class, "session");
  if (!layer) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "AVCaptureSession", true, "session", &ptr)) return;
  layer.session = (__bridge AVCaptureSession*)ptr;
  call.Own("session", ptr ? call.Arg(0) : nacre::JsValue{nullptr});
}

static void PreviewLayer_videoGravity_Get(nacre::NativeCall& call, void*) {
  AVCaptureVideoPreviewLayer* layer =
      SelfAVAs<AVCaptureVideoPreviewLayer>(call, AVCaptureVideoPreviewLayer.class, "videoGravity");
  if (!layer) return;
  NSString* name = NameOfConstant(GravityTable(), layer.videoGravity) ?: @"resizeAspect";
  call.ReturnString(name.UTF8String ?: "resizeAspect");
}

static void PreviewLayer_videoGravity_Set(nacre::NativeCall& call, void*) {
  AVCaptureVideoPreviewLayer* layer =
      SelfAVAs<AVCaptureVideoPreviewLayer>(call, AVCaptureVideoPreviewLayer.class, "videoGravity");
  if (!layer) return;
  NSString* s = nil;
  if (!ReadEnumStringForAVSetter(call, "videoGravity", ChoicesOf(GravityTable()), &s)) return;
  NSString* gravity = ConstantNamed(GravityTable(), s);
  if (gravity == nil) {
    call.Warn(EnumError(@"videoGravity", s, ChoicesOf(GravityTable())));
    return;
  }
  layer.videoGravity = gravity;
}

static void PreviewLayer_transformMetadataObject(nacre::NativeCall& call, void*) {
  AVCaptureVideoPreviewLayer* layer = SelfAVAs<AVCaptureVideoPreviewLayer>(
      call, AVCaptureVideoPreviewLayer.class, "transformedMetadataObjectForMetadataObject");
  if (!layer) return;
  void* batchPtr = call.ArgCount() > 0 ? call.RawNativePtr(call.Arg(0)) : nullptr;
  id batchObj = batchPtr ? (__bridge id)batchPtr : nil;
  if (![batchObj isKindOfClass:NacreMetadataBatch.class]) {
    call.ThrowTypeError("transformedMetadataObjectForMetadataObject needs an object from a detect event");
    return;
  }
  double indexNum = 0;
  if (!call.AsDouble(1, "transformedMetadataObjectForMetadataObject", &indexNum)) return;
  const NSInteger i = static_cast<NSInteger>(indexNum);
  NSArray<AVMetadataObject*>* objects = ((NacreMetadataBatch*)batchObj).objects;
  if (i < 0 || i >= (NSInteger)objects.count) {
    call.ThrowTypeError("transformedMetadataObjectForMetadataObject needs an object from a detect event");
    return;
  }
  AVMetadataObject* moved = [layer transformedMetadataObjectForMetadataObject:objects[i]];
  NacreMetadataBatch* result = nil;
  if (moved != nil && DescribeMetadata(moved) != nil) {
    result = [NacreMetadataBatch new];
    result.objects = @[moved];
  }
  call.ReturnNative({NacreKeep(result), "NSObject"});
}

static void PreviewLayer_metadataOutputRectOfInterestForRect(nacre::NativeCall& call, void*) {
  AVCaptureVideoPreviewLayer* layer = SelfAVAs<AVCaptureVideoPreviewLayer>(
      call, AVCaptureVideoPreviewLayer.class, "metadataOutputRectOfInterestForRect");
  if (!layer) return;
  CGRect rect;
  if (!ReadRectArg(call, 0, "metadataOutputRectOfInterestForRect", &rect)) return;
  CGRect out = [layer metadataOutputRectOfInterestForRect:rect];
  double fields[4] = {(double)out.origin.x, (double)out.origin.y, (double)out.size.width,
                      (double)out.size.height};
  call.ReturnStruct("CGRect", fields, 4);
}

static void PreviewLayer_captureDevicePointOfInterestForPoint(nacre::NativeCall& call, void*) {
  AVCaptureVideoPreviewLayer* layer = SelfAVAs<AVCaptureVideoPreviewLayer>(
      call, AVCaptureVideoPreviewLayer.class, "captureDevicePointOfInterestForPoint");
  if (!layer) return;
  CGPoint p;
  if (!ReadPointArg(call, 0, "captureDevicePointOfInterestForPoint", &p)) return;
  CGPoint out = [layer captureDevicePointOfInterestForPoint:p];
  double fields[2] = {(double)out.x, (double)out.y};
  call.ReturnStruct("CGPoint", fields, 2);
}

static void PreviewLayer_pointForCaptureDevicePointOfInterest(nacre::NativeCall& call, void*) {
  AVCaptureVideoPreviewLayer* layer = SelfAVAs<AVCaptureVideoPreviewLayer>(
      call, AVCaptureVideoPreviewLayer.class, "pointForCaptureDevicePointOfInterest");
  if (!layer) return;
  CGPoint p;
  if (!ReadPointArg(call, 0, "pointForCaptureDevicePointOfInterest", &p)) return;
  CGPoint out = [layer pointForCaptureDevicePointOfInterest:p];
  double fields[2] = {(double)out.x, (double)out.y};
  call.ReturnStruct("CGPoint", fields, 2);
}

// ---------------------------------------------------------------- Events

static NacreSubscribed AVCaptureSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  if ([object isKindOfClass:AVCaptureSession.class]) {
    static NSSet<NSString*>* names =
        [NSSet setWithObjects:@"start", @"stop", @"interrupt", @"interruptend", @"runtimeerror", nil];
    if (![names containsObject:type]) return NacreSubscribed::UnknownEvent;
    NacreCaptureSessionEvents* events = [NacreCaptureSessionEvents eventsFor:(AVCaptureSession*)object];
    if (on) {
      [events.wanted addObject:type];
    } else {
      [events.wanted removeObject:type];
    }
    return true;
  }
  if ([object isKindOfClass:AVCaptureMetadataOutput.class]) {
    if (![type isEqualToString:@"detect"]) return NacreSubscribed::UnknownEvent;
    AVCaptureMetadataOutput* output = (AVCaptureMetadataOutput*)object;
    if (on) {
      NacreMetadataDelegate* delegate = [NacreMetadataDelegate new];
      // The delegate is held by an associated object: an output doesn't necessarily hold its delegate
      // strongly
      objc_setAssociatedObject(output, kNacreMetadataDelegateKey, delegate,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      [output setMetadataObjectsDelegate:delegate queue:dispatch_get_main_queue()];
    } else {
      [output setMetadataObjectsDelegate:nil queue:nil];
      objc_setAssociatedObject(output, kNacreMetadataDelegateKey, nil, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    return true;
  }
  if ([object isKindOfClass:AVCaptureDevice.class] || [object isKindOfClass:AVCaptureInput.class] ||
      [object isKindOfClass:AVCaptureOutput.class]) {
    return NacreSubscribed::UnknownEvent;
  }
  return false;
}

static void RegisterAVCaptureClasses() {
  {
    nacre::NativeClassDef def;
    def.name = "AVCaptureDevice";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint =
        "uses defaultDeviceWithMediaType or defaultDeviceWithDeviceType, not new";
    def.static_methods = {
        {"authorizationStatusForMediaType", Device_Static_authorizationStatusForMediaType, nullptr},
        {"__requestAccessForMediaType", Device_Static_requestAccessForMediaType, nullptr},
        {"defaultDeviceWithMediaType", Device_Static_defaultDeviceWithMediaType, nullptr},
        {"defaultDeviceWithDeviceType", Device_Static_defaultDeviceWithDeviceType, nullptr},
    };
    def.properties = {
        {"uniqueID", Device_uniqueID_Get, nullptr, nullptr},
        {"localizedName", Device_localizedName_Get, nullptr, nullptr},
        {"position", Device_position_Get, nullptr, nullptr},
        {"hasTorch", Device_hasTorch_Get, nullptr, nullptr},
        {"isTorchAvailable", Device_isTorchAvailable_Get, nullptr, nullptr},
        {"torchMode", Device_torchMode_Get, Device_torchMode_Set, nullptr},
        {"videoZoomFactor", Device_videoZoomFactor_Get, Device_videoZoomFactor_Set, nullptr},
        {"minAvailableVideoZoomFactor", Device_minAvailableVideoZoomFactor_Get, nullptr, nullptr},
        {"maxAvailableVideoZoomFactor", Device_maxAvailableVideoZoomFactor_Get, nullptr, nullptr},
        {"focusMode", Device_focusMode_Get, Device_focusMode_Set, nullptr},
        {"isFocusPointOfInterestSupported", Device_isFocusPointOfInterestSupported_Get, nullptr,
         nullptr},
        {"focusPointOfInterest", Device_focusPointOfInterest_Get,
         Device_focusPointOfInterest_Set, nullptr},
        {"autoFocusRangeRestriction", Device_autoFocusRangeRestriction_Get,
         Device_autoFocusRangeRestriction_Set, nullptr},
    };
    def.methods = {
        {"__lockForConfigurationRaw", Device_lockForConfigurationRaw, nullptr},
        {"unlockForConfiguration", Device_unlockForConfiguration, nullptr},
        {"isFocusModeSupported", Device_isFocusModeSupported, nullptr},
        {"rampToVideoZoomFactor", Device_rampToVideoZoomFactor, nullptr},
        {"cancelVideoZoomRamp", Device_cancelVideoZoomRamp, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "AVCaptureInput";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "is an abstract base class; use AVCaptureDeviceInput";
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "AVCaptureDeviceInput";
    def.super_name = "AVCaptureInput";
    def.constructable = true;
    def.ctor = DeviceInput_Ctor;
    def.properties = {
        {"device", DeviceInput_device_Get, nullptr, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "AVCaptureOutput";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "is an abstract base class; use AVCaptureMetadataOutput";
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "AVCaptureMetadataOutput";
    def.super_name = "AVCaptureOutput";
    def.constructable = true;
    def.ctor = MetadataOutput_Ctor;
    def.static_methods = {
        {"__describeBatch", MetadataOutput_Static_describeBatch, nullptr},
    };
    def.properties = {
        {"availableMetadataObjectTypes", MetadataOutput_availableMetadataObjectTypes_Get, nullptr,
         nullptr},
        {"metadataObjectTypes", MetadataOutput_metadataObjectTypes_Get,
         MetadataOutput_metadataObjectTypes_Set, nullptr},
        {"rectOfInterest", MetadataOutput_rectOfInterest_Get, MetadataOutput_rectOfInterest_Set,
         nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "AVCaptureSession";
    def.super_name = "NSObject";
    def.constructable = true;
    def.ctor = Session_Ctor;
    def.properties = {
        {"inputs", Session_inputs_Get, nullptr, nullptr},
        {"outputs", Session_outputs_Get, nullptr, nullptr},
        {"sessionPreset", Session_sessionPreset_Get, Session_sessionPreset_Set, nullptr},
        {"isRunning", Session_isRunning_Get, nullptr, nullptr},
        {"isInterrupted", Session_isInterrupted_Get, nullptr, nullptr},
    };
    def.methods = {
        {"canSetSessionPreset", Session_canSetSessionPreset, nullptr},
        {"canAddInput", Session_canAddInput, nullptr},
        {"addInput", Session_addInput, nullptr},
        {"removeInput", Session_removeInput, nullptr},
        {"canAddOutput", Session_canAddOutput, nullptr},
        {"addOutput", Session_addOutput, nullptr},
        {"removeOutput", Session_removeOutput, nullptr},
        {"beginConfiguration", Session_beginConfiguration, nullptr},
        {"commitConfiguration", Session_commitConfiguration, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "AVCaptureVideoPreviewLayer";
    def.super_name = "CALayer";
    def.constructable = true;
    def.ctor = PreviewLayer_Ctor;
    def.properties = {
        {"session", PreviewLayer_session_Get, PreviewLayer_session_Set, nullptr},
        {"videoGravity", PreviewLayer_videoGravity_Get, PreviewLayer_videoGravity_Set, nullptr},
    };
    def.methods = {
        {"__transformMetadataObject", PreviewLayer_transformMetadataObject, nullptr},
        {"metadataOutputRectOfInterestForRect", PreviewLayer_metadataOutputRectOfInterestForRect,
         nullptr},
        {"captureDevicePointOfInterestForPoint", PreviewLayer_captureDevicePointOfInterestForPoint,
         nullptr},
        {"pointForCaptureDevicePointOfInterest", PreviewLayer_pointForCaptureDevicePointOfInterest,
         nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
}

}  // namespace nacre_bridge

// ---- Registration ----
@interface NacreAVCaptureRegistration : NSObject
@end
@implementation NacreAVCaptureRegistration
+ (void)load {
  nacre_bridge::RegisterAVCaptureClasses();
  nacre_bridge::NacreDomain d;
  d.name = "av-capture";
  d.classes = {AVCaptureDevice.class, AVCaptureInput.class, AVCaptureOutput.class,
               AVCaptureSession.class, AVCaptureVideoPreviewLayer.class};
  d.callAsync = nacre_bridge::AVCaptureCallAsync;
  d.subscribe = nacre_bridge::AVCaptureSubscribe;
  nacre_bridge::NacreRegisterDomain(d);
  nacre_bridge::NacreRegisterBuiltinParts(self);
}
@end
