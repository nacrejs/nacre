// Controls, buttons, bar button items
//
// String <-> number mappings.
//
// The name <-> number mapping can only live in the native layer: the numbers change with the ABI
// (NSTextAlignment's Center is 1 on iOS and 2 on macOS), so mapping by index in JS breaks on
// another platform.
// The macros are in NacreBridge.h, so each capability domain can be its own file.
#import "NacreBridge.h"

namespace nacre_bridge {

// Control events. 16 concrete events; the other 5 are aggregate masks (AllTouchEvents and the like)
// and are not exposed: JS subscribes to one type at a time.
//
// Names describe what the user did, all lowercase. The three input events EditingDidBegin /
// EditingChanged / EditingDidEnd are named focus / input / blur: they mean the same as the Web
// events of those names, and text fields, text views and search bars must share one set of names
// (the latter two are not controls; their events are in their own files). EditingDidEndOnExit (the
// user pressed return) is named return, pairing with beforereturn, which can stop the return; the
// Web has no matching event. Old names are not kept.
NACRE_ENUM_MAP(ControlEvent, UIControlEvents,
               @"touchdown": @(UIControlEventTouchDown),
               @"touchdownrepeat": @(UIControlEventTouchDownRepeat),
               @"touchdraginside": @(UIControlEventTouchDragInside),
               @"touchdragoutside": @(UIControlEventTouchDragOutside),
               @"touchdragenter": @(UIControlEventTouchDragEnter),
               @"touchdragexit": @(UIControlEventTouchDragExit),
               @"touchupinside": @(UIControlEventTouchUpInside),
               @"touchupoutside": @(UIControlEventTouchUpOutside),
               @"touchcancel": @(UIControlEventTouchCancel),
               @"change": @(UIControlEventValueChanged),
               @"click": @(UIControlEventPrimaryActionTriggered),
               @"menuaction": @(UIControlEventMenuActionTriggered),
               @"focus": @(UIControlEventEditingDidBegin),
               @"input": @(UIControlEventEditingChanged),
               @"blur": @(UIControlEventEditingDidEnd),
               @"return": @(UIControlEventEditingDidEndOnExit))

// Control states. normal is 0, so it can never be split out of a mask; the reading side handles it
// separately: a mask of 0 gives ['normal'].
NACRE_MASK_MAP(ControlState, UIControlState,
               @"highlighted": @(UIControlStateHighlighted),
               @"disabled": @(UIControlStateDisabled),
               @"selected": @(UIControlStateSelected),
               @"focused": @(UIControlStateFocused))

NACRE_ENUM_MAP(ControlHorizontalAlignment, UIControlContentHorizontalAlignment,
               @"center": @(UIControlContentHorizontalAlignmentCenter),
               @"left": @(UIControlContentHorizontalAlignmentLeft),
               @"right": @(UIControlContentHorizontalAlignmentRight),
               @"fill": @(UIControlContentHorizontalAlignmentFill),
               @"leading": @(UIControlContentHorizontalAlignmentLeading),
               @"trailing": @(UIControlContentHorizontalAlignmentTrailing))

NACRE_ENUM_MAP(ControlVerticalAlignment, UIControlContentVerticalAlignment,
               @"center": @(UIControlContentVerticalAlignmentCenter),
               @"top": @(UIControlContentVerticalAlignmentTop),
               @"bottom": @(UIControlContentVerticalAlignmentBottom),
               @"fill": @(UIControlContentVerticalAlignmentFill))

// Button types. plain is tvOS-only and roundedRect is an alias of system; neither is accepted.
NACRE_ENUM_MAP(ButtonType, UIButtonType,
               @"custom": @(UIButtonTypeCustom),
               @"system": @(UIButtonTypeSystem),
               @"detailDisclosure": @(UIButtonTypeDetailDisclosure),
               @"infoLight": @(UIButtonTypeInfoLight),
               @"infoDark": @(UIButtonTypeInfoDark),
               @"contactAdd": @(UIButtonTypeContactAdd),
               @"close": @(UIButtonTypeClose))

// The button's semantic role, which affects the colors the system gives it
NACRE_ENUM_MAP(ButtonRole, UIButtonRole,
               @"normal": @(UIButtonRoleNormal),
               @"primary": @(UIButtonRolePrimary),
               @"cancel": @(UIButtonRoleCancel),
               @"destructive": @(UIButtonRoleDestructive))

static NSDictionary<NSString*, NSNumber*>* BarButtonSystemItemTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSMutableDictionary<NSString*, NSNumber*>* t = [@{
      @"done": @(UIBarButtonSystemItemDone),
      @"cancel": @(UIBarButtonSystemItemCancel),
      @"edit": @(UIBarButtonSystemItemEdit),
      @"save": @(UIBarButtonSystemItemSave),
      @"add": @(UIBarButtonSystemItemAdd),
      @"flexibleSpace": @(UIBarButtonSystemItemFlexibleSpace),
      @"fixedSpace": @(UIBarButtonSystemItemFixedSpace),
      @"compose": @(UIBarButtonSystemItemCompose),
      @"reply": @(UIBarButtonSystemItemReply),
      @"action": @(UIBarButtonSystemItemAction),
      @"organize": @(UIBarButtonSystemItemOrganize),
      @"bookmarks": @(UIBarButtonSystemItemBookmarks),
      @"search": @(UIBarButtonSystemItemSearch),
      @"refresh": @(UIBarButtonSystemItemRefresh),
      @"stop": @(UIBarButtonSystemItemStop),
      @"camera": @(UIBarButtonSystemItemCamera),
      @"trash": @(UIBarButtonSystemItemTrash),
      @"play": @(UIBarButtonSystemItemPlay),
      @"pause": @(UIBarButtonSystemItemPause),
      @"rewind": @(UIBarButtonSystemItemRewind),
      @"fastForward": @(UIBarButtonSystemItemFastForward),
      @"undo": @(UIBarButtonSystemItemUndo),
      @"redo": @(UIBarButtonSystemItemRedo),
      @"pageCurl": @(UIBarButtonSystemItemPageCurl),
      @"close": @(UIBarButtonSystemItemClose),
    } mutableCopy];
    if (@available(iOS 18.2, *)) {
      t[@"writingTools"] = @(UIBarButtonSystemItemWritingTools);
    }
    table = [t copy];
  });
  return table;
}
BOOL BarButtonSystemItemFromName(NSString* name, UIBarButtonSystemItem* out) {
  if (![name isKindOfClass:NSString.class]) return NO;
  NSNumber* v = BarButtonSystemItemTable()[name];
  if (v == nil) return NO;
  *out = (UIBarButtonSystemItem)v.integerValue;
  return YES;
}
NSString* NameForBarButtonSystemItem(UIBarButtonSystemItem value) {
  NSDictionary<NSString*, NSNumber*>* table = BarButtonSystemItemTable();
  for (NSString* key in table) {
    if (table[key].integerValue == (NSInteger)value) return key;
  }
  return nil;
}
NSString* NamesForBarButtonSystemItem(void) { return JoinEnumNames(BarButtonSystemItemTable()); }

