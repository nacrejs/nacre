// Taking photos: the system camera UI, UIImagePickerController. Only the "camera" source, and
// only photos.
//
// This is a capability package (@nacrejs/camera), not part of the core: apps that use it must put
// NSCameraUsageDescription in their own Info.plist, and not every app should be required to write
// that sentence. So this file uses only the header meant for capability packages and doesn't
// touch the core's internal header NacreBridge.h.
//
// It is a page, presented and dismissed via the core's existing presentViewController /
// dismissViewController, which this file doesn't touch. This file handles four things:
//   - Class methods: whether the camera source is available, which cameras exist, whether there
//     is a flash
//   - Construction, and four properties (sourceType / allowsEditing / cameraDevice /
//     cameraFlashMode)
//   - The delegate's two methods -> two events (pick / cancel)
//   - All event subscriptions on this page are claimed here (see CameraSetSubscription for why)
//
// Not done: picking from the photo library (another package), recording video, drawing a custom
// camera UI (cameraOverlayView / showsCameraControls / takePicture).
#import <Nacre/NacreExtension.h>

#import <UIKit/UIKit.h>
#import <objc/runtime.h>

// Associated object key: UIImagePickerController -> NacreImagePickerDelegate.
// picker.delegate is weak, so the delegate object is held through the associated object
static const void* kNacreImagePickerDelegateKey = &kNacreImagePickerDelegateKey;

// A photo was taken (the user tapped "Use Photo" in the camera UI). Named after the delegate
// method imagePickerController:didFinishPickingMediaWithInfo:, the same way as navigation's show
// and the list's itemselect
static NSString* const kNacreCameraFinishEvent = @"pick";
// The user tapped Cancel. imagePickerControllerDidCancel:
static NSString* const kNacreCameraCancelEvent = @"cancel";
// An event internal to the runtime: a photo was taken. On receiving it, the JS side (camera.js)
// takes the image and then dispatches the public event above. It takes two steps because event
// payloads cross the bridge as JSON and can't carry an image
static NSString* const kNacreCameraPickedInternalEvent = @"@imagepicked";

// The camera UI's delegate. Installed at construction and kept installed:
//
// The header says: The picker does not dismiss itself; the client dismisses it in
// these callbacks. So both methods are implemented, and whether to dismiss is decided by the JS
// listener: that is "what the app does", not for the native layer to decide.
//
// UINavigationControllerDelegate is in the protocol list because the property's type requires it
// (UIImagePickerController inherits from UINavigationController, and delegate is the same slot);
// none of the navigation methods are implemented
@interface NacreImagePickerDelegate
    : NSObject <UINavigationControllerDelegate, UIImagePickerControllerDelegate>
/// Results taken but not yet fetched by JS: number -> the info dictionary the system gave
/// (containing UIImage). Events reach JS one turn later, and the image is held here meanwhile;
/// deleted once JS fetches it
@property(nonatomic, strong) NSMutableDictionary<NSNumber*, NSDictionary*>* pending;
@property(nonatomic) NSInteger lastToken;
@end

@implementation NacreImagePickerDelegate

- (instancetype)init {
  if ((self = [super init])) _pending = [NSMutableDictionary dictionary];
  return self;
}

- (void)imagePickerController:(UIImagePickerController*)picker
    didFinishPickingMediaWithInfo:(NSDictionary<UIImagePickerControllerInfoKey, id>*)info {
  NSNumber* token = @(++_lastToken);
  self.pending[token] = info ?: @{};
  // The crop rect is numbers and goes with the event directly; the image stays in pending until JS
  // fetches it.
  // Without allowsEditing, info has no such entry
  id crop = NSNull.null;
  NSValue* boxed = info[UIImagePickerControllerCropRect];
  if ([boxed isKindOfClass:NSValue.class]) {
    const CGRect rect = boxed.CGRectValue;
    if (isfinite(rect.origin.x) && isfinite(rect.origin.y) && isfinite(rect.size.width) &&
        isfinite(rect.size.height)) {
      crop = @{
        @"x": @(rect.origin.x),
        @"y": @(rect.origin.y),
        @"width": @(rect.size.width),
        @"height": @(rect.size.height),
      };
    }
  }
  NSData* data = [NSJSONSerialization dataWithJSONObject:@{@"token": token, @"cropRect": crop}
                                                 options:0
                                                   error:nil];
  NSString* json = data != nil ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]
                               : nil;
  nacre_bridge::NacreEmitEventWithJSON(picker, "UIImagePickerController",
                                       kNacreCameraPickedInternalEvent, json);
}

