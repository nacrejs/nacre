// Handwritten C++ native extensions for the device-env domain:
//   - NSRunLoop.mainRunLoop
//   - UIDevice.currentDevice, UIDevice.identifierForVendor
//   - UIFeedbackGenerator subclasses (factory methods, intensity/enum checks)
//   - NSUserDefaults (plist storage get/set/remove/has/registerDefaults + typed getters)
//   - NSBundle (mainBundle, factories, Info.plist JSON, localizations, resource lookup)
//   - NSLocale (constructor, static locales/codes/direction/canonical, localizedString*)
#import "NacreBridge.h"

#include <string>
#include <vector>

namespace nacre_bridge {

static void* RequireDeviceEnvSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static bool ReadTextOrEmpty(nacre::NativeCall& call, int index, NSString** out) {
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(index, &is_null, &u16)) return false;
  *out = is_null ? @"" : NSStringFromUtf16(u16);
  return true;
}

static bool ReadTextOrNull(nacre::NativeCall& call, int index, NSString** out) {
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(index, &is_null, &u16)) return false;
  *out = is_null ? nil : NSStringFromUtf16(u16);
  return true;
}

static bool ReadFieldTextOrNull(nacre::NativeCall& call, nacre::JsValue opts,
                                const char* key, NSString** out) {
  *out = nil;
  if (!call.IsObjectValue(opts)) return true;
  nacre::JsValue v = call.Field(opts, key);
  std::string desc = call.DescribeValue(v);
  if (desc == "undefined" || desc == "null") return true;
  std::u16string u16;
  if (!call.AsUtf16Value(v, &u16)) return false;
  *out = NSStringFromUtf16(u16);
  return true;
}

// ---- NSRunLoop ----

static void RunLoop_Static_mainRunLoop_Get(nacre::NativeCall& call, void*) {
  call.ReturnOwnedNative("mainRunLoop", {NacreKeep(NSRunLoop.mainRunLoop), "NSRunLoop"});
}

// ---- UIDevice ----

static void Device_Static_currentDevice_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(UIDevice.currentDevice), "UIDevice"});
}

static void Device_identifierForVendor_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "identifierForVendor");
  if (!raw) return;
  UIDevice* device = (__bridge UIDevice*)raw;
  NSUUID* uuid = device.identifierForVendor;
  if (uuid == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnUtf16(Utf16FromNSString(uuid.UUIDString));
}

// ---- UIFeedbackGenerator subclasses ----

static bool ParseImpactFeedbackStyle(NSString* name, UIImpactFeedbackStyle* out) {
  static NSDictionary<NSString*, NSNumber*>* map = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"light": @(UIImpactFeedbackStyleLight),
      @"medium": @(UIImpactFeedbackStyleMedium),
      @"heavy": @(UIImpactFeedbackStyleHeavy),
      @"soft": @(UIImpactFeedbackStyleSoft),
      @"rigid": @(UIImpactFeedbackStyleRigid),
    };
  });
  NSNumber* num = map[name];
  if (num == nil) return false;
  *out = (UIImpactFeedbackStyle)num.integerValue;
  return true;
}

static bool ParseNotificationFeedbackType(NSString* name, UINotificationFeedbackType* out) {
  static NSDictionary<NSString*, NSNumber*>* map = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"success": @(UINotificationFeedbackTypeSuccess),
      @"warning": @(UINotificationFeedbackTypeWarning),
      @"error": @(UINotificationFeedbackTypeError),
    };
  });
  NSNumber* num = map[name];
  if (num == nil) return false;
  *out = (UINotificationFeedbackType)num.integerValue;
  return true;
}

