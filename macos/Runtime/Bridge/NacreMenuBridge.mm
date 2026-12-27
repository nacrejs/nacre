// Handwritten extensions & target-action trampoline for NSMenu and NSMenuItem on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>

@interface NacreMenuItemActionTarget : NSObject
- (void)onAction:(id)sender;
@end

@implementation NacreMenuItemActionTarget
- (void)onAction:(id)sender {
  if (sender != nil) nacre_bridge::NacreEmitEvent(sender, "NSMenuItem", @"action");
}
@end

static const void* kNacreMenuItemActionKey = &kNacreMenuItemActionKey;

namespace nacre_bridge {

void NacreMenu_Ctor(nacre::NativeCall& call, void*) {
  NSString* title = @"";
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    std::u16string title_u16;
    if (!call.AsUtf16(0, &title_u16)) return;
    title = NSStringFromUtf16(title_u16);
  }
  NSMenu* menu = [[NSMenu alloc] initWithTitle:title];
  call.BindSelf({NacreKeep(menu), "NSMenu"});
}

void NacreMenuItem_Ctor(nacre::NativeCall& call, void*) {
  NSString* title = @"";
  NSString* keyEq = @"";
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    std::u16string title_u16;
    if (!call.AsUtf16(0, &title_u16)) return;
    title = NSStringFromUtf16(title_u16);
  }
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    std::u16string key_u16;
    if (!call.AsUtf16(1, &key_u16)) return;
    keyEq = NSStringFromUtf16(key_u16);
  }
  NSMenuItem* item = [[NSMenuItem alloc] initWithTitle:title action:nullptr keyEquivalent:keyEq];
  call.BindSelf({NacreKeep(item), "NSMenuItem"});
}

static void Menu_items_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "items");
  if (!raw) return;
  NSMenu* menu = (__bridge NSMenu*)raw;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(menu.itemArray.count);
  for (NSMenuItem* item in menu.itemArray) refs.push_back({NacreKeep(item), "NSMenuItem"});
  call.ReturnNativeArray(refs);
}

static NacreSubscribed MenuItemSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:NSMenuItem.class]) return NacreSubscribed::NotMine;
  if (![type isEqualToString:@"action"]) return NacreSubscribed::UnknownEvent;
  NSMenuItem* item = (NSMenuItem*)object;
  NacreMenuItemActionTarget* target = objc_getAssociatedObject(item, kNacreMenuItemActionKey);
  if (on) {
    if (target == nil) {
      target = [NacreMenuItemActionTarget new];
      objc_setAssociatedObject(item, kNacreMenuItemActionKey, target,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    item.target = target;
    item.action = @selector(onAction:);
  } else if (target != nil) {
    if (item.target == target) {
      item.target = nil;
      item.action = nullptr;
    }
    objc_setAssociatedObject(item, kNacreMenuItemActionKey, nil,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return NacreSubscribed::Handled;
}

}  // namespace nacre_bridge

@interface NacreMenuBridgeRegistration : NSObject
@end
@implementation NacreMenuBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSMenu",
      {{"items", Menu_items_Get, nullptr, nullptr}},
      {});

  NacreDomain d;
  d.name = "menu";
  d.classes = {NSMenuItem.class};
  d.subscribe = MenuItemSubscribe;
  NacreRegisterDomain(d);
}
@end