// The second enum with an alias. The iOS 26 header:
//   UIBarButtonItemStyleProminent = 2
//   UIBarButtonItemStyleDone      = UIBarButtonItemStyleProminent
// so done and prominent are the same value. There is also a deprecated Bordered = 1, not exposed.
// Like UIStackViewAlignment it uses ordered pairs: the primary name first (in the header Done is
// the side being assigned, so the primary name is prominent), the alias after; reads only give the
// primary name.
static NSArray<NSArray*>* BarButtonItemStylePairs(void) {
  static NSArray<NSArray*>* pairs;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSMutableArray<NSArray*>* p = [NSMutableArray arrayWithObject:@[ @"plain", @(UIBarButtonItemStylePlain) ]];
    if (@available(iOS 26.0, *)) {
      [p addObject:@[ @"prominent", @(UIBarButtonItemStyleProminent) ]];
    }
    // Alias on iOS 26+ (primary value on < 26)
    [p addObject:@[ @"done", @(UIBarButtonItemStyleDone) ]];
    pairs = [p copy];
  });
  return pairs;
}

BOOL BarButtonItemStyleFromName(NSString* name, UIBarButtonItemStyle* out) {
  if (![name isKindOfClass:NSString.class]) return NO;
  for (NSArray* pair in BarButtonItemStylePairs()) {
    if ([pair[0] isEqualToString:name]) {
      *out = (UIBarButtonItemStyle)[pair[1] integerValue];
      return YES;
    }
  }
  return NO;
}

