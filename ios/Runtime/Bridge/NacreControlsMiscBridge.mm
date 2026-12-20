// Handwritten C++ native extensions for controls-misc:
//   - UIProgressView mutually exclusive tintColor / image pairs
//   - UISwitch.setOn
//   - UISlider float clamping, setValue, per-state images, thumbRectForBounds
//   - UIStepper.stepValue (> 0 guard)
//   - UISegmentedControl custom ctor, selectedSegmentIndex bounds check, segment methods
//   - UIPageControl non-negative numberOfPages, per-page images, sizeForNumberOfPages
//   - UIDatePicker Date properties/methods, wheels-only mode/style checks, countdown/minute guards
#import "NacreBridge.h"

#include <cfloat>
#include <cmath>
#include <string>
#include <vector>

namespace nacre_bridge {

static void* RequireMiscSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static float ClampFloat(double d) {
  if (d > FLT_MAX) return FLT_MAX;
  if (d < -FLT_MAX) return -FLT_MAX;
  return (float)d;
}

static bool ReadAnimatedOption(nacre::NativeCall& call, int index) {
  if (index >= call.ArgCount() || call.IsNullOrUndefined(index)) return false;
  bool animated = false;
  if (!call.ReadBoolField(call.Arg(index), "animated", false, &animated)) return false;
  return animated;
}

static bool HasAnimatedOption(nacre::NativeCall& call, int index, bool* out_animated) {
  *out_animated = false;
  if (index >= call.ArgCount() || call.IsNullOrUndefined(index)) return true;
  return call.ReadBoolField(call.Arg(index), "animated", false, out_animated);
}

static bool ReadRequiredIntOption(nacre::NativeCall& call, int opts_index, const char* key,
                                  const char* what, NSInteger* out) {
  if (opts_index >= call.ArgCount() || call.IsNullOrUndefined(opts_index) ||
      !call.IsObjectValue(call.Arg(opts_index)) || !call.HasField(opts_index, key)) {
    call.ThrowTypeError(std::string(what) + " needs { " + key + " }");
    return false;
  }
  double val = 0.0;
  if (!call.ReadDoubleField(call.Arg(opts_index), key, key, &val)) return false;
  *out = (NSInteger)std::trunc(val);
  return true;
}

static bool CheckNonNegativeCount(nacre::NativeCall& call, int64_t val, const char* what,
                                  NSInteger* out) {
  if (val < 0) {
    call.ThrowTypeError(std::string(what) + " must be a non-negative integer, got " +
                        std::to_string(val));
    return false;
  }
  *out = (NSInteger)val;
  return true;
}

static bool CheckIndexInRange(nacre::NativeCall& call, int64_t idx, NSInteger count,
                              const char* what, const char* noun, NSInteger* out) {
  if (idx < 0 || idx >= count) {
    if (count == 0) {
      call.ThrowTypeError(std::string(what) + ": " + noun + " " + std::to_string(idx) +
                          " is out of range; there are none");
    } else {
      call.ThrowTypeError(std::string(what) + ": " + noun + " " + std::to_string(idx) +
                          " is out of range; expected 0 to " + std::to_string(count - 1));
    }
    return false;
  }
  *out = (NSInteger)idx;
  return true;
}

static bool ReadForStateOptionMisc(nacre::NativeCall& call, int opts_index, const char* what,
                                   UIControlState* outState, std::string* outKey) {
  if (opts_index >= call.ArgCount() || !call.HasField(opts_index, "forState")) {
    call.ThrowTypeError(std::string(what) + " needs { forState }");
    return false;
  }
  std::vector<std::string> names;
  if (!call.ReadStringArrayField(call.Arg(opts_index), "forState", what, &names)) return false;
  NSMutableArray<NSString*>* arr = [NSMutableArray arrayWithCapacity:names.size()];
  std::string joined;
  for (size_t i = 0; i < names.size(); ++i) {
    [arr addObject:@(names[i].c_str())];
    if (i > 0) joined += '|';
    joined += names[i];
  }
  id bad = nil;
  if (!ControlStateArgFromNames(arr, outState, &bad)) {
    std::string err = bad != nil
        ? EnumError(@(what), bad, NamesForControlStateArg())
        : [NSString stringWithFormat:@"%@ needs an array of state names; expected any of: %@",
                                     @(what), NamesForControlStateArg()].UTF8String;
    call.ThrowTypeError(err);
    return false;
  }
  *outKey = std::move(joined);
  return true;
}

static bool ReadSingleStateArgMisc(nacre::NativeCall& call, int index, const char* what,
                                   UIControlState* outState, std::string* outKey) {
  std::string state_name;
  if (!call.AsString(index, &state_name)) return false;
  NSString* state_ns = @(state_name.c_str());
  UIControlState state = UIControlStateNormal;
  id bad = nil;
  if (!ControlStateArgFromNames(@[state_ns], &state, &bad)) {
    call.ThrowTypeError(EnumError(@(what), bad ?: state_ns, NamesForControlStateArg()));
    return false;
  }
  *outState = state;
  *outKey = std::move(state_name);
  return true;
}

static bool ReadRectFields(nacre::NativeCall& call, nacre::JsValue obj, const char* what,
                           CGRect* out) {
  double x = 0.0, y = 0.0, width = 0.0, height = 0.0;
  std::string label(what);
  if (!call.ReadDoubleField(obj, "x", (label + ".x").c_str(), &x)) return false;
  if (!call.ReadDoubleField(obj, "y", (label + ".y").c_str(), &y)) return false;
  if (!call.ReadDoubleField(obj, "width", (label + ".width").c_str(), &width)) return false;
  if (!call.ReadDoubleField(obj, "height", (label + ".height").c_str(), &height)) return false;
  *out = CGRectMake(x, y, width, height);
  return true;
}

// ---- UIProgressView ----

static void Progress_setProgress(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setProgress");
  if (!raw) return;
  UIProgressView* pv = (__bridge UIProgressView*)raw;
  double progress = 0.0;
  if (!call.AsDouble(0, "progress", &progress)) return;
  bool animated = false;
  if (!HasAnimatedOption(call, 1, &animated)) return;
  [pv setProgress:ClampFloat(progress) animated:animated];
  call.ReturnUndefined();
}

static void Progress_progressTintColor_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "progressTintColor");
  if (!raw) return;
  UIColor* c = ((__bridge UIProgressView*)raw).progressTintColor;
  call.ReturnOwnedNative("progressTintColor", {NacreKeep(c), "UIColor"});
}

