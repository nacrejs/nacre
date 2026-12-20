// The photo library: picking images from it (PhotosUI's PHPickerViewController group) and saving
// images into it (Photos' PHPhotoLibrary).
//
// This is a capability package compiled into NacrePhotos.framework, not part of the core: saving
// images requires the project to put NSPhotoLibraryAddUsageDescription in its Info.plist, and not
// every app needs it. So it uses only the header meant for capability packages and doesn't touch
// the core's internal header.
//
// Six classes:
//   PHPickerFilter           Which types the picker shows
//   PHPickerConfiguration    The picker's configuration
//   PHPickerViewController   The picker. It is a page, presented and dismissed via the core's
//                            existing presentViewController / dismissViewController
//   PHPickerResult           One selected item
//   NSItemProvider           The provider of one item's content; images are fetched from it
//   PHPhotoLibrary           The photo library. Only the "add" path is bound
//
// The picker runs in the system's own process and the app only gets the items the user selected,
// so picking **needs no photo library permission**. Nothing here uses an API that needs full
// library permission either: that would require the project to add
// NSPhotoLibraryUsageDescription as well.
//
// This PhotosUI group is written in Swift: bad arguments don't throw an ObjC exception but fail an
// assertion and terminate the process, which the bridge's entry guards can't catch. Two cases were
// measured (a command-line probe on macOS): an empty array when combining filters, and creating a
// picker with a negative selectionLimit. Both are stopped before reaching the system.
#import <Nacre/NacreExtension.h>

#import <Photos/Photos.h>
#import <PhotosUI/PhotosUI.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>

// Associated object key: PHPickerViewController -> its delegate. The picker references its
// delegate weakly, so the picker itself holds it through the associated object
static const void* kNacrePhotosPickerDelegateKey = &kNacrePhotosPickerDelegateKey;

// The sentence the project must put in Info.plist. The package manifest
// (packages/photos/nacre-ios.json) declares this requirement, and the CLI checks it when
// generating the project
static NSString* const kAddUsageKey = @"NSPhotoLibraryAddUsageDescription";

// The internal event sent when picking finishes. Events starting with @ aren't dispatched to
// listeners; they go to the handler registered in the part, which takes the results, builds the
// pick event and dispatches it
static NSString* const kPickedInternalEvent = @"@photos-picked";
// The event name on the JS side
static NSString* const kPickedEventName = @"pick";

namespace nacre_bridge {

// ---- Enums ----

NACRE_ENUM_MAP(PickerAssetRepresentationMode, PHPickerConfigurationAssetRepresentationMode,
               @"automatic": @(PHPickerConfigurationAssetRepresentationModeAutomatic),
               @"current": @(PHPickerConfigurationAssetRepresentationModeCurrent),
               @"compatible": @(PHPickerConfigurationAssetRepresentationModeCompatible))

NACRE_ENUM_MAP(PickerSelection, PHPickerConfigurationSelection,
               @"default": @(PHPickerConfigurationSelectionDefault),
               @"ordered": @(PHPickerConfigurationSelectionOrdered),
               @"continuous": @(PHPickerConfigurationSelectionContinuous),
               @"continuousAndOrdered": @(PHPickerConfigurationSelectionContinuousAndOrdered))

NACRE_ENUM_MAP(PickerMode, PHPickerMode,
               @"default": @(PHPickerModeDefault),
               @"compact": @(PHPickerModeCompact))

// Access levels. PHAccessLevelReadWrite is **not in the table**: it is permission to read the
// whole library, which needs another usage description from the project
// (NSPhotoLibraryUsageDescription), while this package declares only the "add" one. Requesting it
// without that sentence makes the system terminate the app
NACRE_ENUM_MAP(PhotoAccessLevel, PHAccessLevel,
               @"addOnly": @(PHAccessLevelAddOnly))

NACRE_ENUM_MAP(PhotoAuthorizationStatus, PHAuthorizationStatus,
               @"notDetermined": @(PHAuthorizationStatusNotDetermined),
               @"restricted": @(PHAuthorizationStatusRestricted),
               @"denied": @(PHAuthorizationStatusDenied),
               @"authorized": @(PHAuthorizationStatusAuthorized),
               @"limited": @(PHAuthorizationStatusLimited))

// ---- Parcels: native objects waiting for JS to take them ----
//
// Two places need to hand native objects to JS where the existing channels can't carry them:
//   - Async call results (NacreAsyncResult) can only be a boolean, JSON or bytes, not an object,
//     while fetching an image has to resolve with a UIImage
//   - An event can carry only one object, while the picker's result is a list of PHPickerResult
// The approach is to store the objects here and hand JS a number, and JS takes them right away by
// number with a synchronous call. Cleared after one take. Used only on the main thread
static NSMutableDictionary<NSNumber*, id>* Parcels() {
  static NSMutableDictionary<NSNumber*, id>* parcels;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ parcels = [NSMutableDictionary dictionary]; });
  return parcels;
}