static void ImpactFeedback_Static_feedbackGeneratorWithStyle(nacre::NativeCall& call, void*) {
  std::string style_str;
  if (!call.AsString(0, &style_str)) return;
  NSString* style_ns = @(style_str.c_str());
  UIImpactFeedbackStyle style = UIImpactFeedbackStyleLight;
  if (!ParseImpactFeedbackStyle(style_ns, &style)) {
    call.ThrowTypeError(
        EnumError(@"style", style_ns, @"light, medium, heavy, soft, rigid"));
    return;
  }
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(1) || !call.IsObjectValue(call.Arg(1)) ||
      !call.HasField(1, "forView")) {
    call.ThrowTypeError("feedbackGeneratorWithStyle needs { forView }");
    return;
  }
  nacre::JsValue view_val = call.Field(call.Arg(1), "forView");
  void* view_ptr = nullptr;
  if (!call.AsNativeValue(view_val, "UIView", false, "forView", &view_ptr)) return;
  UIView* view = (__bridge UIView*)view_ptr;
  UIImpactFeedbackGenerator* gen =
      [UIImpactFeedbackGenerator feedbackGeneratorWithStyle:style forView:view];
  call.ReturnNative({NacreKeep(gen), "UIImpactFeedbackGenerator"});
}

static void ImpactFeedback_impactOccurredWithIntensity(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "impactOccurredWithIntensity");
  if (!raw) return;
  UIImpactFeedbackGenerator* gen = (__bridge UIImpactFeedbackGenerator*)raw;
  double intensity = 0.0;
  if (!call.AsDouble(0, "intensity", &intensity)) return;
  if (!(intensity >= 0.0 && intensity <= 1.0)) {
    call.ThrowTypeError("intensity must be a number between 0 and 1");
    return;
  }
  [gen impactOccurredWithIntensity:(CGFloat)intensity];
  call.ReturnUndefined();
}

static void SelectionFeedback_Static_feedbackGeneratorForView(nacre::NativeCall& call, void*) {
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "UIView", false, "feedbackGeneratorForView", &view_ptr)) return;
  UIView* view = (__bridge UIView*)view_ptr;
  UISelectionFeedbackGenerator* gen =
      [UISelectionFeedbackGenerator feedbackGeneratorForView:view];
  call.ReturnNative({NacreKeep(gen), "UISelectionFeedbackGenerator"});
}

static void NotificationFeedback_Static_feedbackGeneratorForView(nacre::NativeCall& call, void*) {
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "UIView", false, "feedbackGeneratorForView", &view_ptr)) return;
  UIView* view = (__bridge UIView*)view_ptr;
  UINotificationFeedbackGenerator* gen =
      [UINotificationFeedbackGenerator feedbackGeneratorForView:view];
  call.ReturnNative({NacreKeep(gen), "UINotificationFeedbackGenerator"});
}

static void NotificationFeedback_notificationOccurred(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "notificationOccurred");
  if (!raw) return;
  UINotificationFeedbackGenerator* gen = (__bridge UINotificationFeedbackGenerator*)raw;
  std::string type_str;
  if (!call.AsString(0, &type_str)) return;
  NSString* type_ns = @(type_str.c_str());
  UINotificationFeedbackType type = UINotificationFeedbackTypeSuccess;
  if (!ParseNotificationFeedbackType(type_ns, &type)) {
    call.ThrowTypeError(
        EnumError(@"notificationOccurred", type_ns, @"success, warning, error"));
    return;
  }
  [gen notificationOccurred:type];
  call.ReturnUndefined();
}

// ---- NSUserDefaults ----

static void UserDefaults_Static_standardUserDefaults_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSUserDefaults.standardUserDefaults), "NSUserDefaults"});
}

static NSString* RequireStorageKey(nacre::NativeCall& call, const char* what) {
  if (call.ArgCount() == 0 || !call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError(std::string(what) + ": key must be a string");
    return nil;
  }
  std::u16string key_u16;
  if (!call.AsUtf16(0, &key_u16)) return nil;
  return NSStringFromUtf16(key_u16);
}

static void UserDefaults_get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "get");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "get");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  id val = [defaults objectForKey:key];
  if (val == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnJson(EncodeJSON(val));
}