NSString* NameForBarButtonItemStyle(UIBarButtonItemStyle value) {
  for (NSArray* pair in BarButtonItemStylePairs()) {
    if ([pair[1] integerValue] == (NSInteger)value) return pair[0];
  }
  return nil;
}

NSString* NamesForBarButtonItemStyle(void) {
  NSMutableArray<NSString*>* names = [NSMutableArray array];
  for (NSArray* pair in BarButtonItemStylePairs()) [names addObject:pair[0]];
  return [names componentsJoinedByString:@" / "];
}

// UIBarButtonItem's event names. It is not a UIControl and has no control events, only a single
// target/action point; but the name reuses UIButton's click: JS developers switching between
// buttons and bar button items should not have to remember two names.
static NSArray<NSString*>* BarButtonEventNamesList(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ names = @[ @"click" ]; });
  return names;
}

BOOL IsBarButtonEventName(NSString* name) {
  return [name isKindOfClass:NSString.class] &&
         [BarButtonEventNamesList() containsObject:name];
}

NSString* NamesForBarButtonEvent(void) {
  return [BarButtonEventNamesList() componentsJoinedByString:@" / "];
}

// States as arguments: 'normal' is 0 and is not in the bitmask table, but it is the most common way
// to write it, so it is accepted separately. Reading state is the reverse: a mask of 0 gives
// ['normal'].
BOOL ControlStateArgFromNames(id value, UIControlState* out, id* bad) {
  *bad = nil;
  if (![value isKindOfClass:NSArray.class]) return NO;
  UIControlState mask = UIControlStateNormal;
  for (id name in (NSArray*)value) {
    if ([name isKindOfClass:NSString.class] && [name isEqualToString:@"normal"]) continue;
    UIControlState bit;
    id inner = nil;
    if (!ControlStateFromNames(@[ name ], &bit, &inner)) {
      *bad = name;
      return NO;
    }
    mask |= bit;
  }
  *out = mask;
  return YES;
}

NSString* NamesForControlStateArg(void) {
  return [@"normal / " stringByAppendingString:NamesForControlState()];
}

// Which control events carry touch points.
//
// Split by event **type**, as on the Web: MouseEvent has clientX, and KeyboardEvent does not have
// the field at all, rather than "has it, but null".
//
// Three groups:
//   touch*        carry them. Nine events
//   editing*      text editing, no touch points
//   change / click / menuaction
//                 **no fixed relation to touch points**: most come from a drag or a tap, but
//                 setting slider.value in code, or sendActionsForControlEvents, also fires them.
//                 When unsure, promise nothing
//
// The table exists only here and the JS side keeps no mirror: native attaches a payload only to
// these nine, and JS "attaches whatever payload arrives" without knowing the list.
BOOL IsTouchControlEvent(NSString* name) {
  static NSSet<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = [NSSet setWithArray:@[
      @"touchdown", @"touchdownrepeat", @"touchdraginside", @"touchdragoutside",
      @"touchdragenter", @"touchdragexit", @"touchupinside", @"touchupoutside",
      @"touchcancel",
    ]];
  });
  return [name isKindOfClass:NSString.class] && [names containsObject:name];
}

}  // namespace nacre_bridge