static NSInteger DepositParcel(id object) {
  static NSInteger next = 0;
  next += 1;
  Parcels()[@(next)] = object;
  return next;
}

static id TakeParcel(id token) {
  if (![token isKindOfClass:NSNumber.class]) return nil;
  id object = Parcels()[token];
  [Parcels() removeObjectForKey:token];
  return object;
}

// ---- Async results ----

static NacreAsyncResult* Failure(NSString* name, NSString* message, NSInteger code,
                                 NSString* domain) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = name;
  r.errorMessage = message;
  r.errorCode = code;
  r.errorDomain = domain ?: @"";
  return r;
}

static NacreAsyncResult* DoneJSON(id value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.json = value ?: NSNull.null;
  return r;
}

// Whether Info.plist has the usage description. Without it the system doesn't report an error;
// it terminates the app the moment permission is requested, so check before touching the
// library. The CLI stops projects missing this sentence when generating them; this covers cases
// that bypass the CLI
static NacreAsyncResult* MissingUsageDescription() {
  id text = [NSBundle.mainBundle objectForInfoDictionaryKey:kAddUsageKey];
  if ([text isKindOfClass:NSString.class] && ((NSString*)text).length > 0) return nil;
  return Failure(@"InvalidStateError",
                 [NSString stringWithFormat:
                               @"%@ is missing from Info.plist; add it under infoPlist in "
                               @"nacre.config.json",
                               kAddUsageKey],
                 0, @"");
}

// Errors from saving an image. The two no-permission cases give NotAllowedError, the rest give
// NSError, with code and domain passed through as is
static NacreAsyncResult* PhotosFailure(NSError* error, NSString* what) {
  NSString* name = @"NSError";
  if ([error.domain isEqualToString:PHPhotosErrorDomain] &&
      (error.code == PHPhotosErrorAccessUserDenied ||
       error.code == PHPhotosErrorAccessRestricted)) {
    name = @"NotAllowedError";
  }
  NSString* detail = error.localizedDescription;
  return Failure(name,
                 detail.length ? [NSString stringWithFormat:@"%@: %@", what, detail]
                               : [NSString stringWithFormat:@"%@ failed", what],
                 error.code, error.domain);
}

}  // namespace nacre_bridge

// ---- The picker's delegate ----
//
// The system calls it when the user finishes picking or taps Cancel (results is an empty array on
// cancel). It doesn't dismiss the picker itself; dismissing is JS's job.
//
// The result is a list of objects an event can't carry, so it is parked and the number goes in
// the event (see Parcels). The delegate is installed from construction and always sends,
// regardless of whether JS subscribed: with no subscribers, the part's handler still takes the
// results, so nothing is left parked
@interface NacrePhotosPickerDelegate : NSObject <PHPickerViewControllerDelegate>
@end

@implementation NacrePhotosPickerDelegate
- (void)picker:(PHPickerViewController*)picker
    didFinishPicking:(NSArray<PHPickerResult*>*)results {
  NSInteger token = nacre_bridge::DepositParcel([results copy] ?: @[]);
  nacre_bridge::NacreEmitEventWithJSON(
      picker, "PHPickerViewController", kPickedInternalEvent,
      [NSString stringWithFormat:@"{\"token\":%ld}", (long)token]);
}
@end