static void UserDefaults_set(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "set");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "set");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  if (call.ArgCount() < 2 || call.DescribeValue(call.Arg(1)) == "undefined") {
    call.ThrowTypeError("set: value is undefined; pass null to remove the key");
    return;
  }
  if (call.IsNullOrUndefined(1)) {
    [defaults removeObjectForKey:key];
    call.ReturnUndefined();
    return;
  }
  std::string json;
  if (!call.AsPacked(1, &json)) return;
  id value = DecodeJSON(json);
  if (value == nil || value == NSNull.null ||
      ![NSPropertyListSerialization propertyList:value
                                    isValidForFormat:NSPropertyListBinaryFormat_v1_0]) {
    call.ThrowTypeError([NSString stringWithFormat:
        @"set: value for '%@' is not storable; only strings, finite numbers, "
         "booleans, arrays and plain objects of those", key].UTF8String);
    return;
  }
  [defaults setObject:value forKey:key];
  call.ReturnUndefined();
}

static void UserDefaults_remove(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "remove");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "remove");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  [defaults removeObjectForKey:key];
  call.ReturnUndefined();
}

static void UserDefaults_has(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "has");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "has");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  call.ReturnBool([defaults objectForKey:key] != nil);
}

static void UserDefaults_registerDefaults(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "registerDefaults");
  if (!raw) return;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0) || !call.IsObjectValue(call.Arg(0)) ||
      call.DescribeValue(call.Arg(0)) == "an array") {
    call.ThrowTypeError("registerDefaults: needs a plain object");
    return;
  }
  std::string json;
  if (!call.AsPacked(0, &json)) return;
  id table = DecodeJSON(json);
  if (![table isKindOfClass:NSDictionary.class]) {
    call.ThrowTypeError("registerDefaults: needs an object");
    return;
  }
  for (id k in (NSDictionary*)table) {
    if (![k isKindOfClass:NSString.class]) {
      call.ThrowTypeError("registerDefaults: every key must be a string");
      return;
    }
  }
  if (![NSPropertyListSerialization propertyList:table
                                isValidForFormat:NSPropertyListBinaryFormat_v1_0]) {
    call.ThrowTypeError("registerDefaults: the table contains values that are not storable");
    return;
  }
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  [defaults registerDefaults:(NSDictionary*)table];
  call.ReturnUndefined();
}

static void UserDefaults_stringForKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "stringForKey");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "stringForKey");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  NSString* v = [defaults stringForKey:key];
  if (v == nil) { call.ReturnNull(); return; }
  call.ReturnUtf16(Utf16FromNSString(v));
}

static void UserDefaults_integerForKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "integerForKey");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "integerForKey");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  call.ReturnInt((int64_t)[defaults integerForKey:key]);
}

static void UserDefaults_doubleForKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "doubleForKey");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "doubleForKey");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  call.ReturnNumber([defaults doubleForKey:key]);
}

static void UserDefaults_boolForKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "boolForKey");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "boolForKey");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  call.ReturnBool([defaults boolForKey:key]);
}

static void UserDefaults_arrayForKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "arrayForKey");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "arrayForKey");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  NSArray* v = [defaults arrayForKey:key];
  if (v == nil) { call.ReturnNull(); return; }
  call.ReturnJson(EncodeJSON(v));
}

static void UserDefaults_dictionaryForKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "dictionaryForKey");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "dictionaryForKey");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  NSDictionary* v = [defaults dictionaryForKey:key];
  if (v == nil) { call.ReturnNull(); return; }
  call.ReturnJson(EncodeJSON(v));
}

static void UserDefaults_stringArrayForKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "stringArrayForKey");
  if (!raw) return;
  NSString* key = RequireStorageKey(call, "stringArrayForKey");
  if (key == nil) return;
  NSUserDefaults* defaults = (__bridge NSUserDefaults*)raw;
  NSArray<NSString*>* v = [defaults stringArrayForKey:key];
  if (v == nil) { call.ReturnNull(); return; }
  std::vector<std::string> out;
  out.reserve(v.count);
  for (NSString* s in v) out.push_back(s.UTF8String);
  call.ReturnStringArray(out);
}

