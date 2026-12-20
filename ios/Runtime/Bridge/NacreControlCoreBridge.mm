// Handwritten C++ native extensions for the control-core domain:
//   - UIControl.state (reads ['normal'] when bitmask is 0)
//   - UIControl.sendActionsForControlEvents(types)
//   - UIButton.buttonWithType(type) (static)
//   - UIButton per-state setters/getters: setTitle, setTitleColor, setImage, setBackgroundImage,
//     titleForState, titleColorForState, imageForState, backgroundImageForState
#import "NacreBridge.h"

namespace nacre_bridge {

static void* RequireControlSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static bool ParseControlStateNames(nacre::NativeCall& call,
                                   const std::vector<std::string>& names,
                                   NSString* what,
                                   UIControlState* outState,
                                   std::string* outKey) {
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
        ? EnumError(what, bad, NamesForControlStateArg())
        : [NSString stringWithFormat:@"%@ needs an array of state names; expected any of: %@",
                                     what, NamesForControlStateArg()].UTF8String;
    call.ThrowTypeError(err);
    return false;
  }
  *outKey = std::move(joined);
  return true;
}

// Reads `options.forState` from argument 1.
static bool ReadForStateOption(nacre::NativeCall& call, const char* what,
                               UIControlState* outState, std::string* outKey) {
  if (!call.HasField(1, "forState")) {
    call.ThrowTypeError(std::string(what) + " needs { forState }");
    return false;
  }
  std::vector<std::string> names;
  if (!call.ReadStringArrayField(call.Arg(1), "forState", what, &names)) return false;
  return ParseControlStateNames(call, names, @(what), outState, outKey);
}

// ---- UIControl ----

static void ControlState_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "state");
  if (!raw) return;
  UIControl* control = (__bridge UIControl*)raw;
  NSArray<NSString*>* names = NamesInControlState(control.state);
  std::vector<std::string> out;
  if (names.count == 0) {
    // normal is 0 and cannot be split out of the bitmask table.
    out.push_back("normal");
  } else {
    out.reserve(names.count);
    for (NSString* name in names) out.push_back(name.UTF8String);
  }
  call.ReturnStringArray(out);
}

static void ControlSendActionsForControlEvents(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "sendActionsForControlEvents");
  if (!raw) return;
  UIControl* control = (__bridge UIControl*)raw;
  std::vector<std::string> names;
  if (!call.AsStringArray(0, "sendActionsForControlEvents", &names)) return;
  UIControlEvents mask = (UIControlEvents)0;
  for (const std::string& name : names) {
    UIControlEvents bit;
    NSString* nsName = @(name.c_str());
    if (!ControlEventFromName(nsName, &bit)) {
      call.ThrowTypeError(EnumError(@"sendActionsForControlEvents", nsName, NamesForControlEvent()));
      return;
    }
    mask |= bit;
  }
  [control sendActionsForControlEvents:mask];
  call.ReturnUndefined();
}

// ---- UIButton ----

static void ButtonWithType(nacre::NativeCall& call, void*) {
  std::string type_name;
  if (!call.AsString(0, &type_name)) return;
  NSString* nsName = @(type_name.c_str());
  UIButtonType type;
  if (!ButtonTypeFromName(nsName, &type)) {
    call.ThrowTypeError(EnumError(@"buttonType", nsName, NamesForButtonType()));
    return;
  }
  call.ReturnNative({NacreKeep([UIButton buttonWithType:type]), "UIButton"});
}

static void ButtonSetTitle(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "setTitle");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  bool title_null = false;
  std::u16string title_u16;
  if (!call.AsUtf16OrNull(0, &title_null, &title_u16)) return;
  UIControlState state = UIControlStateNormal;
  std::string state_key;
  if (!ReadForStateOption(call, "setTitle", &state, &state_key)) return;
  NSString* title = title_null ? nil : NSStringFromUtf16(title_u16);
  [button setTitle:title forState:state];
  call.ReturnUndefined();
}

static void ButtonSetTitleColor(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "setTitleColor");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  UIControlState state = UIControlStateNormal;
  std::string state_key;
  if (!ReadForStateOption(call, "setTitleColor", &state, &state_key)) return;
  void* color_ptr = nullptr;
  if (!call.AsNative(0, "UIColor", true, "setTitleColor", &color_ptr)) return;
  UIColor* color = (__bridge UIColor*)color_ptr;
  [button setTitleColor:color forState:state];
  std::string slot = "titleColor:" + state_key;
  call.Own(slot.c_str(), call.Arg(0));
  call.ReturnUndefined();
}