static void Progress_progressTintColor_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "progressTintColor");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIColor", true, "progressTintColor", &ptr)) return;
  UIProgressView* pv = (__bridge UIProgressView*)raw;
  UIColor* c = (__bridge UIColor*)ptr;
  pv.progressTintColor = c;
  call.Own("progressTintColor", call.Arg(0));
  if (c != nil) call.Own("progressImage", {nullptr});
}

static void Progress_trackTintColor_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "trackTintColor");
  if (!raw) return;
  UIColor* c = ((__bridge UIProgressView*)raw).trackTintColor;
  call.ReturnOwnedNative("trackTintColor", {NacreKeep(c), "UIColor"});
}

static void Progress_trackTintColor_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "trackTintColor");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIColor", true, "trackTintColor", &ptr)) return;
  UIProgressView* pv = (__bridge UIProgressView*)raw;
  UIColor* c = (__bridge UIColor*)ptr;
  pv.trackTintColor = c;
  call.Own("trackTintColor", call.Arg(0));
  if (c != nil) call.Own("trackImage", {nullptr});
}

static void Progress_progressImage_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "progressImage");
  if (!raw) return;
  UIImage* img = ((__bridge UIProgressView*)raw).progressImage;
  call.ReturnOwnedNative("progressImage", {NacreKeep(img), "UIImage"});
}

static void Progress_progressImage_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "progressImage");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIImage", true, "progressImage", &ptr)) return;
  UIProgressView* pv = (__bridge UIProgressView*)raw;
  UIImage* img = (__bridge UIImage*)ptr;
  pv.progressImage = img;
  call.Own("progressImage", call.Arg(0));
  if (img != nil) call.Own("progressTintColor", {nullptr});
}

static void Progress_trackImage_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "trackImage");
  if (!raw) return;
  UIImage* img = ((__bridge UIProgressView*)raw).trackImage;
  call.ReturnOwnedNative("trackImage", {NacreKeep(img), "UIImage"});
}

static void Progress_trackImage_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "trackImage");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIImage", true, "trackImage", &ptr)) return;
  UIProgressView* pv = (__bridge UIProgressView*)raw;
  UIImage* img = (__bridge UIImage*)ptr;
  pv.trackImage = img;
  call.Own("trackImage", call.Arg(0));
  if (img != nil) call.Own("trackTintColor", {nullptr});
}

// ---- UISwitch ----

static void Switch_setOn(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setOn");
  if (!raw) return;
  bool on = false;
  if (!call.AsBool(0, &on)) return;
  bool animated = false;
  if (!HasAnimatedOption(call, 1, &animated)) return;
  [(__bridge UISwitch*)raw setOn:on animated:animated];
  call.ReturnUndefined();
}

// ---- UISlider ----

static void Slider_value_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "value");
  if (!raw) return;
  call.ReturnNumber(((__bridge UISlider*)raw).value);
}
static void Slider_value_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "value");
  if (!raw) return;
  double v = 0.0;
  if (!call.AsDouble(0, "value", &v)) return;
  ((__bridge UISlider*)raw).value = ClampFloat(v);
}

static void Slider_minimumValue_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "minimumValue");
  if (!raw) return;
  call.ReturnNumber(((__bridge UISlider*)raw).minimumValue);
}
static void Slider_minimumValue_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "minimumValue");
  if (!raw) return;
  double v = 0.0;
  if (!call.AsDouble(0, "minimumValue", &v)) return;
  ((__bridge UISlider*)raw).minimumValue = ClampFloat(v);
}

static void Slider_maximumValue_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "maximumValue");
  if (!raw) return;
  call.ReturnNumber(((__bridge UISlider*)raw).maximumValue);
}
static void Slider_maximumValue_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "maximumValue");
  if (!raw) return;
  double v = 0.0;
  if (!call.AsDouble(0, "maximumValue", &v)) return;
  ((__bridge UISlider*)raw).maximumValue = ClampFloat(v);
}

static void Slider_setValue(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setValue");
  if (!raw) return;
  double v = 0.0;
  if (!call.AsDouble(0, "setValue", &v)) return;
  bool animated = false;
  if (!HasAnimatedOption(call, 1, &animated)) return;
  [(__bridge UISlider*)raw setValue:ClampFloat(v) animated:animated];
  call.ReturnUndefined();
}

static void Slider_setThumbImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setThumbImage");
  if (!raw) return;
  UIControlState state = UIControlStateNormal;
  std::string key;
  if (!ReadForStateOptionMisc(call, 1, "setThumbImage", &state, &key)) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIImage", true, "setThumbImage", &ptr)) return;
  [(__bridge UISlider*)raw setThumbImage:(__bridge UIImage*)ptr forState:state];
  call.Own(("thumbImage:" + key).c_str(), call.Arg(0));
  call.ReturnUndefined();
}