// ---- NSBundle ----

static void ReturnNSStringArray(nacre::NativeCall& call, NSArray<NSString*>* arr) {
  std::vector<std::string> out;
  out.reserve(arr.count);
  for (NSString* s in arr) out.push_back(s.UTF8String);
  call.ReturnStringArray(out);
}

static bool ReadStringArrayFieldOrNull(nacre::NativeCall& call, nacre::JsValue opts,
                                      const char* key, const char* what,
                                      bool* has_field, bool* is_null,
                                      NSArray<NSString*>** out) {
  *has_field = false;
  *is_null = false;
  *out = nil;
  if (!call.IsObjectValue(opts)) return true;
  nacre::JsValue v = call.Field(opts, key);
  std::string desc = call.DescribeValue(v);
  if (desc == "undefined") return true;
  *has_field = true;
  if (desc == "null") {
    *is_null = true;
    return true;
  }
  std::vector<std::string> strs;
  if (!call.ReadStringArrayField(opts, key, what, &strs)) return false;
  NSMutableArray<NSString*>* arr = [NSMutableArray arrayWithCapacity:strs.size()];
  for (const std::string& s : strs) [arr addObject:@(s.c_str())];
  *out = arr;
  return true;
}

static void Bundle_Static_mainBundle_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSBundle.mainBundle), "NSBundle"});
}

static void Bundle_Static_bundleWithPath(nacre::NativeCall& call, void*) {
  NSString* path = nil;
  if (!ReadTextOrEmpty(call, 0, &path)) return;
  NSBundle* b = [NSBundle bundleWithPath:path];
  if (b == nil) { call.ReturnNull(); return; }
  call.ReturnNative({NacreKeep(b), "NSBundle"});
}

static void Bundle_Static_bundleWithIdentifier(nacre::NativeCall& call, void*) {
  NSString* ident = nil;
  if (!ReadTextOrEmpty(call, 0, &ident)) return;
  NSBundle* b = [NSBundle bundleWithIdentifier:ident];
  if (b == nil) { call.ReturnNull(); return; }
  call.ReturnNative({NacreKeep(b), "NSBundle"});
}

static void Bundle_Static_preferredLocalizationsFromArray(nacre::NativeCall& call, void*) {
  std::vector<std::string> raw_list;
  if (!call.AsStringArray(0, "preferredLocalizationsFromArray", &raw_list)) return;
  NSMutableArray<NSString*>* list = [NSMutableArray arrayWithCapacity:raw_list.size()];
  for (const std::string& s : raw_list) [list addObject:@(s.c_str())];

  bool has_prefs = false;
  bool prefs_null = false;
  NSArray<NSString*>* prefs = nil;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    if (!ReadStringArrayFieldOrNull(call, call.Arg(1), "forPreferences", "forPreferences",
                                    &has_prefs, &prefs_null, &prefs)) {
      return;
    }
  }
  NSArray<NSString*>* res =
      has_prefs ? [NSBundle preferredLocalizationsFromArray:list forPreferences:prefs]
                : [NSBundle preferredLocalizationsFromArray:list];
  ReturnNSStringArray(call, res);
}

static void Bundle_infoDictionary_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "infoDictionary");
  if (!raw) return;
  NSBundle* b = (__bridge NSBundle*)raw;
  NSDictionary* dict = b.infoDictionary;
  if (dict == nil) { call.ReturnNull(); return; }
  call.ReturnJson(EncodeJSON(dict));
}