- (void)imagePickerControllerDidCancel:(UIImagePickerController*)picker {
  nacre_bridge::NacreEmitEvent(picker, "UIImagePickerController", kNacreCameraCancelEvent);
}

@end

namespace nacre_bridge {

// All three values are listed, because reading sourceType and asking isSourceTypeAvailable are
// both facts: for a newly created camera UI, the system's default source is photoLibrary.
// **Writing** accepts only camera; see WriteCameraProperty
NACRE_ENUM_MAP(ImagePickerSourceType, UIImagePickerControllerSourceType,
               @"photoLibrary": @(UIImagePickerControllerSourceTypePhotoLibrary),
               @"camera": @(UIImagePickerControllerSourceTypeCamera),
               @"savedPhotosAlbum": @(UIImagePickerControllerSourceTypeSavedPhotosAlbum))

NACRE_ENUM_MAP(ImagePickerCameraDevice, UIImagePickerControllerCameraDevice,
               @"rear": @(UIImagePickerControllerCameraDeviceRear),
               @"front": @(UIImagePickerControllerCameraDeviceFront))

NACRE_ENUM_MAP(ImagePickerCameraFlashMode, UIImagePickerControllerCameraFlashMode,
               @"off": @(UIImagePickerControllerCameraFlashModeOff),
               @"auto": @(UIImagePickerControllerCameraFlashModeAuto),
               @"on": @(UIImagePickerControllerCameraFlashModeOn))

// The four page appear / disappear events (the core's appearance domain). These four names are
// passed through to it
static BOOL IsAppearanceEventName(NSString* type) {
  return [@[@"beforeappear", @"appear", @"beforedisappear", @"disappear"]
      containsObject:type];
}

// A boolean from JS. Conversion was done on the JS side (toBoolean); this only validates: it
// crosses the bridge as JSON, true / false decode to those two singletons, and anything else
// isn't a boolean
static bool ReadBoolStrict(nacre::NativeCall& call, bool* out) {
  if (call.ArgCount() < 1) { *out = false; return true; }
  return call.AsBool(0, out);
}

static NSString* SystemRefusal(NSString* key, NSException* e) {
  return [NSString stringWithFormat:@"%@: the system refused (%@: %@)", key, e.name,
                                    e.reason ?: @"no reason given"];
}

static std::string CameraOnlyError(NSString* key) {
  return [NSString stringWithFormat:
                       @"%@ is only available when sourceType is \"camera\"; set sourceType first",
                       key]
      .UTF8String;
}

static bool ReadStringArgRequired(nacre::NativeCall& call, const char* what,
                                  NSString* choices, NSString** outStr) {
  if (call.ArgCount() < 1 || !call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError(EnumError(
        @(what), call.ArgCount() > 0 ? @(call.DescribeValue(call.Arg(0)).c_str()) : nil, choices));
    return false;
  }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return false;
  *outStr = NSStringFromUtf16(u16);
  return true;
}

// ---- Static methods ----

static void Camera_Static_isSourceTypeAvailable(nacre::NativeCall& call, void*) {
  NSString* s = nil;
  if (!ReadStringArgRequired(call, "isSourceTypeAvailable", NamesForImagePickerSourceType(), &s)) {
    return;
  }
  UIImagePickerControllerSourceType type;
  if (!ImagePickerSourceTypeFromName(s, &type)) {
    call.ThrowTypeError(EnumError(@"isSourceTypeAvailable", s, NamesForImagePickerSourceType()));
    return;
  }
  call.ReturnBool([UIImagePickerController isSourceTypeAvailable:type]);
}

static void Camera_Static_isCameraDeviceAvailable(nacre::NativeCall& call, void*) {
  NSString* s = nil;
  if (!ReadStringArgRequired(call, "isCameraDeviceAvailable", NamesForImagePickerCameraDevice(),
                             &s)) {
    return;
  }
  UIImagePickerControllerCameraDevice device;
  if (!ImagePickerCameraDeviceFromName(s, &device)) {
    call.ThrowTypeError(
        EnumError(@"isCameraDeviceAvailable", s, NamesForImagePickerCameraDevice()));
    return;
  }
  call.ReturnBool([UIImagePickerController isCameraDeviceAvailable:device]);
}

static void Camera_Static_isFlashAvailableForCameraDevice(nacre::NativeCall& call, void*) {
  NSString* s = nil;
  if (!ReadStringArgRequired(call, "isFlashAvailableForCameraDevice",
                             NamesForImagePickerCameraDevice(), &s)) {
    return;
  }
  UIImagePickerControllerCameraDevice device;
  if (!ImagePickerCameraDeviceFromName(s, &device)) {
    call.ThrowTypeError(
        EnumError(@"isFlashAvailableForCameraDevice", s, NamesForImagePickerCameraDevice()));
    return;
  }
  call.ReturnBool([UIImagePickerController isFlashAvailableForCameraDevice:device]);
}

// ---- Construction ----

static void Camera_Ctor(nacre::NativeCall& call, void*) {
  UIImagePickerController* picker = [[UIImagePickerController alloc] init];
  NacreImagePickerDelegate* hop = [NacreImagePickerDelegate new];
  objc_setAssociatedObject(picker, kNacreImagePickerDelegateKey, hop,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  picker.delegate = hop;
  call.BindSelf({NacreKeep(picker), "UIImagePickerController"});
}

// ---- Properties ----

static void Camera_sourceType_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("sourceType: Illegal invocation"); return; }
  UIImagePickerController* picker = (__bridge UIImagePickerController*)raw;
  NSString* name = NameForImagePickerSourceType(picker.sourceType);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static bool ReadEnumStringForSetter(nacre::NativeCall& call, const char* what,
                                     NSString* choices, NSString** outStr) {
  if (call.ArgCount() < 1 || !call.IsStringValue(call.Arg(0))) {
    id bad = call.ArgCount() > 0 ? @(call.DescribeValue(call.Arg(0)).c_str()) : NSNull.null;
    call.Warn(EnumError(@(what), bad, choices));
    return false;
  }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return false;
  *outStr = NSStringFromUtf16(u16);
  return true;
}

static void Camera_sourceType_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("sourceType: Illegal invocation"); return; }
  UIImagePickerController* picker = (__bridge UIImagePickerController*)raw;
  NSString* s = nil;
  if (!ReadEnumStringForSetter(call, "sourceType", @"camera", &s)) return;
  UIImagePickerControllerSourceType type;
  if (!ImagePickerSourceTypeFromName(s, &type)) {
    call.Warn(EnumError(@"sourceType", s, @"camera"));
    return;
  }
  if (type != UIImagePickerControllerSourceTypeCamera) {
    call.ThrowTypeError([NSString stringWithFormat:
                                      @"sourceType \"%@\" is not supported: @nacrejs/camera only takes "
                                      @"photos with the camera (sourceType \"camera\"). Picking from the "
                                      @"photo library is a separate package, @nacrejs/photos",
                                      s]
                            .UTF8String);
    return;
  }
  if (![UIImagePickerController isSourceTypeAvailable:type]) {
    call.ThrowTypeError(
        "sourceType \"camera\" is not available on this device. Check "
        "UIImagePickerController.isSourceTypeAvailable(\"camera\") first");
    return;
  }
  @try {
    picker.sourceType = type;
  } @catch (NSException* e) {
    call.ThrowTypeError(SystemRefusal(@"sourceType", e).UTF8String);
  }
}