namespace nacre_bridge {

template <typename T>
static T* SelfPhotosAs(nacre::NativeCall& call, Class cls, const char* what) {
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

static bool ReadPhotosEnumString(nacre::NativeCall& call, const char* what,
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

// Each read of PHPickerFilter.<kind>Filter gives a new object from the system (isEqual: is true,
// pointers differ); keeping one ObjC instance per name guarantees === in JS.
static void ReturnFilterConstant(nacre::NativeCall& call, const char* slot,
                                 PHPickerFilter* (^make)(void)) {
  static NSMutableDictionary<NSString*, PHPickerFilter*>* cache;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ cache = [NSMutableDictionary dictionary]; });
  NSString* key = @(slot);
  PHPickerFilter* filter = cache[key];
  if (filter == nil) {
    filter = make();
    if (filter != nil) cache[key] = filter;
  }
  call.ReturnOwnedNative(slot, {NacreKeep(filter), "PHPickerFilter"});
}

// ---- PHPickerFilter ----
#define NACRE_FILTER_GETTER(name, prop)                                                     \
  static void PickerFilter_##name##_Get(nacre::NativeCall& call, void*) {                   \
    ReturnFilterConstant(call, #name, ^{ return PHPickerFilter.prop; });                     \
  }

NACRE_FILTER_GETTER(imagesFilter, imagesFilter)
NACRE_FILTER_GETTER(videosFilter, videosFilter)
NACRE_FILTER_GETTER(livePhotosFilter, livePhotosFilter)
NACRE_FILTER_GETTER(depthEffectPhotosFilter, depthEffectPhotosFilter)
NACRE_FILTER_GETTER(burstsFilter, burstsFilter)
NACRE_FILTER_GETTER(panoramasFilter, panoramasFilter)
NACRE_FILTER_GETTER(screenshotsFilter, screenshotsFilter)
NACRE_FILTER_GETTER(screenRecordingsFilter, screenRecordingsFilter)
NACRE_FILTER_GETTER(cinematicVideosFilter, cinematicVideosFilter)
NACRE_FILTER_GETTER(slomoVideosFilter, slomoVideosFilter)
NACRE_FILTER_GETTER(timelapseVideosFilter, timelapseVideosFilter)
#undef NACRE_FILTER_GETTER

static void PickerFilter_spatialMediaFilter_Get(nacre::NativeCall& call, void*) {
  if (@available(iOS 18.0, *)) {
    ReturnFilterConstant(call, "spatialMediaFilter", ^{ return PHPickerFilter.spatialMediaFilter; });
  } else {
    call.ReturnUndefined();
  }
}

static void PickerFilter_CombineSubfilters(nacre::NativeCall& call, const char* what, BOOL any) {
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0,
                      any ? "anyFilterMatchingSubfilters needs an array of PHPickerFilter"
                          : "allFilterMatchingSubfilters needs an array of PHPickerFilter",
                      false, nullptr, &items)) {
    return;
  }
  if (items.empty()) {
    call.ThrowTypeError(std::string(what) + " needs at least one PHPickerFilter");
    return;
  }
  NSMutableArray<PHPickerFilter*>* subfilters = [NSMutableArray arrayWithCapacity:items.size()];
  for (size_t i = 0; i < items.size(); i++) {
    void* ptr = nullptr;
    std::string elemWhat = std::string(what) + ": subfilters[" + std::to_string(i) + "]";
    if (!call.AsNativeValue(items[i], "PHPickerFilter", false, elemWhat.c_str(), &ptr)) return;
    [subfilters addObject:(__bridge PHPickerFilter*)ptr];
  }
  PHPickerFilter* filter = any ? [PHPickerFilter anyFilterMatchingSubfilters:subfilters]
                               : [PHPickerFilter allFilterMatchingSubfilters:subfilters];
  call.ReturnNative({NacreKeep(filter), "PHPickerFilter"});
}

static void PickerFilter_Static_anyFilterMatchingSubfilters(nacre::NativeCall& call, void*) {
  PickerFilter_CombineSubfilters(call, "anyFilterMatchingSubfilters", YES);
}

static void PickerFilter_Static_allFilterMatchingSubfilters(nacre::NativeCall& call, void*) {
  PickerFilter_CombineSubfilters(call, "allFilterMatchingSubfilters", NO);
}

static void PickerFilter_Static_notFilterOfSubfilter(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNative(0, "PHPickerFilter", false, "notFilterOfSubfilter", &ptr)) return;
  PHPickerFilter* result = [PHPickerFilter notFilterOfSubfilter:(__bridge PHPickerFilter*)ptr];
  call.ReturnNative({NacreKeep(result), "PHPickerFilter"});
}

static void PickerFilter_isEqual(nacre::NativeCall& call, void*) {
  PHPickerFilter* selfFilter = SelfPhotosAs<PHPickerFilter>(call, PHPickerFilter.class, "isEqual");
  if (!selfFilter) return;
  if (call.ArgCount() < 1) {
    call.ReturnBool(false);
    return;
  }
  void* otherPtr = call.RawNativePtr(call.Arg(0));
  if (!otherPtr) {
    call.ReturnBool(false);
    return;
  }
  id otherObj = (__bridge id)otherPtr;
  if (![otherObj isKindOfClass:PHPickerFilter.class]) {
    call.ReturnBool(false);
    return;
  }
  call.ReturnBool([selfFilter isEqual:otherObj] ? true : false);
}