static void Bundle_localizedInfoDictionary_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "localizedInfoDictionary");
  if (!raw) return;
  NSBundle* b = (__bridge NSBundle*)raw;
  NSDictionary* dict = b.localizedInfoDictionary;
  if (dict == nil) { call.ReturnNull(); return; }
  call.ReturnJson(EncodeJSON(dict));
}

static void Bundle_localizations_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "localizations");
  if (!raw) return;
  NSBundle* b = (__bridge NSBundle*)raw;
  ReturnNSStringArray(call, b.localizations);
}

static void Bundle_preferredLocalizations_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "preferredLocalizations");
  if (!raw) return;
  NSBundle* b = (__bridge NSBundle*)raw;
  ReturnNSStringArray(call, b.preferredLocalizations);
}

static void Bundle_objectForInfoDictionaryKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "objectForInfoDictionaryKey");
  if (!raw) return;
  NSString* key = nil;
  if (!ReadTextOrEmpty(call, 0, &key)) return;
  NSBundle* b = (__bridge NSBundle*)raw;
  id val = [b objectForInfoDictionaryKey:key];
  if (val == nil) { call.ReturnNull(); return; }
  call.ReturnJson(EncodeJSON(val));
}

static void Bundle_pathForResource(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "pathForResource");
  if (!raw) return;
  NSBundle* b = (__bridge NSBundle*)raw;
  NSString* name = nil;
  if (!ReadTextOrNull(call, 0, &name)) return;
  NSString* ofType = nil;
  NSString* inDir = nil;
  NSString* forLoc = nil;
  bool hasDir = false;
  bool hasLoc = false;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    nacre::JsValue opts = call.Arg(1);
    if (!ReadFieldTextOrNull(call, opts, "ofType", &ofType)) return;
    if (call.IsObjectValue(opts)) {
      hasDir = call.DescribeValue(call.Field(opts, "inDirectory")) != "undefined";
      hasLoc = call.DescribeValue(call.Field(opts, "forLocalization")) != "undefined";
    }
    if (!ReadFieldTextOrNull(call, opts, "inDirectory", &inDir)) return;
    if (!ReadFieldTextOrNull(call, opts, "forLocalization", &forLoc)) return;
  }
  NSString* path = nil;
  if (hasLoc) {
    path = [b pathForResource:name ofType:ofType inDirectory:inDir forLocalization:forLoc];
  } else if (hasDir) {
    path = [b pathForResource:name ofType:ofType inDirectory:inDir];
  } else {
    path = [b pathForResource:name ofType:ofType];
  }
  if (path == nil) { call.ReturnNull(); return; }
  call.ReturnUtf16(Utf16FromNSString(path));
}

static void Bundle_pathsForResourcesOfType(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "pathsForResourcesOfType");
  if (!raw) return;
  NSBundle* b = (__bridge NSBundle*)raw;
  NSString* ext = nil;
  if (!ReadTextOrNull(call, 0, &ext)) return;
  NSString* inDir = nil;
  NSString* forLoc = nil;
  bool hasLoc = false;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    nacre::JsValue opts = call.Arg(1);
    if (call.IsObjectValue(opts)) {
      hasLoc = call.DescribeValue(call.Field(opts, "forLocalization")) != "undefined";
    }
    if (!ReadFieldTextOrNull(call, opts, "inDirectory", &inDir)) return;
    if (!ReadFieldTextOrNull(call, opts, "forLocalization", &forLoc)) return;
  }
  NSArray<NSString*>* paths =
      hasLoc ? [b pathsForResourcesOfType:ext inDirectory:inDir forLocalization:forLoc]
             : [b pathsForResourcesOfType:ext inDirectory:inDir];
  ReturnNSStringArray(call, paths);
}