static void Camera_allowsEditing_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("allowsEditing: Illegal invocation"); return; }
  call.ReturnBool(((__bridge UIImagePickerController*)raw).allowsEditing);
}

static void Camera_allowsEditing_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("allowsEditing: Illegal invocation"); return; }
  bool allows = false;
  if (!ReadBoolStrict(call, &allows)) return;
  ((__bridge UIImagePickerController*)raw).allowsEditing = allows;
}

static void Camera_cameraDevice_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("cameraDevice: Illegal invocation"); return; }
  UIImagePickerController* picker = (__bridge UIImagePickerController*)raw;
  if (picker.sourceType != UIImagePickerControllerSourceTypeCamera) {
    call.ThrowTypeError(CameraOnlyError(@"cameraDevice"));
    return;
  }
  @try {
    NSString* name = NameForImagePickerCameraDevice(picker.cameraDevice);
    if (name == nil) call.ReturnNull();
    else call.ReturnString(name.UTF8String);
  } @catch (NSException* e) {
    call.ThrowTypeError(SystemRefusal(@"cameraDevice", e).UTF8String);
  }
}

static void Camera_cameraDevice_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("cameraDevice: Illegal invocation"); return; }
  UIImagePickerController* picker = (__bridge UIImagePickerController*)raw;
  if (picker.sourceType != UIImagePickerControllerSourceTypeCamera) {
    call.ThrowTypeError(CameraOnlyError(@"cameraDevice"));
    return;
  }
  NSString* s = nil;
  if (!ReadEnumStringForSetter(call, "cameraDevice", NamesForImagePickerCameraDevice(), &s)) return;
  UIImagePickerControllerCameraDevice device;
  if (!ImagePickerCameraDeviceFromName(s, &device)) {
    call.Warn(EnumError(@"cameraDevice", s, NamesForImagePickerCameraDevice()));
    return;
  }
  if (![UIImagePickerController isCameraDeviceAvailable:device]) {
    call.ThrowTypeError([NSString stringWithFormat:
                                      @"cameraDevice \"%@\" is not available on this device. Check "
                                      @"UIImagePickerController.isCameraDeviceAvailable(\"%@\") first",
                                      s, s]
                            .UTF8String);
    return;
  }
  @try {
    picker.cameraDevice = device;
  } @catch (NSException* e) {
    call.ThrowTypeError(SystemRefusal(@"cameraDevice", e).UTF8String);
  }
}

