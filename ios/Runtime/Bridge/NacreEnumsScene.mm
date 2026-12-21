// Modal presentation, navigation events
//
// String <-> number mappings.
//
// The name <-> number mapping can only live in the native layer: the numbers change with the ABI
// (NSTextAlignment's Center is 1 on iOS and 2 on macOS), so mapping by index in JS breaks on
// another platform.
// The macros are in NacreBridge.h, so each capability domain can be its own file.
#import "NacreBridge.h"

namespace nacre_bridge {

NACRE_ENUM_MAP(ModalPresentationStyle, UIModalPresentationStyle,
               @"automatic": @(UIModalPresentationAutomatic),
               @"fullScreen": @(UIModalPresentationFullScreen),
               @"pageSheet": @(UIModalPresentationPageSheet),
               @"formSheet": @(UIModalPresentationFormSheet),
               @"currentContext": @(UIModalPresentationCurrentContext),
               @"overFullScreen": @(UIModalPresentationOverFullScreen),
               @"overCurrentContext": @(UIModalPresentationOverCurrentContext),
               @"popover": @(UIModalPresentationPopover),
               @"custom": @(UIModalPresentationCustom),
               @"none": @(UIModalPresentationNone))

NACRE_ENUM_MAP(ModalTransitionStyle, UIModalTransitionStyle,
               @"coverVertical": @(UIModalTransitionStyleCoverVertical),
               @"flipHorizontal": @(UIModalTransitionStyleFlipHorizontal),
               @"crossDissolve": @(UIModalTransitionStyleCrossDissolve),
               @"partialCurl": @(UIModalTransitionStylePartialCurl))

// Whether the tab bar minimizes while scrolling (added in iOS 26)
static NSDictionary<NSString*, NSNumber*>* TabBarMinimizeBehaviorTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSMutableDictionary<NSString*, NSNumber*>* t = [NSMutableDictionary dictionary];
    if (@available(iOS 26.0, *)) {
      t[@"automatic"] = @(UITabBarMinimizeBehaviorAutomatic);
      t[@"never"] = @(UITabBarMinimizeBehaviorNever);
      t[@"onScrollDown"] = @(UITabBarMinimizeBehaviorOnScrollDown);
      t[@"onScrollUp"] = @(UITabBarMinimizeBehaviorOnScrollUp);
    }
    table = [t copy];
  });
  return table;
}
BOOL TabBarMinimizeBehaviorFromName(NSString* name, UITabBarMinimizeBehavior* out) {
  if (![name isKindOfClass:NSString.class]) return NO;
  NSNumber* v = TabBarMinimizeBehaviorTable()[name];
  if (v == nil) return NO;
  *out = (UITabBarMinimizeBehavior)v.integerValue;
  return YES;
}
NSString* NameForTabBarMinimizeBehavior(UITabBarMinimizeBehavior value) {
  NSDictionary<NSString*, NSNumber*>* table = TabBarMinimizeBehaviorTable();
  for (NSString* key in table) {
    if (table[key].integerValue == (NSInteger)value) return key;
  }
  return nil;
}
NSString* NamesForTabBarMinimizeBehavior(void) { return JoinEnumNames(TabBarMinimizeBehaviorTable()); }

// UITabBarController's event names, also derived from delegate method names
static NSArray<NSString*>* TabEventNamesList(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ names = @[ @"tabselect" ]; });
  return names;
}

BOOL IsTabEventName(NSString* name) {
  return [name isKindOfClass:NSString.class] &&
         [TabEventNamesList() containsObject:name];
}

// A tab bar controller is also a page and can be presented modally, so it accepts the three modal
// events too
NSString* NamesForTabEvent(void) {
  return [[TabEventNamesList() componentsJoinedByString:@" / "]
      stringByAppendingFormat:@" / %@", NamesForPresentationEvent()];
}

// UINavigationController's event names. Like scrolling, they derive from delegate method names, so
// they are all lowercase. The difference is that these two **carry data**: "which page" cannot be
// read from the navigation controller at that moment (during willShow, topViewController has not
// switched yet), so whatever native sends is passed on.
// The three notifications for a modal page being dismissed. They are all dispatched on **the
// presented view controller**, not on the UIPresentationController: that class has no other use for
// JS, and exposing it would only serve to attach a delegate. The shape differs from ObjC, but the
// low-level layer promises capability parity, not identical shape.
//
// The fourth, presentationControllerShouldDismiss:, must return a BOOL synchronously and is not
// done: UIKit itself provides a "declare the state in advance" version, which is
// isModalInPresentation.
static NSArray<NSString*>* PresentationEventNamesList(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = @[ @"beforedismiss", @"dismiss", @"dismissattempt" ];
  });
  return names;
}

BOOL IsPresentationEventName(NSString* name) {
  return [name isKindOfClass:NSString.class] &&
         [PresentationEventNamesList() containsObject:name];
}

NSString* NamesForPresentationEvent(void) {
  return [PresentationEventNamesList() componentsJoinedByString:@" / "];
}

static NSArray<NSString*>* NavEventNamesList(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ names = @[ @"beforeshow", @"show" ]; });
  return names;
}

BOOL IsNavEventName(NSString* name) {
  return [name isKindOfClass:NSString.class] &&
         [NavEventNamesList() containsObject:name];
}

NSString* NamesForNavEvent(void) {
  return [NavEventNamesList() componentsJoinedByString:@" / "];
}

}  // namespace nacre_bridge