static void Slider_setMinimumTrackImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setMinimumTrackImage");
  if (!raw) return;
  UIControlState state = UIControlStateNormal;
  std::string key;
  if (!ReadForStateOptionMisc(call, 1, "setMinimumTrackImage", &state, &key)) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIImage", true, "setMinimumTrackImage", &ptr)) return;
  [(__bridge UISlider*)raw setMinimumTrackImage:(__bridge UIImage*)ptr forState:state];
  call.Own(("minimumTrackImage:" + key).c_str(), call.Arg(0));
  call.ReturnUndefined();
}

static void Slider_setMaximumTrackImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setMaximumTrackImage");
  if (!raw) return;
  UIControlState state = UIControlStateNormal;
  std::string key;
  if (!ReadForStateOptionMisc(call, 1, "setMaximumTrackImage", &state, &key)) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIImage", true, "setMaximumTrackImage", &ptr)) return;
  [(__bridge UISlider*)raw setMaximumTrackImage:(__bridge UIImage*)ptr forState:state];
  call.Own(("maximumTrackImage:" + key).c_str(), call.Arg(0));
  call.ReturnUndefined();
}

static void Slider_thumbImageForState(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "thumbImageForState");
  if (!raw) return;
  UIControlState state = UIControlStateNormal;
  std::string key;
  if (!ReadSingleStateArgMisc(call, 0, "state", &state, &key)) return;
  UIImage* img = [(__bridge UISlider*)raw thumbImageForState:state];
  call.ReturnOwnedNative(("thumbImage:" + key).c_str(), {NacreKeep(img), "UIImage"});
}

static void Slider_minimumTrackImageForState(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "minimumTrackImageForState");
  if (!raw) return;
  UIControlState state = UIControlStateNormal;
  std::string key;
  if (!ReadSingleStateArgMisc(call, 0, "state", &state, &key)) return;
  UIImage* img = [(__bridge UISlider*)raw minimumTrackImageForState:state];
  call.ReturnOwnedNative(("minimumTrackImage:" + key).c_str(), {NacreKeep(img), "UIImage"});
}

static void Slider_maximumTrackImageForState(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "maximumTrackImageForState");
  if (!raw) return;
  UIControlState state = UIControlStateNormal;
  std::string key;
  if (!ReadSingleStateArgMisc(call, 0, "state", &state, &key)) return;
  UIImage* img = [(__bridge UISlider*)raw maximumTrackImageForState:state];
  call.ReturnOwnedNative(("maximumTrackImage:" + key).c_str(), {NacreKeep(img), "UIImage"});
}

static void Slider_thumbRectForBounds(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "thumbRectForBounds");
  if (!raw) return;
  CGRect bounds = CGRectZero;
  if (!ReadRectFields(call, call.Arg(0), "thumbRectForBounds", &bounds)) return;
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(1) || !call.IsObjectValue(call.Arg(1)) ||
      !call.HasField(1, "trackRect") || !call.HasField(1, "value")) {
    call.ThrowTypeError("thumbRectForBounds needs { trackRect, value }");
    return;
  }
  CGRect trackRect = CGRectZero;
  if (!ReadRectFields(call, call.Field(call.Arg(1), "trackRect"), "trackRect", &trackRect)) return;
  double val = 0.0;
  if (!call.ReadDoubleField(call.Arg(1), "value", "value", &val)) return;
  CGRect r = [(__bridge UISlider*)raw thumbRectForBounds:bounds trackRect:trackRect value:ClampFloat(val)];
  double fields[] = {r.origin.x, r.origin.y, r.size.width, r.size.height};
  call.ReturnStruct("CGRect", fields, 4);
}

// ---- UIStepper ----

static void Stepper_stepValue_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "stepValue");
  if (!raw) return;
  call.ReturnNumber(((__bridge UIStepper*)raw).stepValue);
}

static void Stepper_stepValue_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "stepValue");
  if (!raw) return;
  double step = 0.0;
  if (!call.AsDouble(0, "stepValue", &step)) return;
  if (step <= 0.0) {
    call.ThrowTypeError("stepValue must be greater than 0, got " +
                        call.DescribeValue(call.Arg(0)));
    return;
  }
  ((__bridge UIStepper*)raw).stepValue = step;
}

// ---- UISegmentedControl ----

void NacreControlsMisc_UISegmentedControl_Ctor(nacre::NativeCall& call, void*) {
  NSMutableArray* items = [NSMutableArray array];
  std::vector<nacre::JsValue> owned_images;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    bool is_null = false;
    std::vector<nacre::JsValue> js_items;
    if (!call.AsJsArray(0, "new UISegmentedControl", true, &is_null, &js_items)) return;
    for (size_t i = 0; i < js_items.size(); ++i) {
      nacre::JsValue elem = js_items[i];
      if (call.IsStringValue(elem) || call.IsNumberValue(elem) || call.IsBoolValue(elem)) {
        std::u16string u16;
        if (!call.AsUtf16Value(elem, &u16)) return;
        [items addObject:NSStringFromUtf16(u16)];
      } else {
        void* img_ptr = nullptr;
        std::string label = "new UISegmentedControl: items[" + std::to_string(i) + "]";
        if (!call.AsNativeValue(elem, "UIImage", false, nullptr, &img_ptr)) {
          call.ThrowTypeError(label + " must be a string or a UIImage, got " +
                              call.DescribeValue(elem));
          return;
        }
        [items addObject:(__bridge UIImage*)img_ptr];
        owned_images.push_back(elem);
      }
    }
  }
  UISegmentedControl* seg = [[UISegmentedControl alloc] initWithItems:items];
  call.BindSelf({NacreKeep(seg), "UISegmentedControl"});
  for (nacre::JsValue img_val : owned_images) call.OwnOne("segmentImages", img_val);
}