static void Camera_cameraFlashMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("cameraFlashMode: Illegal invocation"); return; }
  UIImagePickerController* picker = (__bridge UIImagePickerController*)raw;
  if (picker.sourceType != UIImagePickerControllerSourceTypeCamera) {
    call.ThrowTypeError(CameraOnlyError(@"cameraFlashMode"));
    return;
  }
  @try {
    NSString* name = NameForImagePickerCameraFlashMode(picker.cameraFlashMode);
    if (name == nil) call.ReturnNull();
    else call.ReturnString(name.UTF8String);
  } @catch (NSException* e) {
    call.ThrowTypeError(SystemRefusal(@"cameraFlashMode", e).UTF8String);
  }
}

static void Camera_cameraFlashMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("cameraFlashMode: Illegal invocation"); return; }
  UIImagePickerController* picker = (__bridge UIImagePickerController*)raw;
  if (picker.sourceType != UIImagePickerControllerSourceTypeCamera) {
    call.ThrowTypeError(CameraOnlyError(@"cameraFlashMode"));
    return;
  }
  NSString* s = nil;
  if (!ReadEnumStringForSetter(call, "cameraFlashMode", NamesForImagePickerCameraFlashMode(), &s)) {
    return;
  }
  UIImagePickerControllerCameraFlashMode mode;
  if (!ImagePickerCameraFlashModeFromName(s, &mode)) {
    call.Warn(EnumError(@"cameraFlashMode", s, NamesForImagePickerCameraFlashMode()));
    return;
  }
  @try {
    picker.cameraFlashMode = mode;
  } @catch (NSException* e) {
    call.ThrowTypeError(SystemRefusal(@"cameraFlashMode", e).UTF8String);
  }
}

