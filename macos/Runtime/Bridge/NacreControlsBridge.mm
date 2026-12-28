// Handwritten extensions & event trampolines for NSControl, NSButton, and NSTextField on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>

@interface NacreControlActionTarget : NSObject
- (void)onAction:(id)sender;
@end

@implementation NacreControlActionTarget
- (void)onAction:(id)sender {
  if (sender == nil) return;
  const char* cls = [sender isKindOfClass:NSButton.class] ? "NSButton"
      : [sender isKindOfClass:NSTextField.class] ? "NSTextField"
      : "NSControl";
  nacre_bridge::NacreEmitEvent(sender, cls, @"action");
}
@end

@interface NacreTextFieldDelegateProxy : NSObject <NSTextFieldDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreTextFieldDelegateProxy
- (void)controlTextDidChange:(NSNotification*)note {
  if (![self.types containsObject:@"change"]) return;
  id sender = note.object;
  if (sender != nil) nacre_bridge::NacreEmitEvent(sender, "NSTextField", @"change");
}
- (void)controlTextDidEndEditing:(NSNotification*)note {
  if (![self.types containsObject:@"end"]) return;
  id sender = note.object;
  if (sender != nil) nacre_bridge::NacreEmitEvent(sender, "NSTextField", @"end");
}
@end

static const void* kNacreControlActionKey = &kNacreControlActionKey;
static const void* kNacreTextFieldDelegateKey = &kNacreTextFieldDelegateKey;

namespace nacre_bridge {

static void Control_performClick(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "performClick");
  if (!raw) return;
  NSControl* ctrl = (__bridge NSControl*)raw;
  void* senderPtr = nullptr;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "NSObject", true, "performClick", &senderPtr)) return;
  }
  [ctrl performClick:(__bridge id)senderPtr];
  call.ReturnUndefined();
}

static NacreSubscribed ControlsSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:NSControl.class]) return NacreSubscribed::NotMine;
  NSControl* ctrl = (NSControl*)object;

  if ([type isEqualToString:@"action"]) {
    NacreControlActionTarget* target = objc_getAssociatedObject(ctrl, kNacreControlActionKey);
    if (on) {
      if (target == nil) {
        target = [NacreControlActionTarget new];
        objc_setAssociatedObject(ctrl, kNacreControlActionKey, target,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
      ctrl.target = target;
      ctrl.action = @selector(onAction:);
    } else if (target != nil) {
      if (ctrl.target == target) {
        ctrl.target = nil;
        ctrl.action = nullptr;
      }
      objc_setAssociatedObject(ctrl, kNacreControlActionKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    return NacreSubscribed::Handled;
  }

  if ([ctrl isKindOfClass:NSTextField.class] &&
      ([type isEqualToString:@"change"] || [type isEqualToString:@"end"])) {
    NSTextField* tf = (NSTextField*)ctrl;
    NacreTextFieldDelegateProxy* proxy = objc_getAssociatedObject(tf, kNacreTextFieldDelegateKey);
    if (on) {
      if (proxy == nil) {
        proxy = [NacreTextFieldDelegateProxy new];
        proxy.types = [NSMutableSet set];
        objc_setAssociatedObject(tf, kNacreTextFieldDelegateKey, proxy,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        NacreAddDelegatePart(tf, proxy);
      }
      [proxy.types addObject:type];
    } else if (proxy != nil) {
      [proxy.types removeObject:type];
      if (proxy.types.count == 0) {
        NacreRemoveDelegatePart(tf, proxy);
        objc_setAssociatedObject(tf, kNacreTextFieldDelegateKey, nil,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
    }
    return NacreSubscribed::Handled;
  }

  return NacreSubscribed::UnknownEvent;
}

static void Control_attributedStringValue_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "attributedStringValue");
  if (!raw) return;
  NSControl* ctrl = (__bridge NSControl*)raw;
  call.ReturnNative({NacreKeep(ctrl.attributedStringValue), "NSAttributedString"});
}

static void Control_attributedStringValue_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "attributedStringValue");
  if (!raw) return;
  NSControl* ctrl = (__bridge NSControl*)raw;
  void* attrPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", false, "attributedStringValue", &attrPtr)) return;
  ctrl.attributedStringValue = (__bridge NSAttributedString*)attrPtr;
}

static void Button_attributedTitle_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "attributedTitle");
  if (!raw) return;
  NSButton* btn = (__bridge NSButton*)raw;
  call.ReturnNative({NacreKeep(btn.attributedTitle), "NSAttributedString"});
}

static void Button_attributedTitle_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "attributedTitle");
  if (!raw) return;
  NSButton* btn = (__bridge NSButton*)raw;
  void* attrPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", false, "attributedTitle", &attrPtr)) return;
  btn.attributedTitle = (__bridge NSAttributedString*)attrPtr;
}

static void TextField_placeholderAttributedString_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "placeholderAttributedString");
  if (!raw) return;
  NSTextField* tf = (__bridge NSTextField*)raw;
  NSAttributedString* s = tf.placeholderAttributedString;
  if (s == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(s), "NSAttributedString"});
}

static void TextField_placeholderAttributedString_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "placeholderAttributedString");
  if (!raw) return;
  NSTextField* tf = (__bridge NSTextField*)raw;
  void* attrPtr = nullptr;
  if (!call.AsNative(0, "NSAttributedString", true, "placeholderAttributedString", &attrPtr)) {
    return;
  }
  tf.placeholderAttributedString = (__bridge NSAttributedString*)attrPtr;
}

}  // namespace nacre_bridge

@interface NacreControlsBridgeRegistration : NSObject
@end
@implementation NacreControlsBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSControl",
      {{"attributedStringValue", Control_attributedStringValue_Get,
        Control_attributedStringValue_Set, nullptr}},
      {{"performClick", Control_performClick, nullptr}});

  NacreExtendNativeClass(
      "NSButton",
      {{"attributedTitle", Button_attributedTitle_Get, Button_attributedTitle_Set, nullptr}},
      {});

  NacreExtendNativeClass(
      "NSTextField",
      {{"placeholderAttributedString", TextField_placeholderAttributedString_Get,
        TextField_placeholderAttributedString_Set, nullptr}},
      {});

  NacreDomain d;
  d.name = "controls";
  d.classes = {NSControl.class};
  d.subscribe = ControlsSubscribe;
  NacreRegisterDomain(d);
}
@end
