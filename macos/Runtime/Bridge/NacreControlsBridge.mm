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

}  // namespace nacre_bridge

@interface NacreControlsBridgeRegistration : NSObject
@end
@implementation NacreControlsBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSControl", {},
      {{"performClick", Control_performClick, nullptr}});

  NacreDomain d;
  d.name = "controls";
  d.classes = {NSControl.class};
  d.subscribe = ControlsSubscribe;
  NacreRegisterDomain(d);
}
@end