// ---- Internal result methods ----

static NSDictionary* PendingResult(id object, int64_t token) {
  NacreImagePickerDelegate* hop = objc_getAssociatedObject(object, kNacreImagePickerDelegateKey);
  return hop.pending[@(token)];
}

static void Camera_takeImage(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ReturnNull(); return; }
  int64_t token = 0;
  std::string which;
  if (!call.AsInt64(0, "token", &token) || !call.AsString(1, &which)) return;
  NSDictionary* info = PendingResult((__bridge id)raw, token);
  id image = nil;
  if (which == "original") image = info[UIImagePickerControllerOriginalImage];
  else if (which == "edited") image = info[UIImagePickerControllerEditedImage];
  if (![image isKindOfClass:UIImage.class]) image = nil;
  call.ReturnNative({NacreKeep(image), "UIImage"});
}

static void Camera_dropResult(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ReturnUndefined(); return; }
  int64_t token = 0;
  if (!call.AsInt64(0, "token", &token)) return;
  NacreImagePickerDelegate* hop =
      objc_getAssociatedObject((__bridge id)raw, kNacreImagePickerDelegateKey);
  [hop.pending removeObjectForKey:@(token)];
  call.ReturnUndefined();
}

// ---- Subscriptions ----

static NacreSubscribed CameraSetSubscription(id object, NSString* type, BOOL on,
                                             std::string* error) {
  if (![object isKindOfClass:UIImagePickerController.class]) return false;
  if ([type isEqualToString:kNacreCameraFinishEvent] ||
      [type isEqualToString:kNacreCameraCancelEvent]) {
    return true;
  }
  if ([type isEqualToString:@"@dismissed"]) return true;
  if (IsAppearanceEventName(type)) return false;
  return NacreSubscribed::UnknownEvent;
}

}  // namespace nacre_bridge

@interface NacreCameraRegistration : NSObject
@end

@implementation NacreCameraRegistration
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "UIImagePickerController";
  def.super_name = "UIViewController";
  def.constructable = true;
  def.ctor = Camera_Ctor;
  def.properties = {
      {"sourceType", Camera_sourceType_Get, Camera_sourceType_Set, nullptr},
      {"allowsEditing", Camera_allowsEditing_Get, Camera_allowsEditing_Set, nullptr},
      {"cameraDevice", Camera_cameraDevice_Get, Camera_cameraDevice_Set, nullptr},
      {"cameraFlashMode", Camera_cameraFlashMode_Get, Camera_cameraFlashMode_Set, nullptr},
  };
  def.methods = {
      {"__takeImage", Camera_takeImage, nullptr},
      {"__dropResult", Camera_dropResult, nullptr},
  };
  def.static_methods = {
      {"isSourceTypeAvailable", Camera_Static_isSourceTypeAvailable, nullptr},
      {"isCameraDeviceAvailable", Camera_Static_isCameraDeviceAvailable, nullptr},
      {"isFlashAvailableForCameraDevice", Camera_Static_isFlashAvailableForCameraDevice, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));

  NacreDomain d;
  d.name = "camera";
  d.classes = {UIImagePickerController.class};
  d.subscribe = CameraSetSubscription;
  NacreRegisterDomain(d);
  NacreRegisterBuiltinParts(self);
}
@end