static void Segmented_selectedSegmentIndex_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "selectedSegmentIndex");
  if (!raw) return;
  NSInteger idx = ((__bridge UISegmentedControl*)raw).selectedSegmentIndex;
  call.ReturnInt((int64_t)(idx < 0 ? -1 : idx));
}

static void Segmented_selectedSegmentIndex_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "selectedSegmentIndex");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  int64_t idx = 0;
  if (!call.AsInt64(0, "selectedSegmentIndex", &idx)) return;
  NSInteger count = (NSInteger)seg.numberOfSegments;
  if (idx < -1 || idx >= count) {
    if (count == 0) {
      call.ThrowTypeError("selectedSegmentIndex " + std::to_string(idx) +
                          " is out of range; there are no segments, so only -1 (none selected) is allowed");
    } else {
      call.ThrowTypeError("selectedSegmentIndex " + std::to_string(idx) +
                          " is out of range; expected 0 to " + std::to_string(count - 1) +
                          ", or -1 for none selected");
    }
    return;
  }
  seg.selectedSegmentIndex = (NSInteger)idx;
}

static void Segmented_insertSegmentWithTitle(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "insertSegmentWithTitle");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  bool title_null = false;
  std::u16string title_u16;
  if (!call.AsUtf16OrNull(0, &title_null, &title_u16)) return;
  NSInteger raw_idx = 0;
  if (!ReadRequiredIntOption(call, 1, "atIndex", "insertSegmentWithTitle", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckNonNegativeCount(call, (int64_t)raw_idx, "atIndex", &idx)) return;
  bool animated = ReadAnimatedOption(call, 1);
  [seg insertSegmentWithTitle:(title_null ? nil : NSStringFromUtf16(title_u16))
                      atIndex:(NSUInteger)idx
                     animated:animated];
  call.ReturnUndefined();
}

static void Segmented_insertSegmentWithImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "insertSegmentWithImage");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  NSInteger raw_idx = 0;
  if (!ReadRequiredIntOption(call, 1, "atIndex", "insertSegmentWithImage", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckNonNegativeCount(call, (int64_t)raw_idx, "atIndex", &idx)) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIImage", true, "insertSegmentWithImage", &ptr)) return;
  bool animated = ReadAnimatedOption(call, 1);
  [seg insertSegmentWithImage:(__bridge UIImage*)ptr atIndex:(NSUInteger)idx animated:animated];
  if (ptr != nullptr) call.OwnOne("segmentImages", call.Arg(0));
  call.ReturnUndefined();
}

static void Segmented_removeSegmentAtIndex(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "removeSegmentAtIndex");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  int64_t raw_idx = 0;
  if (!call.AsInt64(0, "removeSegmentAtIndex", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, raw_idx, (NSInteger)seg.numberOfSegments,
                         "removeSegmentAtIndex", "segment", &idx)) {
    return;
  }
  bool animated = false;
  if (!HasAnimatedOption(call, 1, &animated)) return;
  [seg removeSegmentAtIndex:(NSUInteger)idx animated:animated];
  call.ReturnUndefined();
}

static void Segmented_removeAllSegments(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "removeAllSegments");
  if (!raw) return;
  [(__bridge UISegmentedControl*)raw removeAllSegments];
  call.OwnAll("segmentImages", {});
  call.ReturnUndefined();
}

static void Segmented_setTitle(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setTitle");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  bool title_null = false;
  std::u16string title_u16;
  if (!call.AsUtf16OrNull(0, &title_null, &title_u16)) return;
  NSInteger raw_idx = 0;
  if (!ReadRequiredIntOption(call, 1, "forSegmentAtIndex", "setTitle", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, (int64_t)raw_idx, (NSInteger)seg.numberOfSegments,
                         "setTitle", "segment", &idx)) {
    return;
  }
  [seg setTitle:(title_null ? nil : NSStringFromUtf16(title_u16))
      forSegmentAtIndex:(NSUInteger)idx];
  call.ReturnUndefined();
}

static void Segmented_titleForSegmentAtIndex(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "titleForSegmentAtIndex");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  int64_t raw_idx = 0;
  if (!call.AsInt64(0, "titleForSegmentAtIndex", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, raw_idx, (NSInteger)seg.numberOfSegments,
                         "titleForSegmentAtIndex", "segment", &idx)) {
    return;
  }
  NSString* t = [seg titleForSegmentAtIndex:(NSUInteger)idx];
  if (t == nil) { call.ReturnNull(); return; }
  call.ReturnUtf16(Utf16FromNSString(t));
}

static void Segmented_setImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setImage");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  NSInteger raw_idx = 0;
  if (!ReadRequiredIntOption(call, 1, "forSegmentAtIndex", "setImage", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, (int64_t)raw_idx, (NSInteger)seg.numberOfSegments,
                         "setImage", "segment", &idx)) {
    return;
  }
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIImage", true, "setImage", &ptr)) return;
  [seg setImage:(__bridge UIImage*)ptr forSegmentAtIndex:(NSUInteger)idx];
  if (ptr != nullptr) call.OwnOne("segmentImages", call.Arg(0));
  call.ReturnUndefined();
}

static void Segmented_imageForSegmentAtIndex(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "imageForSegmentAtIndex");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  int64_t raw_idx = 0;
  if (!call.AsInt64(0, "imageForSegmentAtIndex", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, raw_idx, (NSInteger)seg.numberOfSegments,
                         "imageForSegmentAtIndex", "segment", &idx)) {
    return;
  }
  UIImage* img = [seg imageForSegmentAtIndex:(NSUInteger)idx];
  if (img == nil) { call.ReturnNull(); return; }
  nacre::JsValue wrapped = call.WrapObject({NacreKeep(img), "UIImage"});
  call.OwnOne("segmentImages", wrapped);
  call.ReturnValue(wrapped);
}