static void ButtonSetImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "setImage");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  UIControlState state = UIControlStateNormal;
  std::string state_key;
  if (!ReadForStateOption(call, "setImage", &state, &state_key)) return;
  void* image_ptr = nullptr;
  if (!call.AsNative(0, "UIImage", true, "setImage", &image_ptr)) return;
  UIImage* image = (__bridge UIImage*)image_ptr;
  [button setImage:image forState:state];
  std::string slot = "image:" + state_key;
  call.Own(slot.c_str(), call.Arg(0));
  call.ReturnUndefined();
}

static void ButtonSetBackgroundImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "setBackgroundImage");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  UIControlState state = UIControlStateNormal;
  std::string state_key;
  if (!ReadForStateOption(call, "setBackgroundImage", &state, &state_key)) return;
  void* image_ptr = nullptr;
  if (!call.AsNative(0, "UIImage", true, "setBackgroundImage", &image_ptr)) return;
  UIImage* image = (__bridge UIImage*)image_ptr;
  [button setBackgroundImage:image forState:state];
  std::string slot = "backgroundImage:" + state_key;
  call.Own(slot.c_str(), call.Arg(0));
  call.ReturnUndefined();
}

static void ButtonTitleForState(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "titleForState");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  std::string state_name;
  if (!call.AsString(0, &state_name)) return;
  UIControlState state = UIControlStateNormal;
  std::string state_key;
  if (!ParseControlStateNames(call, {state_name}, @"state", &state, &state_key)) return;
  NSString* title = [button titleForState:state];
  if (title == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(title));
}

static void ButtonTitleColorForState(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "titleColorForState");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  std::string state_name;
  if (!call.AsString(0, &state_name)) return;
  UIControlState state = UIControlStateNormal;
  std::string state_key;
  if (!ParseControlStateNames(call, {state_name}, @"state", &state, &state_key)) return;
  UIColor* color = [button titleColorForState:state];
  std::string slot = "titleColor:" + state_key;
  call.ReturnOwnedNative(slot.c_str(), {NacreKeep(color), "UIColor"});
}

static void ButtonImageForState(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "imageForState");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  std::string state_name;
  if (!call.AsString(0, &state_name)) return;
  UIControlState state = UIControlStateNormal;
  std::string state_key;
  if (!ParseControlStateNames(call, {state_name}, @"state", &state, &state_key)) return;
  UIImage* image = [button imageForState:state];
  std::string slot = "image:" + state_key;
  call.ReturnOwnedNative(slot.c_str(), {NacreKeep(image), "UIImage"});
}

static void ButtonBackgroundImageForState(nacre::NativeCall& call, void*) {
  auto* raw = RequireControlSelf(call, "backgroundImageForState");
  if (!raw) return;
  UIButton* button = (__bridge UIButton*)raw;
  std::string state_name;
  if (!call.AsString(0, &state_name)) return;
  UIControlState state = UIControlStateNormal;
  std::string state_key;
  if (!ParseControlStateNames(call, {state_name}, @"state", &state, &state_key)) return;
  UIImage* image = [button backgroundImageForState:state];
  std::string slot = "backgroundImage:" + state_key;
  call.ReturnOwnedNative(slot.c_str(), {NacreKeep(image), "UIImage"});
}

}  // namespace nacre_bridge

@interface NacreControlCoreBridgeRegistration : NSObject
@end
@implementation NacreControlCoreBridgeRegistration
+ (void)load {
  nacre_bridge::NacreExtendNativeClass(
      "UIControl",
      {
          {"state", nacre_bridge::ControlState_Get, nullptr, nullptr},
      },
      {
          {"sendActionsForControlEvents", nacre_bridge::ControlSendActionsForControlEvents, nullptr},
      },
      {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UIButton",
      {},
      {
          {"setTitle", nacre_bridge::ButtonSetTitle, nullptr},
          {"setTitleColor", nacre_bridge::ButtonSetTitleColor, nullptr},
          {"setImage", nacre_bridge::ButtonSetImage, nullptr},
          {"setBackgroundImage", nacre_bridge::ButtonSetBackgroundImage, nullptr},
          {"titleForState", nacre_bridge::ButtonTitleForState, nullptr},
          {"titleColorForState", nacre_bridge::ButtonTitleColorForState, nullptr},
          {"imageForState", nacre_bridge::ButtonImageForState, nullptr},
          {"backgroundImageForState", nacre_bridge::ButtonBackgroundImageForState, nullptr},
      },
      {},
      {
          {"buttonWithType", nacre_bridge::ButtonWithType, nullptr},
      });
}
@end