static void Bundle_localizedStringForKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "localizedStringForKey");
  if (!raw) return;
  NSBundle* b = (__bridge NSBundle*)raw;
  NSString* key = nil;
  if (!ReadTextOrEmpty(call, 0, &key)) return;
  NSString* value = nil;
  NSString* table = nil;
  bool hasLocs = false;
  bool locsNull = false;
  NSArray<NSString*>* locs = nil;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    nacre::JsValue opts = call.Arg(1);
    if (!ReadFieldTextOrNull(call, opts, "value", &value)) return;
    if (!ReadFieldTextOrNull(call, opts, "table", &table)) return;
    if (!ReadStringArrayFieldOrNull(call, opts, "localizations", "localizations",
                                    &hasLocs, &locsNull, &locs)) {
      return;
    }
    if (locsNull) {
      call.ThrowTypeError("localizations needs an array of strings");
      return;
    }
  }
  NSString* res = nil;
  if (hasLocs) {
    if (@available(iOS 18.4, *)) {
      res = [b localizedStringForKey:key value:value table:table localizations:locs];
    } else {
      NSArray<NSString*>* matched = [NSBundle preferredLocalizationsFromArray:b.localizations forPreferences:locs];
      NSString* lproj = matched.firstObject ? [b pathForResource:matched.firstObject ofType:@"lproj"] : nil;
      NSBundle* sub = lproj ? [NSBundle bundleWithPath:lproj] : nil;
      res = sub ? [sub localizedStringForKey:key value:value table:table]
                : [b localizedStringForKey:key value:value table:table];
    }
  } else {
    res = [b localizedStringForKey:key value:value table:table];
  }
  call.ReturnUtf16(Utf16FromNSString(res));
}

static void Bundle_localizedAttributedStringForKey(nacre::NativeCall& call, void*) {
  auto* raw = RequireDeviceEnvSelf(call, "localizedAttributedStringForKey");
  if (!raw) return;
  NSBundle* b = (__bridge NSBundle*)raw;
  NSString* key = nil;
  if (!ReadTextOrEmpty(call, 0, &key)) return;
  NSString* value = nil;
  NSString* table = nil;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    nacre::JsValue opts = call.Arg(1);
    if (!ReadFieldTextOrNull(call, opts, "value", &value)) return;
    if (!ReadFieldTextOrNull(call, opts, "table", &table)) return;
  }
  NSAttributedString* text =
      [b localizedAttributedStringForKey:key value:value table:table];
  call.ReturnNative({NacreKeep(text), "NSAttributedString"});
}

// ---- NSLocale ----

void NacreDeviceEnv_NSLocale_Ctor(nacre::NativeCall& call, void*) {
  NSString* ident = nil;
  if (!ReadTextOrEmpty(call, 0, &ident)) return;
  NSLocale* locale = [[NSLocale alloc] initWithLocaleIdentifier:ident];
  call.BindSelf({NacreKeep(locale), "NSLocale"});
}

static void Locale_Static_localeWithLocaleIdentifier(nacre::NativeCall& call, void*) {
  NSString* ident = nil;
  if (!ReadTextOrEmpty(call, 0, &ident)) return;
  call.ReturnNative({NacreKeep([NSLocale localeWithLocaleIdentifier:ident]), "NSLocale"});
}

static void Locale_Static_preferredLanguages_Get(nacre::NativeCall& call, void*) {
  ReturnNSStringArray(call, NSLocale.preferredLanguages);
}
static void Locale_Static_currentLocale_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSLocale.currentLocale), "NSLocale"});
}
static void Locale_Static_autoupdatingCurrentLocale_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSLocale.autoupdatingCurrentLocale), "NSLocale"});
}
static void Locale_Static_systemLocale_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(NSLocale.systemLocale), "NSLocale"});
}
static void Locale_Static_availableLocaleIdentifiers_Get(nacre::NativeCall& call, void*) {
  ReturnNSStringArray(call, NSLocale.availableLocaleIdentifiers);
}
static void Locale_Static_ISOLanguageCodes_Get(nacre::NativeCall& call, void*) {
  ReturnNSStringArray(call, NSLocale.ISOLanguageCodes);
}
static void Locale_Static_ISOCountryCodes_Get(nacre::NativeCall& call, void*) {
  ReturnNSStringArray(call, NSLocale.ISOCountryCodes);
}
static void Locale_Static_ISOCurrencyCodes_Get(nacre::NativeCall& call, void*) {
  ReturnNSStringArray(call, NSLocale.ISOCurrencyCodes);
}
static void Locale_Static_commonISOCurrencyCodes_Get(nacre::NativeCall& call, void*) {
  ReturnNSStringArray(call, NSLocale.commonISOCurrencyCodes);
}