static void Segmented_setWidth(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setWidth");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  double w = 0.0;
  if (!call.AsDouble(0, "setWidth", &w)) return;
  NSInteger raw_idx = 0;
  if (!ReadRequiredIntOption(call, 1, "forSegmentAtIndex", "setWidth", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, (int64_t)raw_idx, (NSInteger)seg.numberOfSegments,
                         "setWidth", "segment", &idx)) {
    return;
  }
  [seg setWidth:(CGFloat)w forSegmentAtIndex:(NSUInteger)idx];
  call.ReturnUndefined();
}

static void Segmented_widthForSegmentAtIndex(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "widthForSegmentAtIndex");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  int64_t raw_idx = 0;
  if (!call.AsInt64(0, "widthForSegmentAtIndex", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, raw_idx, (NSInteger)seg.numberOfSegments,
                         "widthForSegmentAtIndex", "segment", &idx)) {
    return;
  }
  call.ReturnNumber([seg widthForSegmentAtIndex:(NSUInteger)idx]);
}

static void Segmented_setContentOffset(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setContentOffset");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  double w = 0.0, h = 0.0;
  if (!call.ReadDoubleField(call.Arg(0), "width", "setContentOffset.width", &w)) return;
  if (!call.ReadDoubleField(call.Arg(0), "height", "setContentOffset.height", &h)) return;
  NSInteger raw_idx = 0;
  if (!ReadRequiredIntOption(call, 1, "forSegmentAtIndex", "setContentOffset", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, (int64_t)raw_idx, (NSInteger)seg.numberOfSegments,
                         "setContentOffset", "segment", &idx)) {
    return;
  }
  [seg setContentOffset:CGSizeMake(w, h) forSegmentAtIndex:(NSUInteger)idx];
  call.ReturnUndefined();
}

static void Segmented_contentOffsetForSegmentAtIndex(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "contentOffsetForSegmentAtIndex");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  int64_t raw_idx = 0;
  if (!call.AsInt64(0, "contentOffsetForSegmentAtIndex", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, raw_idx, (NSInteger)seg.numberOfSegments,
                         "contentOffsetForSegmentAtIndex", "segment", &idx)) {
    return;
  }
  CGSize sz = [seg contentOffsetForSegmentAtIndex:(NSUInteger)idx];
  double fields[] = {sz.width, sz.height};
  call.ReturnStruct("CGSize", fields, 2);
}

static void Segmented_setEnabled(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setEnabled");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  bool enabled = false;
  if (!call.AsBool(0, &enabled)) return;
  NSInteger raw_idx = 0;
  if (!ReadRequiredIntOption(call, 1, "forSegmentAtIndex", "setEnabled", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, (int64_t)raw_idx, (NSInteger)seg.numberOfSegments,
                         "setEnabled", "segment", &idx)) {
    return;
  }
  [seg setEnabled:enabled forSegmentAtIndex:(NSUInteger)idx];
  call.ReturnUndefined();
}

static void Segmented_isEnabledForSegmentAtIndex(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "isEnabledForSegmentAtIndex");
  if (!raw) return;
  UISegmentedControl* seg = (__bridge UISegmentedControl*)raw;
  int64_t raw_idx = 0;
  if (!call.AsInt64(0, "isEnabledForSegmentAtIndex", &raw_idx)) return;
  NSInteger idx = 0;
  if (!CheckIndexInRange(call, raw_idx, (NSInteger)seg.numberOfSegments,
                         "isEnabledForSegmentAtIndex", "segment", &idx)) {
    return;
  }
  call.ReturnBool([seg isEnabledForSegmentAtIndex:(NSUInteger)idx]);
}

// ---- UIPageControl ----

static void PageControl_numberOfPages_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "numberOfPages");
  if (!raw) return;
  call.ReturnInt((int64_t)((__bridge UIPageControl*)raw).numberOfPages);
}

static void PageControl_numberOfPages_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "numberOfPages");
  if (!raw) return;
  int64_t val = 0;
  if (!call.AsInt64(0, "numberOfPages", &val)) return;
  NSInteger count = 0;
  if (!CheckNonNegativeCount(call, val, "numberOfPages", &count)) return;
  ((__bridge UIPageControl*)raw).numberOfPages = count;
}

static void PageControl_setIndicatorImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setIndicatorImage");
  if (!raw) return;
  UIPageControl* pc = (__bridge UIPageControl*)raw;
  NSInteger raw_page = 0;
  if (!ReadRequiredIntOption(call, 1, "forPage", "setIndicatorImage", &raw_page)) return;
  NSInteger page = 0;
  if (!CheckIndexInRange(call, (int64_t)raw_page, pc.numberOfPages,
                         "setIndicatorImage", "page", &page)) {
    return;
  }
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIImage", true, "setIndicatorImage", &ptr)) return;
  [pc setIndicatorImage:(__bridge UIImage*)ptr forPage:page];
  call.Own(("indicatorImage:" + std::to_string((long)page)).c_str(), call.Arg(0));
  call.ReturnUndefined();
}

static void PageControl_indicatorImageForPage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "indicatorImageForPage");
  if (!raw) return;
  UIPageControl* pc = (__bridge UIPageControl*)raw;
  int64_t raw_page = 0;
  if (!call.AsInt64(0, "indicatorImageForPage", &raw_page)) return;
  NSInteger page = 0;
  if (!CheckIndexInRange(call, raw_page, pc.numberOfPages,
                         "indicatorImageForPage", "page", &page)) {
    return;
  }
  UIImage* img = [pc indicatorImageForPage:page];
  call.ReturnOwnedNative(("indicatorImage:" + std::to_string((long)page)).c_str(),
                         {NacreKeep(img), "UIImage"});
}

static void PageControl_setCurrentPageIndicatorImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setCurrentPageIndicatorImage");
  if (!raw) return;
  UIPageControl* pc = (__bridge UIPageControl*)raw;
  NSInteger raw_page = 0;
  if (!ReadRequiredIntOption(call, 1, "forPage", "setCurrentPageIndicatorImage", &raw_page)) return;
  NSInteger page = 0;
  if (!CheckIndexInRange(call, (int64_t)raw_page, pc.numberOfPages,
                         "setCurrentPageIndicatorImage", "page", &page)) {
    return;
  }
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIImage", true, "setCurrentPageIndicatorImage", &ptr)) return;
  [pc setCurrentPageIndicatorImage:(__bridge UIImage*)ptr forPage:page];
  call.Own(("currentPageIndicatorImage:" + std::to_string((long)page)).c_str(), call.Arg(0));
  call.ReturnUndefined();
}

static void PageControl_currentPageIndicatorImageForPage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "currentPageIndicatorImageForPage");
  if (!raw) return;
  UIPageControl* pc = (__bridge UIPageControl*)raw;
  int64_t raw_page = 0;
  if (!call.AsInt64(0, "currentPageIndicatorImageForPage", &raw_page)) return;
  NSInteger page = 0;
  if (!CheckIndexInRange(call, raw_page, pc.numberOfPages,
                         "currentPageIndicatorImageForPage", "page", &page)) {
    return;
  }
  UIImage* img = [pc currentPageIndicatorImageForPage:page];
  call.ReturnOwnedNative(("currentPageIndicatorImage:" + std::to_string((long)page)).c_str(),
                         {NacreKeep(img), "UIImage"});
}

static void PageControl_sizeForNumberOfPages(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "sizeForNumberOfPages");
  if (!raw) return;
  UIPageControl* pc = (__bridge UIPageControl*)raw;
  int64_t val = 0;
  if (!call.AsInt64(0, "sizeForNumberOfPages", &val)) return;
  NSInteger wanted = 0;
  if (!CheckNonNegativeCount(call, val, "sizeForNumberOfPages", &wanted)) return;
  CGSize sz = [pc sizeForNumberOfPages:wanted];
  double fields[] = {sz.width, sz.height};
  call.ReturnStruct("CGSize", fields, 2);
}

// ---- UIDatePicker ----

static bool ParsePickerMode(NSString* name, UIDatePickerMode* out) {
  static NSDictionary<NSString*, NSNumber*>* map = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"time": @(UIDatePickerModeTime),
      @"date": @(UIDatePickerModeDate),
      @"dateAndTime": @(UIDatePickerModeDateAndTime),
      @"countDownTimer": @(UIDatePickerModeCountDownTimer),
      @"yearAndMonth": @(UIDatePickerModeYearAndMonth),
    };
  });
  NSNumber* num = map[name];
  if (num == nil) return false;
  *out = (UIDatePickerMode)num.integerValue;
  return true;
}

static NSString* PickerModeToName(UIDatePickerMode mode) {
  switch (mode) {
    case UIDatePickerModeTime: return @"time";
    case UIDatePickerModeDate: return @"date";
    case UIDatePickerModeDateAndTime: return @"dateAndTime";
    case UIDatePickerModeCountDownTimer: return @"countDownTimer";
    case UIDatePickerModeYearAndMonth: return @"yearAndMonth";
  }
  return @"dateAndTime";
}

static bool ParsePickerStyle(NSString* name, UIDatePickerStyle* out) {
  static NSDictionary<NSString*, NSNumber*>* map = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    map = @{
      @"automatic": @(UIDatePickerStyleAutomatic),
      @"wheels": @(UIDatePickerStyleWheels),
      @"compact": @(UIDatePickerStyleCompact),
      @"inline": @(UIDatePickerStyleInline),
    };
  });
  NSNumber* num = map[name];
  if (num == nil) return false;
  *out = (UIDatePickerStyle)num.integerValue;
  return true;
}

static NSString* PickerStyleToName(UIDatePickerStyle style) {
  switch (style) {
    case UIDatePickerStyleAutomatic: return @"automatic";
    case UIDatePickerStyleWheels: return @"wheels";
    case UIDatePickerStyleCompact: return @"compact";
    case UIDatePickerStyleInline: return @"inline";
  }
  return @"automatic";
}

static bool PickerWheelsOnly(UIDatePickerMode mode) {
  return mode == UIDatePickerModeCountDownTimer || mode == UIDatePickerModeYearAndMonth;
}
static bool PickerNotWheels(UIDatePickerStyle style) {
  return style == UIDatePickerStyleCompact || style == UIDatePickerStyleInline;
}

static void DatePicker_date_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "date");
  if (!raw) return;
  NSDate* d = ((__bridge UIDatePicker*)raw).date;
  call.ReturnDateMs(std::round(d.timeIntervalSince1970 * 1000.0));
}

static void DatePicker_date_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "date");
  if (!raw) return;
  bool is_null = false;
  double ms = 0.0;
  if (!call.AsDateMs(0, "date", false, &is_null, &ms)) return;
  ((__bridge UIDatePicker*)raw).date = [NSDate dateWithTimeIntervalSince1970:ms / 1000.0];
}