// ---- PHPickerConfiguration ----
static void PickerConfig_Ctor(nacre::NativeCall& call, void*) {
  // init: uses the system photo library, and results don't carry library identifiers.
  // initWithPhotoLibrary: isn't bound: the identifiers it gives are useful only with full library
  // permission.
  call.BindSelf({NacreKeep([[PHPickerConfiguration alloc] init]), "PHPickerConfiguration"});
}

static void PickerConfig_selectionLimit_Get(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg =
      SelfPhotosAs<PHPickerConfiguration>(call, PHPickerConfiguration.class, "selectionLimit");
  if (!cfg) return;
  call.ReturnNumber((double)cfg.selectionLimit);
}

static void PickerConfig_selectionLimit_Set(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg =
      SelfPhotosAs<PHPickerConfiguration>(call, PHPickerConfiguration.class, "selectionLimit");
  if (!cfg) return;
  double d = 0;
  if (!call.AsDouble(0, "selectionLimit", &d)) return;
  NSInteger limit = (NSInteger)std::trunc(d);
  if (limit < 0) {
    call.ThrowTypeError("selectionLimit must not be negative, got " + std::to_string(limit));
    return;
  }
  cfg.selectionLimit = limit;
}

static void PickerConfig_filter_Get(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg =
      SelfPhotosAs<PHPickerConfiguration>(call, PHPickerConfiguration.class, "filter");
  if (!cfg) return;
  call.ReturnOwnedNative("filter", {NacreKeep(cfg.filter), "PHPickerFilter"});
}

static void PickerConfig_filter_Set(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg =
      SelfPhotosAs<PHPickerConfiguration>(call, PHPickerConfiguration.class, "filter");
  if (!cfg) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "PHPickerFilter", true, "filter", &ptr)) return;
  cfg.filter = (__bridge PHPickerFilter*)ptr;
}