static void Locale_Static_canonicalLocaleIdentifierFromString(nacre::NativeCall& call, void*) {
  NSString* s = nil;
  if (!ReadTextOrEmpty(call, 0, &s)) return;
  call.ReturnUtf16(Utf16FromNSString([NSLocale canonicalLocaleIdentifierFromString:s]));
}

static void Locale_Static_canonicalLanguageIdentifierFromString(nacre::NativeCall& call, void*) {
  NSString* s = nil;
  if (!ReadTextOrEmpty(call, 0, &s)) return;
  call.ReturnUtf16(Utf16FromNSString([NSLocale canonicalLanguageIdentifierFromString:s]));
}

static const char* NameForDirection(NSLocaleLanguageDirection dir) {
  switch (dir) {
    case NSLocaleLanguageDirectionUnknown: return "unknown";
    case NSLocaleLanguageDirectionLeftToRight: return "leftToRight";
    case NSLocaleLanguageDirectionRightToLeft: return "rightToLeft";
    case NSLocaleLanguageDirectionTopToBottom: return "topToBottom";
    case NSLocaleLanguageDirectionBottomToTop: return "bottomToTop";
  }
  return "unknown";
}

static void Locale_Static_characterDirectionForLanguage(nacre::NativeCall& call, void*) {
  NSString* s = nil;
  if (!ReadTextOrEmpty(call, 0, &s)) return;
  call.ReturnString(NameForDirection([NSLocale characterDirectionForLanguage:s]));
}

static void Locale_Static_lineDirectionForLanguage(nacre::NativeCall& call, void*) {
  NSString* s = nil;
  if (!ReadTextOrEmpty(call, 0, &s)) return;
  call.ReturnString(NameForDirection([NSLocale lineDirectionForLanguage:s]));
}

}  // namespace nacre_bridge