static void DatePicker_setDate(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "setDate");
  if (!raw) return;
  bool is_null = false;
  double ms = 0.0;
  if (!call.AsDateMs(0, "setDate", false, &is_null, &ms)) return;
  bool animated = false;
  if (!HasAnimatedOption(call, 1, &animated)) return;
  [(__bridge UIDatePicker*)raw setDate:[NSDate dateWithTimeIntervalSince1970:ms / 1000.0]
                              animated:animated];
  call.ReturnUndefined();
}

static void DatePicker_minimumDate_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "minimumDate");
  if (!raw) return;
  NSDate* d = ((__bridge UIDatePicker*)raw).minimumDate;
  if (d == nil) { call.ReturnNull(); return; }
  call.ReturnDateMs(std::round(d.timeIntervalSince1970 * 1000.0));
}

static void DatePicker_minimumDate_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "minimumDate");
  if (!raw) return;
  bool is_null = false;
  double ms = 0.0;
  if (!call.AsDateMs(0, "minimumDate", true, &is_null, &ms)) return;
  ((__bridge UIDatePicker*)raw).minimumDate =
      is_null ? nil : [NSDate dateWithTimeIntervalSince1970:ms / 1000.0];
}

static void DatePicker_maximumDate_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "maximumDate");
  if (!raw) return;
  NSDate* d = ((__bridge UIDatePicker*)raw).maximumDate;
  if (d == nil) { call.ReturnNull(); return; }
  call.ReturnDateMs(std::round(d.timeIntervalSince1970 * 1000.0));
}

static void DatePicker_maximumDate_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "maximumDate");
  if (!raw) return;
  bool is_null = false;
  double ms = 0.0;
  if (!call.AsDateMs(0, "maximumDate", true, &is_null, &ms)) return;
  ((__bridge UIDatePicker*)raw).maximumDate =
      is_null ? nil : [NSDate dateWithTimeIntervalSince1970:ms / 1000.0];
}

static void DatePicker_datePickerMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "datePickerMode");
  if (!raw) return;
  call.ReturnString(PickerModeToName(((__bridge UIDatePicker*)raw).datePickerMode).UTF8String);
}

static void DatePicker_datePickerMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "datePickerMode");
  if (!raw) return;
  UIDatePicker* picker = (__bridge UIDatePicker*)raw;
  std::string mode_str;
  if (!call.AsString(0, &mode_str)) return;
  NSString* mode_ns = @(mode_str.c_str());
  UIDatePickerMode mode = UIDatePickerModeDateAndTime;
  if (!ParsePickerMode(mode_ns, &mode)) {
    call.Warn("unknown enum value '" + mode_str +
              "' for datePickerMode; expected one of: time, date, dateAndTime, countDownTimer, yearAndMonth, ignored");
    return;
  }
  if (PickerWheelsOnly(mode) && PickerNotWheels(picker.preferredDatePickerStyle)) {
    call.ThrowTypeError([NSString stringWithFormat:
        @"datePickerMode \"%@\" only works with the wheels style, but "
         "preferredDatePickerStyle is \"%@\"; set it to \"wheels\" or \"automatic\" first",
        mode_ns, PickerStyleToName(picker.preferredDatePickerStyle)].UTF8String);
    return;
  }
  picker.datePickerMode = mode;
}

static void DatePicker_preferredDatePickerStyle_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "preferredDatePickerStyle");
  if (!raw) return;
  call.ReturnString(
      PickerStyleToName(((__bridge UIDatePicker*)raw).preferredDatePickerStyle).UTF8String);
}

static void DatePicker_preferredDatePickerStyle_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "preferredDatePickerStyle");
  if (!raw) return;
  UIDatePicker* picker = (__bridge UIDatePicker*)raw;
  std::string style_str;
  if (!call.AsString(0, &style_str)) return;
  NSString* style_ns = @(style_str.c_str());
  UIDatePickerStyle style = UIDatePickerStyleAutomatic;
  if (!ParsePickerStyle(style_ns, &style)) {
    call.Warn("unknown enum value '" + style_str +
              "' for preferredDatePickerStyle; expected one of: automatic, wheels, compact, inline, ignored");
    return;
  }
  if (PickerNotWheels(style) && PickerWheelsOnly(picker.datePickerMode)) {
    call.ThrowTypeError([NSString stringWithFormat:
        @"preferredDatePickerStyle \"%@\" does not support datePickerMode \"%@\"; "
         "that mode only works with \"wheels\" or \"automatic\"",
        style_ns, PickerModeToName(picker.datePickerMode)].UTF8String);
    return;
  }
  picker.preferredDatePickerStyle = style;
}

static void DatePicker_countDownDuration_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "countDownDuration");
  if (!raw) return;
  call.ReturnNumber(((__bridge UIDatePicker*)raw).countDownDuration);
}

static void DatePicker_countDownDuration_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "countDownDuration");
  if (!raw) return;
  UIDatePicker* picker = (__bridge UIDatePicker*)raw;
  double seconds = 0.0;
  if (!call.AsDouble(0, "countDownDuration", &seconds)) return;
  if (picker.datePickerMode != UIDatePickerModeCountDownTimer) {
    call.ThrowTypeError([NSString stringWithFormat:
        @"countDownDuration can only be set while datePickerMode is \"countDownTimer\"; it is \"%@\"",
        PickerModeToName(picker.datePickerMode)].UTF8String);
    return;
  }
  if (seconds < 0.0 || seconds > 86399.0) {
    call.ThrowTypeError("countDownDuration must be between 0 and 86399 seconds, got " +
                        call.DescribeValue(call.Arg(0)));
    return;
  }
  picker.countDownDuration = seconds;
}

static void DatePicker_minuteInterval_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "minuteInterval");
  if (!raw) return;
  call.ReturnInt((int64_t)((__bridge UIDatePicker*)raw).minuteInterval);
}