static void PickerConfig_preferredAssetRepresentationMode_Get(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg = SelfPhotosAs<PHPickerConfiguration>(
      call, PHPickerConfiguration.class, "preferredAssetRepresentationMode");
  if (!cfg) return;
  NSString* name = NameForPickerAssetRepresentationMode(cfg.preferredAssetRepresentationMode);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static void PickerConfig_preferredAssetRepresentationMode_Set(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg = SelfPhotosAs<PHPickerConfiguration>(
      call, PHPickerConfiguration.class, "preferredAssetRepresentationMode");
  if (!cfg) return;
  NSString* s = nil;
  if (!ReadPhotosEnumString(call, "preferredAssetRepresentationMode",
                            NamesForPickerAssetRepresentationMode(), &s)) {
    return;
  }
  PHPickerConfigurationAssetRepresentationMode mode;
  if (!PickerAssetRepresentationModeFromName(s, &mode)) {
    call.Warn(EnumError(@"preferredAssetRepresentationMode", s,
                        NamesForPickerAssetRepresentationMode()));
    return;
  }
  cfg.preferredAssetRepresentationMode = mode;
}

static void PickerConfig_selection_Get(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg =
      SelfPhotosAs<PHPickerConfiguration>(call, PHPickerConfiguration.class, "selection");
  if (!cfg) return;
  NSString* name = NameForPickerSelection(cfg.selection);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static void PickerConfig_selection_Set(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg =
      SelfPhotosAs<PHPickerConfiguration>(call, PHPickerConfiguration.class, "selection");
  if (!cfg) return;
  NSString* s = nil;
  if (!ReadPhotosEnumString(call, "selection", NamesForPickerSelection(), &s)) return;
  PHPickerConfigurationSelection sel;
  if (!PickerSelectionFromName(s, &sel)) {
    call.Warn(EnumError(@"selection", s, NamesForPickerSelection()));
    return;
  }
  cfg.selection = sel;
}

static void PickerConfig_mode_Get(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg =
      SelfPhotosAs<PHPickerConfiguration>(call, PHPickerConfiguration.class, "mode");
  if (!cfg) return;
  NSString* name = NameForPickerMode(cfg.mode);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static void PickerConfig_mode_Set(nacre::NativeCall& call, void*) {
  PHPickerConfiguration* cfg =
      SelfPhotosAs<PHPickerConfiguration>(call, PHPickerConfiguration.class, "mode");
  if (!cfg) return;
  NSString* s = nil;
  if (!ReadPhotosEnumString(call, "mode", NamesForPickerMode(), &s)) return;
  PHPickerMode mode;
  if (!PickerModeFromName(s, &mode)) {
    call.Warn(EnumError(@"mode", s, NamesForPickerMode()));
    return;
  }
  cfg.mode = mode;
}

// ---- PHPickerResult ----
static void PickerResult_itemProvider_Get(nacre::NativeCall& call, void*) {
  PHPickerResult* result =
      SelfPhotosAs<PHPickerResult>(call, PHPickerResult.class, "itemProvider");
  if (!result) return;
  call.ReturnOwnedNative("itemProvider", {NacreKeep(result.itemProvider), "NSItemProvider"});
}

// ---- NSItemProvider ----
static void ItemProvider_Ctor(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIImage", false, "new NSItemProvider", &ptr)) return;
  NSItemProvider* provider = [[NSItemProvider alloc] initWithObject:(__bridge UIImage*)ptr];
  call.BindSelf({NacreKeep(provider), "NSItemProvider"});
  call.Own("object", call.Arg(0));
}

static void ItemProvider_registeredTypeIdentifiers_Get(nacre::NativeCall& call, void*) {
  NSItemProvider* provider =
      SelfPhotosAs<NSItemProvider>(call, NSItemProvider.class, "registeredTypeIdentifiers");
  if (!provider) return;
  NSArray<NSString*>* types = provider.registeredTypeIdentifiers ?: @[];
  std::vector<std::string> out;
  out.reserve(types.count);
  for (NSString* t in types) out.push_back(t.UTF8String ?: "");
  call.ReturnStringArray(out);
}

static void ItemProvider_suggestedName_Get(nacre::NativeCall& call, void*) {
  NSItemProvider* provider =
      SelfPhotosAs<NSItemProvider>(call, NSItemProvider.class, "suggestedName");
  if (!provider) return;
  NSString* name = provider.suggestedName;
  if (name == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(name));
}

static void ItemProvider_hasItemConformingToTypeIdentifier(nacre::NativeCall& call, void*) {
  NSItemProvider* provider = SelfPhotosAs<NSItemProvider>(call, NSItemProvider.class,
                                                          "hasItemConformingToTypeIdentifier");
  if (!provider) return;
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  call.ReturnBool(
      [provider hasItemConformingToTypeIdentifier:NSStringFromUtf16(u16)] ? true : false);
}

static void ItemProvider_canLoadObjectOfClass(nacre::NativeCall& call, void*) {
  NSItemProvider* provider =
      SelfPhotosAs<NSItemProvider>(call, NSItemProvider.class, "canLoadObjectOfClass");
  if (!provider) return;
  std::string name;
  if (call.ArgCount() > 0 && call.IsStringValue(call.Arg(0))) {
    if (!call.AsString(0, &name)) return;
  }
  if (name != "UIImage") {
    call.ThrowTypeError("canLoadObjectOfClass supports only UIImage for now");
    return;
  }
  call.ReturnBool([provider canLoadObjectOfClass:UIImage.class] ? true : false);
}

static void ItemProvider_takeLoadedObject(nacre::NativeCall& call, void*) {
  if (!SelfPhotosAs<NSItemProvider>(call, NSItemProvider.class, "__takeLoadedObject")) return;
  double num = 0;
  if (!call.AsDouble(0, "token", &num)) return;
  id loaded = TakeParcel(@((NSInteger)num));
  if (![loaded isKindOfClass:UIImage.class]) {
    call.ThrowTypeError("the loaded object is gone");
    return;
  }
  call.ReturnNative({NacreKeep(loaded), "UIImage"});
}

// ---- PHPickerViewController ----
static void PickerVC_Ctor(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNative(0, "PHPickerConfiguration", false, "new PHPickerViewController", &ptr)) return;
  PHPickerConfiguration* config = (__bridge PHPickerConfiguration*)ptr;
  if (config.selectionLimit < 0) {
    call.ThrowTypeError("new PHPickerViewController: selectionLimit must not be negative");
    return;
  }
  PHPickerViewController* picker = [[PHPickerViewController alloc] initWithConfiguration:config];
  NacrePhotosPickerDelegate* delegate = [NacrePhotosPickerDelegate new];
  objc_setAssociatedObject(picker, kNacrePhotosPickerDelegateKey, delegate,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  picker.delegate = delegate;
  call.BindSelf({NacreKeep(picker), "PHPickerViewController"});
}

static void PickerVC_configuration_Get(nacre::NativeCall& call, void*) {
  PHPickerViewController* picker =
      SelfPhotosAs<PHPickerViewController>(call, PHPickerViewController.class, "configuration");
  if (!picker) return;
  call.ReturnOwnedNative("configuration",
                         {NacreKeep(picker.configuration), "PHPickerConfiguration"});
}

static void PickerVC_takeResults(nacre::NativeCall& call, void*) {
  if (!SelfPhotosAs<PHPickerViewController>(call, PHPickerViewController.class, "__takeResults")) {
    return;
  }
  if (call.ArgCount() < 1 || call.IsNullOrUndefined(0)) {
    call.ReturnNativeArray({});
    return;
  }
  double num = 0;
  if (!call.AsDouble(0, "token", &num)) return;
  id results = TakeParcel(@((NSInteger)num));
  if (![results isKindOfClass:NSArray.class]) {
    call.ReturnNativeArray({});
    return;
  }
  std::vector<nacre::NativeObjectRef> refs;
  for (id result in (NSArray*)results) {
    if ([result isKindOfClass:PHPickerResult.class]) {
      refs.push_back({NacreKeep(result), "PHPickerResult"});
    }
  }
  call.ReturnNativeArray(refs);
}

// ---- PHPhotoLibrary ----
static void PhotoLibrary_Static_sharedPhotoLibrary_Get(nacre::NativeCall& call, void*) {
  call.ReturnOwnedNative("sharedPhotoLibrary",
                         {NacreKeep(PHPhotoLibrary.sharedPhotoLibrary), "PHPhotoLibrary"});
}

static void PhotoLibrary_Static_authorizationStatusForAccessLevel(nacre::NativeCall& call, void*) {
  id name = NSNull.null;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (call.IsStringValue(call.Arg(0))) {
      std::u16string u16;
      if (!call.AsUtf16(0, &u16)) return;
      name = NSStringFromUtf16(u16);
    } else {
      name = @(call.DescribeValue(call.Arg(0)).c_str());
    }
  }
  PHAccessLevel level;
  if (!PhotoAccessLevelFromName(name, &level)) {
    if ([name isEqual:@"readWrite"]) {
      call.ThrowTypeError(
          "accessLevel \"readWrite\" is not supported: reading the photo library needs "
          "a different usage description; expected one of: addOnly. To let the user "
          "choose photos, use PHPickerViewController, which needs no permission");
    } else {
      call.ThrowTypeError(EnumError(@"accessLevel", name, NamesForPhotoAccessLevel()));
    }
    return;
  }
  NSString* status =
      NameForPhotoAuthorizationStatus([PHPhotoLibrary authorizationStatusForAccessLevel:level]);
  if (status == nil) call.ReturnNull();
  else call.ReturnString(status.UTF8String);
}

// ---- Methods: async ----
// done can be called on any thread; going back to the main thread to settle is the core's job
static bool PhotosCallAsync(id object, const std::string& name, const std::string& argsJSON,
                            const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if ([object isKindOfClass:NSItemProvider.class]) {
    if (name != "loadObjectOfClass:completionHandler:") return false;
    NSItemProvider* provider = (NSItemProvider*)object;
    if (![provider canLoadObjectOfClass:UIImage.class]) {
      done(Failure(@"NotSupportedError",
                   @"loadObjectOfClass: this item cannot be loaded as a UIImage; check "
                   @"canLoadObjectOfClass(UIImage) first",
                   0, @""));
      return true;
    }
    // The completion callback comes on the system's own queue. The image goes back to the main thread
    // to be parked first, then the number is resolved to JS, and the part takes it right away by
    // number (see Parcels)
    [provider loadObjectOfClass:UIImage.class
              completionHandler:^(id<NSItemProviderReading> loaded, NSError* loadError) {
                dispatch_async(dispatch_get_main_queue(), ^{
                  if (![(id)loaded isKindOfClass:UIImage.class]) {
                    NSString* detail = loadError.localizedDescription;
                    done(Failure(@"NotReadableError",
                                 detail.length
                                     ? [@"loadObjectOfClass: " stringByAppendingString:detail]
                                     : @"loadObjectOfClass failed",
                                 loadError.code, loadError.domain));
                    return;
                  }
                  done(DoneJSON(@(DepositParcel(loaded))));
                });
              }];
    return true;
  }
  if ([object isKindOfClass:PHPhotoLibrary.class]) {
    PHPhotoLibrary* library = (PHPhotoLibrary*)object;
    if (name == "requestAuthorizationForAccessLevel:handler:") {
      id decoded = DecodeJSON(argsJSON);
      id levelName = [decoded isKindOfClass:NSArray.class] ? [(NSArray*)decoded firstObject] : nil;
      PHAccessLevel level;
      if (!PhotoAccessLevelFromName(levelName, &level)) {
        done(Failure(@"TypeMismatchError",
                     @(EnumError(@"accessLevel", levelName, NamesForPhotoAccessLevel()).c_str()),
                     0, @""));
        return true;
      }
      NacreAsyncResult* missing = MissingUsageDescription();
      if (missing != nil) {
        done(missing);
        return true;
      }
      // If already asked, the system doesn't prompt again and gives back the current status directly
      [PHPhotoLibrary requestAuthorizationForAccessLevel:level
                                                 handler:^(PHAuthorizationStatus status) {
                                                   done(DoneJSON(
                                                       NameForPhotoAuthorizationStatus(status)));
                                                 }];
      return true;
    }
    if (name == "performChanges:completionHandler:") {
      id given = argPtrs.empty() ? nil : (__bridge id)argPtrs[0];
      if (![given isKindOfClass:UIImage.class]) {
        done(Failure(@"TypeMismatchError",
                     @"performChanges: creationRequestForAssetFromImage must be a UIImage", 0,
                     @""));
        return true;
      }
      UIImage* image = (UIImage*)given;
      NacreAsyncResult* missing = MissingUsageDescription();
      if (missing != nil) {
        done(missing);
        return true;
      }
      // Proceed only once "add" permission has been granted. performChanges would also prompt when not
      // yet asked, but which level it requests isn't up to us; the part has already requested "add",
      // so if it isn't authorized by now, the user declined
      PHAuthorizationStatus status =
          [PHPhotoLibrary authorizationStatusForAccessLevel:PHAccessLevelAddOnly];
      if (status != PHAuthorizationStatusAuthorized && status != PHAuthorizationStatusLimited) {
        const BOOL restricted = status == PHAuthorizationStatusRestricted;
        done(Failure(@"NotAllowedError",
                     [NSString stringWithFormat:
                                   @"performChanges: adding to the photo library is not "
                                   @"allowed (authorization status: %@)",
                                   NameForPhotoAuthorizationStatus(status)],
                     restricted ? PHPhotosErrorAccessRestricted : PHPhotosErrorAccessUserDenied,
                     PHPhotosErrorDomain));
        return true;
      }
      // The system runs the block that modifies the library on its own queue, not the main thread, so
      // it can't be JS: the JS side gives "which kind of change", and the block is written here
      [library performChanges:^{
        [PHAssetChangeRequest creationRequestForAssetFromImage:image];
      }
            completionHandler:^(BOOL success, NSError* changeError) {
              if (success) {
                NacreAsyncResult* r = [NacreAsyncResult new];
                r.boolValue = YES;
                done(r);
              } else {
                done(PhotosFailure(changeError, @"performChanges"));
              }
            }];
      return true;
    }
    return false;
  }
  return false;
}

// ---- Subscriptions ----
// Only the picker's own event is claimed. The delegate is installed from construction, so there's
// nothing to switch here.
// Other names (the page's dismiss events, appear and disappear, the runtime's own @dismissed) are
// never claimed and are left to the core and other domains: the picker is an ordinary page
static NacreSubscribed PhotosSetSubscription(id object, NSString* type, BOOL on,
                                             std::string* error) {
  if (![object isKindOfClass:PHPickerViewController.class]) return false;
  return [type isEqualToString:kPickedEventName];
}

static void RegisterPhotosClasses() {
  {
    nacre::NativeClassDef def;
    def.name = "PHPickerFilter";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint =
        "is returned by PHPickerFilter static properties and combinators, not by new";
    def.static_properties = {
        {"imagesFilter", PickerFilter_imagesFilter_Get, nullptr, nullptr},
        {"videosFilter", PickerFilter_videosFilter_Get, nullptr, nullptr},
        {"livePhotosFilter", PickerFilter_livePhotosFilter_Get, nullptr, nullptr},
        {"depthEffectPhotosFilter", PickerFilter_depthEffectPhotosFilter_Get, nullptr, nullptr},
        {"burstsFilter", PickerFilter_burstsFilter_Get, nullptr, nullptr},
        {"panoramasFilter", PickerFilter_panoramasFilter_Get, nullptr, nullptr},
        {"screenshotsFilter", PickerFilter_screenshotsFilter_Get, nullptr, nullptr},
        {"screenRecordingsFilter", PickerFilter_screenRecordingsFilter_Get, nullptr, nullptr},
        {"cinematicVideosFilter", PickerFilter_cinematicVideosFilter_Get, nullptr, nullptr},
        {"slomoVideosFilter", PickerFilter_slomoVideosFilter_Get, nullptr, nullptr},
        {"timelapseVideosFilter", PickerFilter_timelapseVideosFilter_Get, nullptr, nullptr},
    };
    if (@available(iOS 18.0, *)) {
      def.static_properties.push_back(
          {"spatialMediaFilter", PickerFilter_spatialMediaFilter_Get, nullptr, nullptr});
    }
    def.static_methods = {
        {"anyFilterMatchingSubfilters", PickerFilter_Static_anyFilterMatchingSubfilters, nullptr},
        {"allFilterMatchingSubfilters", PickerFilter_Static_allFilterMatchingSubfilters, nullptr},
        {"notFilterOfSubfilter", PickerFilter_Static_notFilterOfSubfilter, nullptr},
    };
    def.methods = {
        {"isEqual", PickerFilter_isEqual, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "PHPickerConfiguration";
    def.super_name = "NSObject";
    def.constructable = true;
    def.ctor = PickerConfig_Ctor;
    def.properties = {
        {"selectionLimit", PickerConfig_selectionLimit_Get, PickerConfig_selectionLimit_Set,
         nullptr},
        {"filter", PickerConfig_filter_Get, PickerConfig_filter_Set, nullptr},
        {"preferredAssetRepresentationMode", PickerConfig_preferredAssetRepresentationMode_Get,
         PickerConfig_preferredAssetRepresentationMode_Set, nullptr},
        {"selection", PickerConfig_selection_Get, PickerConfig_selection_Set, nullptr},
        {"mode", PickerConfig_mode_Get, PickerConfig_mode_Set, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "PHPickerResult";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "is returned by PHPickerViewController, not by new";
    def.properties = {
        {"itemProvider", PickerResult_itemProvider_Get, nullptr, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "NSItemProvider";
    def.super_name = "NSObject";
    def.constructable = true;
    def.ctor = ItemProvider_Ctor;
    def.properties = {
        {"registeredTypeIdentifiers", ItemProvider_registeredTypeIdentifiers_Get, nullptr,
         nullptr},
        {"suggestedName", ItemProvider_suggestedName_Get, nullptr, nullptr},
    };
    def.methods = {
        {"hasItemConformingToTypeIdentifier", ItemProvider_hasItemConformingToTypeIdentifier,
         nullptr},
        {"canLoadObjectOfClass", ItemProvider_canLoadObjectOfClass, nullptr},
        {"__takeLoadedObject", ItemProvider_takeLoadedObject, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "PHPickerViewController";
    def.super_name = "UIViewController";
    def.constructable = true;
    def.ctor = PickerVC_Ctor;
    def.properties = {
        {"configuration", PickerVC_configuration_Get, nullptr, nullptr},
    };
    def.methods = {
        {"__takeResults", PickerVC_takeResults, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "PHPhotoLibrary";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "uses PHPhotoLibrary.sharedPhotoLibrary, not new";
    def.static_properties = {
        {"sharedPhotoLibrary", PhotoLibrary_Static_sharedPhotoLibrary_Get, nullptr, nullptr},
    };
    def.static_methods = {
        {"authorizationStatusForAccessLevel", PhotoLibrary_Static_authorizationStatusForAccessLevel,
         nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
}

}  // namespace nacre_bridge

// ---- Registration ----
//
// +load is called automatically when the framework is loaded: when a project installs
// @nacrejs/photos, the generated project embeds this framework, with no code needed in the host.
@interface NacrePhotosRegistration : NSObject
@end

@implementation NacrePhotosRegistration
+ (void)load {
  nacre_bridge::RegisterPhotosClasses();
  nacre_bridge::NacreDomain d;
  d.name = "photos";
  d.classes = {PHPickerViewController.class, NSItemProvider.class, PHPhotoLibrary.class};
  d.callAsync = nacre_bridge::PhotosCallAsync;
  d.subscribe = nacre_bridge::PhotosSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
  // The JS half (JS wrappers, async Promise helpers, pick event) is under this framework's own
  // Builtin/parts/
  nacre_bridge::NacreRegisterBuiltinParts(self);
}
@end