@interface NacreDeviceEnvBridgeRegistration : NSObject
@end
@implementation NacreDeviceEnvBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSRunLoop",
      {},
      {},
      {{"mainRunLoop", RunLoop_Static_mainRunLoop_Get, nullptr, nullptr}},
      {});
  NacreExtendNativeClass(
      "UIDevice",
      {{"identifierForVendor", Device_identifierForVendor_Get, nullptr, nullptr}},
      {},
      {{"currentDevice", Device_Static_currentDevice_Get, nullptr, nullptr}},
      {});
  NacreExtendNativeClass(
      "UIImpactFeedbackGenerator",
      {},
      {{"impactOccurredWithIntensity", ImpactFeedback_impactOccurredWithIntensity, nullptr}},
      {},
      {{"feedbackGeneratorWithStyle", ImpactFeedback_Static_feedbackGeneratorWithStyle, nullptr}});
  NacreExtendNativeClass(
      "UISelectionFeedbackGenerator",
      {},
      {},
      {},
      {{"feedbackGeneratorForView", SelectionFeedback_Static_feedbackGeneratorForView, nullptr}});
  NacreExtendNativeClass(
      "UINotificationFeedbackGenerator",
      {},
      {{"notificationOccurred", NotificationFeedback_notificationOccurred, nullptr}},
      {},
      {{"feedbackGeneratorForView", NotificationFeedback_Static_feedbackGeneratorForView, nullptr}});
  NacreExtendNativeClass(
      "NSUserDefaults",
      {},
      {
          {"get", UserDefaults_get, nullptr},
          {"set", UserDefaults_set, nullptr},
          {"remove", UserDefaults_remove, nullptr},
          {"has", UserDefaults_has, nullptr},
          {"registerDefaults", UserDefaults_registerDefaults, nullptr},
          {"stringForKey", UserDefaults_stringForKey, nullptr},
          {"integerForKey", UserDefaults_integerForKey, nullptr},
          {"doubleForKey", UserDefaults_doubleForKey, nullptr},
          {"boolForKey", UserDefaults_boolForKey, nullptr},
          {"arrayForKey", UserDefaults_arrayForKey, nullptr},
          {"dictionaryForKey", UserDefaults_dictionaryForKey, nullptr},
          {"stringArrayForKey", UserDefaults_stringArrayForKey, nullptr},
      },
      {{"standardUserDefaults", UserDefaults_Static_standardUserDefaults_Get, nullptr, nullptr}},
      {});
  NacreExtendNativeClass(
      "NSBundle",
      {
          {"infoDictionary", Bundle_infoDictionary_Get, nullptr, nullptr},
          {"localizedInfoDictionary", Bundle_localizedInfoDictionary_Get, nullptr, nullptr},
          {"localizations", Bundle_localizations_Get, nullptr, nullptr},
          {"preferredLocalizations", Bundle_preferredLocalizations_Get, nullptr, nullptr},
      },
      {
          {"objectForInfoDictionaryKey", Bundle_objectForInfoDictionaryKey, nullptr},
          {"pathForResource", Bundle_pathForResource, nullptr},
          {"pathsForResourcesOfType", Bundle_pathsForResourcesOfType, nullptr},
          {"localizedStringForKey", Bundle_localizedStringForKey, nullptr},
          {"localizedAttributedStringForKey", Bundle_localizedAttributedStringForKey, nullptr},
      },
      {{"mainBundle", Bundle_Static_mainBundle_Get, nullptr, nullptr}},
      {
          {"bundleWithPath", Bundle_Static_bundleWithPath, nullptr},
          {"bundleWithIdentifier", Bundle_Static_bundleWithIdentifier, nullptr},
          {"preferredLocalizationsFromArray", Bundle_Static_preferredLocalizationsFromArray, nullptr},
      });
  NacreExtendNativeClass(
      "NSLocale",
      {},
      {},
      {
          {"preferredLanguages", Locale_Static_preferredLanguages_Get, nullptr, nullptr},
          {"currentLocale", Locale_Static_currentLocale_Get, nullptr, nullptr},
          {"autoupdatingCurrentLocale", Locale_Static_autoupdatingCurrentLocale_Get, nullptr, nullptr},
          {"systemLocale", Locale_Static_systemLocale_Get, nullptr, nullptr},
          {"availableLocaleIdentifiers", Locale_Static_availableLocaleIdentifiers_Get, nullptr, nullptr},
          {"ISOLanguageCodes", Locale_Static_ISOLanguageCodes_Get, nullptr, nullptr},
          {"ISOCountryCodes", Locale_Static_ISOCountryCodes_Get, nullptr, nullptr},
          {"ISOCurrencyCodes", Locale_Static_ISOCurrencyCodes_Get, nullptr, nullptr},
          {"commonISOCurrencyCodes", Locale_Static_commonISOCurrencyCodes_Get, nullptr, nullptr},
      },
      {
          {"localeWithLocaleIdentifier", Locale_Static_localeWithLocaleIdentifier, nullptr},
          {"canonicalLocaleIdentifierFromString", Locale_Static_canonicalLocaleIdentifierFromString, nullptr},
          {"canonicalLanguageIdentifierFromString", Locale_Static_canonicalLanguageIdentifierFromString, nullptr},
          {"characterDirectionForLanguage", Locale_Static_characterDirectionForLanguage, nullptr},
          {"lineDirectionForLanguage", Locale_Static_lineDirectionForLanguage, nullptr},
      });
}
@end