static void DatePicker_minuteInterval_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMiscSelf(call, "minuteInterval");
  if (!raw) return;
  int64_t interval = 0;
  if (!call.AsInt64(0, "minuteInterval", &interval)) return;
  if (interval < 1 || interval > 30 || 60 % interval != 0) {
    call.ThrowTypeError("minuteInterval must divide 60 evenly and be between 1 and 30, got " +
                        std::to_string(interval));
    return;
  }
  ((__bridge UIDatePicker*)raw).minuteInterval = (NSInteger)interval;
}

}  // namespace nacre_bridge

@interface NacreControlsMiscBridgeRegistration : NSObject
@end
@implementation NacreControlsMiscBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "UIProgressView",
      {
          {"progressTintColor", Progress_progressTintColor_Get, Progress_progressTintColor_Set, nullptr},
          {"trackTintColor", Progress_trackTintColor_Get, Progress_trackTintColor_Set, nullptr},
          {"progressImage", Progress_progressImage_Get, Progress_progressImage_Set, nullptr},
          {"trackImage", Progress_trackImage_Get, Progress_trackImage_Set, nullptr},
      },
      {{"setProgress", Progress_setProgress, nullptr}},
      {}, {});
  NacreExtendNativeClass(
      "UISwitch",
      {},
      {{"setOn", Switch_setOn, nullptr}},
      {}, {});
  NacreExtendNativeClass(
      "UISlider",
      {
          {"value", Slider_value_Get, Slider_value_Set, nullptr},
          {"minimumValue", Slider_minimumValue_Get, Slider_minimumValue_Set, nullptr},
          {"maximumValue", Slider_maximumValue_Get, Slider_maximumValue_Set, nullptr},
      },
      {
          {"setValue", Slider_setValue, nullptr},
          {"setThumbImage", Slider_setThumbImage, nullptr},
          {"setMinimumTrackImage", Slider_setMinimumTrackImage, nullptr},
          {"setMaximumTrackImage", Slider_setMaximumTrackImage, nullptr},
          {"thumbImageForState", Slider_thumbImageForState, nullptr},
          {"minimumTrackImageForState", Slider_minimumTrackImageForState, nullptr},
          {"maximumTrackImageForState", Slider_maximumTrackImageForState, nullptr},
          {"thumbRectForBounds", Slider_thumbRectForBounds, nullptr},
      },
      {}, {});
  NacreExtendNativeClass(
      "UIStepper",
      {{"stepValue", Stepper_stepValue_Get, Stepper_stepValue_Set, nullptr}},
      {}, {}, {});
  NacreExtendNativeClass(
      "UISegmentedControl",
      {{"selectedSegmentIndex", Segmented_selectedSegmentIndex_Get, Segmented_selectedSegmentIndex_Set, nullptr}},
      {
          {"insertSegmentWithTitle", Segmented_insertSegmentWithTitle, nullptr},
          {"insertSegmentWithImage", Segmented_insertSegmentWithImage, nullptr},
          {"removeSegmentAtIndex", Segmented_removeSegmentAtIndex, nullptr},
          {"removeAllSegments", Segmented_removeAllSegments, nullptr},
          {"setTitle", Segmented_setTitle, nullptr},
          {"titleForSegmentAtIndex", Segmented_titleForSegmentAtIndex, nullptr},
          {"setImage", Segmented_setImage, nullptr},
          {"imageForSegmentAtIndex", Segmented_imageForSegmentAtIndex, nullptr},
          {"setWidth", Segmented_setWidth, nullptr},
          {"widthForSegmentAtIndex", Segmented_widthForSegmentAtIndex, nullptr},
          {"setContentOffset", Segmented_setContentOffset, nullptr},
          {"contentOffsetForSegmentAtIndex", Segmented_contentOffsetForSegmentAtIndex, nullptr},
          {"setEnabled", Segmented_setEnabled, nullptr},
          {"isEnabledForSegmentAtIndex", Segmented_isEnabledForSegmentAtIndex, nullptr},
      },
      {}, {});
  NacreExtendNativeClass(
      "UIPageControl",
      {{"numberOfPages", PageControl_numberOfPages_Get, PageControl_numberOfPages_Set, nullptr}},
      {
          {"setIndicatorImage", PageControl_setIndicatorImage, nullptr},
          {"indicatorImageForPage", PageControl_indicatorImageForPage, nullptr},
          {"setCurrentPageIndicatorImage", PageControl_setCurrentPageIndicatorImage, nullptr},
          {"currentPageIndicatorImageForPage", PageControl_currentPageIndicatorImageForPage, nullptr},
          {"sizeForNumberOfPages", PageControl_sizeForNumberOfPages, nullptr},
      },
      {}, {});
  NacreExtendNativeClass(
      "UIDatePicker",
      {
          {"date", DatePicker_date_Get, DatePicker_date_Set, nullptr},
          {"minimumDate", DatePicker_minimumDate_Get, DatePicker_minimumDate_Set, nullptr},
          {"maximumDate", DatePicker_maximumDate_Get, DatePicker_maximumDate_Set, nullptr},
          {"datePickerMode", DatePicker_datePickerMode_Get, DatePicker_datePickerMode_Set, nullptr},
          {"preferredDatePickerStyle", DatePicker_preferredDatePickerStyle_Get,
           DatePicker_preferredDatePickerStyle_Set, nullptr},
          {"countDownDuration", DatePicker_countDownDuration_Get, DatePicker_countDownDuration_Set, nullptr},
          {"minuteInterval", DatePicker_minuteInterval_Get, DatePicker_minuteInterval_Set, nullptr},
      },
      {{"setDate", DatePicker_setDate, nullptr}},
      {}, {});
}
@end
