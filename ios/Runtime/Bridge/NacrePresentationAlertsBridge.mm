// Handwritten C++ native bindings, extensions, and domain event/delegate glue for
// presentation-alerts:
//   - UIPresentationController, UIPopoverPresentationController
//   - UISheetPresentationControllerDetentResolutionContext, UISheetPresentationControllerDetent,
//     UISheetPresentationController
//   - UIAlertAction, UIAlertController, UIActivityViewController
//   - UIViewController.popoverPresentationController / sheetPresentationController
#import "NacreBridge.h"

#import <objc/runtime.h>

#include <cmath>
#include <string>
#include <vector>

@interface NacrePAAlertActionState : NSObject
@property(nonatomic) BOOL subscribed;
@property(nonatomic, strong) NSHashTable<UIAlertController*>* alerts;
@end

@implementation NacrePAAlertActionState
- (instancetype)init {
  if ((self = [super init])) _alerts = [NSHashTable weakObjectsHashTable];
  return self;
}
@end

@interface NacrePASheetDelegate : NSObject <UISheetPresentationControllerDelegate>
@property(nonatomic) BOOL listensDetentChange;
@end

@implementation NacrePASheetDelegate
- (void)sheetPresentationControllerDidChangeSelectedDetentIdentifier:
    (UISheetPresentationController*)sheetPresentationController {
  if (!self.listensDetentChange) return;
  nacre_bridge::NacreEmitEvent(sheetPresentationController, "UISheetPresentationController",
                               @"detentchange");
}
@end

static const void* kNacrePAAlertActionStateKey = &kNacrePAAlertActionStateKey;
static const void* kNacrePASheetDelegateKey = &kNacrePASheetDelegateKey;

namespace nacre_bridge {

struct PADetentRequest {
  id context = nil;
  BOOL resolved = NO;
  CGFloat height = 0;
};

static PADetentRequest* gPADetentRequest = nullptr;

// nacre:enum-type PAActivityType = UIActivityType
NACRE_STRING_ENUM_MAP(PAActivityType,
                      @[@"postToFacebook", UIActivityTypePostToFacebook],
                      @[@"postToTwitter", UIActivityTypePostToTwitter],
                      @[@"postToWeibo", UIActivityTypePostToWeibo],
                      @[@"message", UIActivityTypeMessage],
                      @[@"mail", UIActivityTypeMail],
                      @[@"print", UIActivityTypePrint],
                      @[@"copyToPasteboard", UIActivityTypeCopyToPasteboard],
                      @[@"assignToContact", UIActivityTypeAssignToContact],
                      @[@"saveToCameraRoll", UIActivityTypeSaveToCameraRoll],
                      @[@"addToReadingList", UIActivityTypeAddToReadingList],
                      @[@"postToFlickr", UIActivityTypePostToFlickr],
                      @[@"postToVimeo", UIActivityTypePostToVimeo],
                      @[@"postToTencentWeibo", UIActivityTypePostToTencentWeibo],
                      @[@"airDrop", UIActivityTypeAirDrop],
                      @[@"openInIBooks", UIActivityTypeOpenInIBooks],
                      @[@"markupAsPDF", UIActivityTypeMarkupAsPDF],
                      @[@"sharePlay", UIActivityTypeSharePlay],
                      @[@"collaborationInviteWithLink", UIActivityTypeCollaborationInviteWithLink],
                      @[@"collaborationCopyLink", UIActivityTypeCollaborationCopyLink],
                      @[@"addToHomeScreen", UIActivityTypeAddToHomeScreen])

static void* RequirePASelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static const char* PASourceItemClassName(id item) {
  if ([item isKindOfClass:UIBarButtonItem.class]) return "UIBarButtonItem";
  if ([item isKindOfClass:UITabBarItem.class]) return "UITabBarItem";
  if ([item isKindOfClass:UILayoutGuide.class]) return "UILayoutGuide";
  return "UIView";
}

static BOOL IsPASourceItem(id item) {
  return [item isKindOfClass:UIBarButtonItem.class] ||
         [item isKindOfClass:UITabBarItem.class] ||
         [item isKindOfClass:UIView.class] ||
         [item isKindOfClass:UILayoutGuide.class];
}

static const char* PASheetEffectClassName(UIVisualEffect* effect) {
  if ([effect isKindOfClass:UIBlurEffect.class]) return "UIBlurEffect";
  if ([effect isKindOfClass:UIVibrancyEffect.class]) return "UIVibrancyEffect";
  if (@available(iOS 26.0, *)) {
    if ([effect isKindOfClass:UIGlassEffect.class]) return "UIGlassEffect";
    if ([effect isKindOfClass:UIGlassContainerEffect.class]) return "UIGlassContainerEffect";
  }
  return "UIVisualEffect";
}

static bool ParsePAAlertActionStyle(const std::string& name, UIAlertActionStyle* out) {
  if (name == "default") { *out = UIAlertActionStyleDefault; return true; }
  if (name == "cancel") { *out = UIAlertActionStyleCancel; return true; }
  if (name == "destructive") { *out = UIAlertActionStyleDestructive; return true; }
  return false;
}

static bool ParsePAAlertControllerStyle(const std::string& name, UIAlertControllerStyle* out) {
  if (name == "actionSheet") { *out = UIAlertControllerStyleActionSheet; return true; }
  if (name == "alert") { *out = UIAlertControllerStyleAlert; return true; }
  return false;
}

static BOOL IsPAAppearanceEventName(NSString* type) {
  return [@[@"beforeappear", @"appear", @"beforedisappear", @"disappear"] containsObject:type];
}

static void NotifyPADismissedBySystem(UIViewController* page, const char* className) {
  void (^emit)(void) = ^{
    NacreEmitEvent(page, className, @"@dismissed");
  };
  if (page.presentingViewController == nil) {
    emit();
    return;
  }
  if (!page.isBeingDismissed) return;
  id<UIViewControllerTransitionCoordinator> coordinator = page.transitionCoordinator;
  BOOL queued = coordinator != nil &&
      [coordinator animateAlongsideTransition:nil
                                   completion:^(id<UIViewControllerTransitionCoordinatorContext> context) {
                                     (void)context;
                                     emit();
                                   }];
  if (!queued) emit();
}

// ---- UIPopoverPresentationController ----

static void Popover_sourceRect_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "sourceRect");
  if (!raw) return;
  UIPopoverPresentationController* popover = (__bridge UIPopoverPresentationController*)raw;
  CGRect rect = popover.sourceRect;
  if (CGRectIsNull(rect)) {
    call.ReturnNull();
    return;
  }
  double fields[] = {rect.origin.x, rect.origin.y, rect.size.width, rect.size.height};
  call.ReturnStruct("CGRect", fields, 4);
}

static void Popover_sourceRect_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "sourceRect");
  if (!raw) return;
  UIPopoverPresentationController* popover = (__bridge UIPopoverPresentationController*)raw;
  if (call.IsNullOrUndefined(0)) {
    popover.sourceRect = CGRectNull;
    return;
  }
  nacre::JsValue obj = call.Arg(0);
  double x = 0.0, y = 0.0, width = 0.0, height = 0.0;
  if (!call.ReadDoubleField(obj, "x", "sourceRect.x", &x)) return;
  if (!call.ReadDoubleField(obj, "y", "sourceRect.y", &y)) return;
  if (!call.ReadDoubleField(obj, "width", "sourceRect.width", &width)) return;
  if (!call.ReadDoubleField(obj, "height", "sourceRect.height", &height)) return;
  popover.sourceRect = CGRectMake(x, y, width, height);
}

static void Popover_sourceItem_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "sourceItem");
  if (!raw) return;
  UIPopoverPresentationController* popover = (__bridge UIPopoverPresentationController*)raw;
  id item = popover.sourceItem;
  call.ReturnOwnedNative("sourceItem",
                         {NacreKeep(item), item != nil ? PASourceItemClassName(item) : "UIView"});
}

static void Popover_sourceItem_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "sourceItem");
  if (!raw) return;
  UIPopoverPresentationController* popover = (__bridge UIPopoverPresentationController*)raw;
  if (call.IsNullOrUndefined(0)) {
    popover.sourceItem = nil;
    call.Own("sourceItem", call.Arg(0));
    return;
  }
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSObject", true, "sourceItem", &ptr)) return;
  id obj = (__bridge id)ptr;
  if (obj != nil && !IsPASourceItem(obj)) {
    call.ThrowTypeError(
        "sourceItem needs a UIBarButtonItem, UITabBarItem, UIView, UILayoutGuide or null");
    return;
  }
  popover.sourceItem = (id<UIPopoverPresentationControllerSourceItem>)obj;
  call.Own("sourceItem", call.Arg(0));
}

static void Popover_passthroughViews_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "passthroughViews");
  if (!raw) return;
  UIPopoverPresentationController* popover = (__bridge UIPopoverPresentationController*)raw;
  NSArray<UIView*>* views = popover.passthroughViews;
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> wrapped;
  refs.reserve(views.count);
  wrapped.reserve(views.count);
  for (UIView* view in views) {
    nacre::NativeObjectRef ref{NacreKeep(view), "UIView"};
    refs.push_back(ref);
    wrapped.push_back(call.WrapObject(ref));
  }
  call.OwnAll("passthroughViews", wrapped);
  call.ReturnNativeArray(refs);
}

static void Popover_passthroughViews_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "passthroughViews");
  if (!raw) return;
  UIPopoverPresentationController* popover = (__bridge UIPopoverPresentationController*)raw;
  bool is_null = false;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "passthroughViews", true, &is_null, &items)) return;
  if (is_null) {
    popover.passthroughViews = nil;
    call.OwnAll("passthroughViews", {});
    return;
  }
  NSMutableArray<UIView*>* views = [NSMutableArray arrayWithCapacity:items.size()];
  for (nacre::JsValue item : items) {
    void* ptr = nullptr;
    if (!call.AsNativeValue(item, "UIView", false, "passthroughViews", &ptr)) return;
    [views addObject:(__bridge UIView*)ptr];
  }
  popover.passthroughViews = views.count > 0 ? views : nil;
  call.OwnAll("passthroughViews", items);
}

// ---- UISheetPresentationControllerDetentResolutionContext ----

static void SheetContext_containerTraitCollection_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "containerTraitCollection");
  if (!raw) return;
  id<UISheetPresentationControllerDetentResolutionContext> ctx = (__bridge id)raw;
  call.ReturnOwnedNative("containerTraitCollection",
                         {NacreKeep(ctx.containerTraitCollection), "UITraitCollection"});
}

static void SheetContext_maximumDetentValue_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "maximumDetentValue");
  if (!raw) return;
  id<UISheetPresentationControllerDetentResolutionContext> ctx = (__bridge id)raw;
  call.ReturnNumber(static_cast<double>(ctx.maximumDetentValue));
}

// ---- UISheetPresentationControllerDetent ----

static void SheetDetent_identifier_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "identifier");
  if (!raw) return;
  UISheetPresentationControllerDetent* detent = (__bridge UISheetPresentationControllerDetent*)raw;
  if (@available(iOS 16.0, *)) {
    call.ReturnUtf16(Utf16FromNSString(detent.identifier ?: @""));
    return;
  }
  call.ReturnUndefined();
}

static void SheetDetent_backgroundEffect_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "backgroundEffect");
  if (!raw) return;
  UISheetPresentationControllerDetent* detent = (__bridge UISheetPresentationControllerDetent*)raw;
  if (@available(iOS 26.1, *)) {
    UIVisualEffect* effect = detent.backgroundEffect;
    call.ReturnOwnedNative(
        "backgroundEffect",
        {NacreKeep(effect), effect != nil ? PASheetEffectClassName(effect) : "UIVisualEffect"});
    return;
  }
  call.ReturnUndefined();
}

static void SheetDetent_backgroundEffect_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "backgroundEffect");
  if (!raw) return;
  UISheetPresentationControllerDetent* detent = (__bridge UISheetPresentationControllerDetent*)raw;
  if (@available(iOS 26.1, *)) {
    void* eff_ptr = nullptr;
    if (!call.AsNativeSetter(0, "UIVisualEffect", true, "backgroundEffect", &eff_ptr)) return;
    detent.backgroundEffect = (__bridge UIVisualEffect*)eff_ptr;
    call.Own("backgroundEffect", call.Arg(0));
    return;
  }
  call.ThrowError("NotSupportedError", "backgroundEffect requires iOS 26.1+");
}

static void SheetDetent_resolvedValueInContext(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "resolvedValueInContext");
  if (!raw) return;
  UISheetPresentationControllerDetent* detent = (__bridge UISheetPresentationControllerDetent*)raw;
  void* ctx_ptr = nullptr;
  if (!call.AsNative(0, "UISheetPresentationControllerDetentResolutionContext", false,
                     "resolvedValueInContext", &ctx_ptr)) {
    return;
  }
  id<UISheetPresentationControllerDetentResolutionContext> ctx = (__bridge id)ctx_ptr;
  if (@available(iOS 16.0, *)) {
    CGFloat v = [detent resolvedValueInContext:ctx];
    if (!std::isfinite(v) || v == UISheetPresentationControllerDetentInactive) {
      call.ReturnNull();
    } else {
      call.ReturnNumber(static_cast<double>(v));
    }
    return;
  }
  call.ReturnUndefined();
}

// ---- UISheetPresentationController ----

static void Sheet_preferredCornerRadius_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "preferredCornerRadius");
  if (!raw) return;
  UISheetPresentationController* sheet = (__bridge UISheetPresentationController*)raw;
  CGFloat r = sheet.preferredCornerRadius;
  if (r == UISheetPresentationControllerAutomaticDimension) {
    call.ReturnNull();
  } else {
    call.ReturnNumber(static_cast<double>(r));
  }
}

static void Sheet_preferredCornerRadius_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "preferredCornerRadius");
  if (!raw) return;
  UISheetPresentationController* sheet = (__bridge UISheetPresentationController*)raw;
  if (call.IsNullOrUndefined(0)) {
    sheet.preferredCornerRadius = UISheetPresentationControllerAutomaticDimension;
    return;
  }
  if (!call.IsNumberValue(call.Arg(0))) {
    call.ThrowTypeError("preferredCornerRadius must be a number or null");
    return;
  }
  double r = 0.0;
  if (!call.AsDouble(0, "preferredCornerRadius", &r)) return;
  if (r < 0.0) {
    call.ThrowError("RangeError", "preferredCornerRadius must be a non-negative number or null");
    return;
  }
  sheet.preferredCornerRadius = static_cast<CGFloat>(r);
}

static void Sheet_detents_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "detents");
  if (!raw) return;
  UISheetPresentationController* sheet = (__bridge UISheetPresentationController*)raw;
  NSArray<UISheetPresentationControllerDetent*>* detents = sheet.detents;
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> wrapped;
  refs.reserve(detents.count);
  wrapped.reserve(detents.count);
  for (UISheetPresentationControllerDetent* d in detents) {
    nacre::NativeObjectRef ref{NacreKeep(d), "UISheetPresentationControllerDetent"};
    refs.push_back(ref);
    wrapped.push_back(call.WrapObject(ref));
  }
  call.OwnAll("detents", wrapped);
  call.ReturnNativeArray(refs);
}

static void Sheet_detents_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "detents");
  if (!raw) return;
  UISheetPresentationController* sheet = (__bridge UISheetPresentationController*)raw;
  bool is_null = false;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "detents", false, &is_null, &items)) return;
  if (items.empty()) {
    call.ThrowError("RangeError", "detents cannot be empty");
    return;
  }
  NSMutableArray<UISheetPresentationControllerDetent*>* list =
      [NSMutableArray arrayWithCapacity:items.size()];
  for (nacre::JsValue item : items) {
    void* ptr = nullptr;
    if (!call.AsNativeValue(item, "UISheetPresentationControllerDetent", false, "detents", &ptr)) {
      return;
    }
    [list addObject:(__bridge UISheetPresentationControllerDetent*)ptr];
  }
  sheet.detents = list;
  call.OwnAll("detents", items);
}

static void Sheet_selectedDetentIdentifier_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "selectedDetentIdentifier");
  if (!raw) return;
  UISheetPresentationController* sheet = (__bridge UISheetPresentationController*)raw;
  NSString* s = sheet.selectedDetentIdentifier;
  if (s == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(s));
}

static void Sheet_selectedDetentIdentifier_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "selectedDetentIdentifier");
  if (!raw) return;
  UISheetPresentationController* sheet = (__bridge UISheetPresentationController*)raw;
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &is_null, &u16)) return;
  sheet.selectedDetentIdentifier = is_null ? nil : NSStringFromUtf16(u16);
}

static void Sheet_largestUndimmedDetentIdentifier_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "largestUndimmedDetentIdentifier");
  if (!raw) return;
  UISheetPresentationController* sheet = (__bridge UISheetPresentationController*)raw;
  NSString* s = sheet.largestUndimmedDetentIdentifier;
  if (s == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(s));
}

static void Sheet_largestUndimmedDetentIdentifier_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "largestUndimmedDetentIdentifier");
  if (!raw) return;
  UISheetPresentationController* sheet = (__bridge UISheetPresentationController*)raw;
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &is_null, &u16)) return;
  sheet.largestUndimmedDetentIdentifier = is_null ? nil : NSStringFromUtf16(u16);
}

// ---- UIAlertAction ----

static void AlertAction_Static_actionWithTitle(nacre::NativeCall& call, void*) {
  NSString* title = @"";
  if (call.ArgCount() >= 1 && !call.IsNullOrUndefined(0)) {
    std::u16string u16;
    if (!call.AsUtf16(0, &u16)) return;
    title = NSStringFromUtf16(u16);
  }
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(1) || !call.IsObjectValue(call.Arg(1)) ||
      !call.HasField(1, "style")) {
    call.ThrowTypeError("UIAlertAction.actionWithTitle needs { style }");
    return;
  }
  std::string style_str;
  if (!call.ReadStringField(call.Arg(1), "style", &style_str)) return;
  UIAlertActionStyle style = UIAlertActionStyleDefault;
  if (!ParsePAAlertActionStyle(style_str, &style)) {
    call.ThrowTypeError("unknown enum value '" + style_str +
                        "' for style; expected one of default, cancel, destructive");
    return;
  }
  NacrePAAlertActionState* state = [NacrePAAlertActionState new];
  UIAlertAction* action =
      [UIAlertAction actionWithTitle:title
                               style:style
                             handler:^(UIAlertAction* fired) {
                               if (state.subscribed) {
                                 NacreEmitEvent(fired, "UIAlertAction", @"click");
                               }
                               for (UIAlertController* alert in state.alerts.allObjects) {
                                 NotifyPADismissedBySystem(alert, "UIAlertController");
                               }
                             }];
  objc_setAssociatedObject(action, kNacrePAAlertActionStateKey, state,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  call.ReturnNative({NacreKeep(action), "UIAlertAction"});
}

static void AlertAction_title_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "title");
  if (!raw) return;
  UIAlertAction* action = (__bridge UIAlertAction*)raw;
  call.ReturnUtf16(Utf16FromNSString(action.title ?: @""));
}

// ---- UIAlertController ----

static void AlertController_Static_alertControllerWithTitle(nacre::NativeCall& call, void*) {
  bool title_null = false;
  std::u16string title_u16;
  if (!call.AsUtf16OrNull(0, &title_null, &title_u16)) return;
  NSString* title = title_null ? nil : NSStringFromUtf16(title_u16);

  if (call.ArgCount() < 2 || call.IsNullOrUndefined(1) || !call.IsObjectValue(call.Arg(1)) ||
      !call.HasField(1, "preferredStyle")) {
    call.ThrowTypeError("UIAlertController.alertControllerWithTitle needs { preferredStyle }");
    return;
  }
  nacre::JsValue opts = call.Arg(1);

  NSString* message = nil;
  if (call.HasField(1, "message")) {
    nacre::JsValue msg_val = call.Field(opts, "message");
    if (call.DescribeValue(msg_val) != "null") {
      std::u16string msg_u16;
      if (!call.AsUtf16Value(msg_val, &msg_u16)) return;
      message = NSStringFromUtf16(msg_u16);
    }
  }

  std::string style_str;
  if (!call.ReadStringField(opts, "preferredStyle", &style_str)) return;
  UIAlertControllerStyle style = UIAlertControllerStyleAlert;
  if (!ParsePAAlertControllerStyle(style_str, &style)) {
    call.ThrowTypeError("unknown enum value '" + style_str +
                        "' for preferredStyle; expected one of actionSheet, alert");
    return;
  }

  UIAlertController* alert = [UIAlertController alertControllerWithTitle:title
                                                                 message:message
                                                          preferredStyle:style];
  call.ReturnNative({NacreKeep(alert), "UIAlertController"});
}

static void AlertController_actions_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "actions");
  if (!raw) return;
  UIAlertController* alert = (__bridge UIAlertController*)raw;
  NSArray<UIAlertAction*>* actions = alert.actions;
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> wrapped;
  refs.reserve(actions.count);
  wrapped.reserve(actions.count);
  for (UIAlertAction* action in actions) {
    nacre::NativeObjectRef ref{NacreKeep(action), "UIAlertAction"};
    refs.push_back(ref);
    wrapped.push_back(call.WrapObject(ref));
  }
  call.OwnAll("actions", wrapped);
  call.ReturnNativeArray(refs);
}

static void AlertController_addAction(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "addAction");
  if (!raw) return;
  UIAlertController* alert = (__bridge UIAlertController*)raw;
  void* ptr = nullptr;
  if (!call.AsNative(0, "UIAlertAction", false, "addAction", &ptr)) return;
  UIAlertAction* action = (__bridge UIAlertAction*)ptr;
  if (action.style == UIAlertActionStyleCancel) {
    for (UIAlertAction* existing in alert.actions) {
      if (existing.style == UIAlertActionStyleCancel) {
        call.ThrowTypeError("addAction: an alert can have only one action with the cancel style");
        return;
      }
    }
  }
  [alert addAction:action];
  NacrePAAlertActionState* state = objc_getAssociatedObject(action, kNacrePAAlertActionStateKey);
  [state.alerts addObject:alert];
  call.OwnOne("actions", call.Arg(0));
  call.ReturnUndefined();
}

static void AlertController_preferredAction_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "preferredAction");
  if (!raw) return;
  UIAlertController* alert = (__bridge UIAlertController*)raw;
  call.ReturnOwnedNative("preferredAction",
                         {NacreKeep(alert.preferredAction), "UIAlertAction"});
}

static void AlertController_preferredAction_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "preferredAction");
  if (!raw) return;
  UIAlertController* alert = (__bridge UIAlertController*)raw;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIAlertAction", true, "preferredAction", &ptr)) return;
  UIAlertAction* action = (__bridge UIAlertAction*)ptr;
  if (action != nil && ![alert.actions containsObject:action]) {
    call.ThrowTypeError(
        "preferredAction must be one of this alert's actions; add it with addAction() first");
    return;
  }
  alert.preferredAction = action;
  call.Own("preferredAction", call.Arg(0));
}

static void AlertController_textFields_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "textFields");
  if (!raw) return;
  UIAlertController* alert = (__bridge UIAlertController*)raw;
  NSArray<UITextField*>* fields = alert.textFields;
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> wrapped;
  refs.reserve(fields.count);
  wrapped.reserve(fields.count);
  for (UITextField* field in fields) {
    nacre::NativeObjectRef ref{NacreKeep(field), "UITextField"};
    refs.push_back(ref);
    wrapped.push_back(call.WrapObject(ref));
  }
  call.OwnAll("textFields", wrapped);
  call.ReturnNativeArray(refs);
}

static void AlertController_addTextField(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "addTextField");
  if (!raw) return;
  UIAlertController* alert = (__bridge UIAlertController*)raw;
  if (alert.preferredStyle != UIAlertControllerStyleAlert) {
    call.ThrowTypeError(
        "addTextField: text fields can only be added to an alert whose preferredStyle is \"alert\"");
    return;
  }
  [alert addTextFieldWithConfigurationHandler:nil];
  NSArray<UITextField*>* fields = alert.textFields;
  std::vector<nacre::JsValue> wrapped;
  wrapped.reserve(fields.count);
  for (UITextField* field in fields) {
    wrapped.push_back(call.WrapObject({NacreKeep(field), "UITextField"}));
  }
  call.OwnAll("textFields", wrapped);
  if (wrapped.empty()) {
    call.ReturnNull();
  } else {
    call.ReturnValue(wrapped.back());
  }
}

// ---- UIActivityViewController ----

void NacrePresentationAlerts_UIActivityViewController_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1) {
    call.ThrowTypeError("new UIActivityViewController: activityItems is required");
    return;
  }
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("new UIActivityViewController: options must be an object");
      return;
    }
    if (call.HasField(1, "applicationActivities")) {
      nacre::JsValue app_acts = call.Field(call.Arg(1), "applicationActivities");
      if (call.DescribeValue(app_acts) != "null") {
        call.ThrowTypeError(
            "new UIActivityViewController: applicationActivities is not supported yet");
        return;
      }
    }
  }

  bool is_null = false;
  std::vector<nacre::JsValue> raw_items;
  if (!call.AsJsArray(0, "activityItems", false, &is_null, &raw_items)) return;

  NSMutableArray* items = [NSMutableArray arrayWithCapacity:raw_items.size()];
  std::vector<nacre::JsValue> owned_images;

  for (size_t i = 0; i < raw_items.size(); i++) {
    nacre::JsValue elem = raw_items[i];
    if (call.IsStringValue(elem) || call.IsNumberValue(elem) || call.IsBoolValue(elem)) {
      std::u16string u16;
      if (!call.AsUtf16Value(elem, &u16)) return;
      [items addObject:NSStringFromUtf16(u16)];
      continue;
    }
    if (call.IsObjectValue(elem)) {
      nacre::JsValue text_val = call.Field(elem, "text");
      if (call.DescribeValue(text_val) != "undefined") {
        std::u16string u16;
        if (!call.AsUtf16Value(text_val, &u16)) return;
        [items addObject:NSStringFromUtf16(u16)];
        continue;
      }
      nacre::JsValue url_val = call.Field(elem, "url");
      if (call.DescribeValue(url_val) != "undefined") {
        std::u16string u16;
        if (!call.AsUtf16Value(url_val, &u16)) return;
        NSURL* parsed = [NSURL URLWithString:NSStringFromUtf16(u16)];
        if (parsed == nil) {
          call.ThrowTypeError("activityItems[" + std::to_string(i) +
                              "] must be a string, a URL or a UIImage");
          return;
        }
        [items addObject:parsed];
        continue;
      }
      void* img_ptr = nullptr;
      if (!call.AsNativeValue(elem, "UIImage", false, nullptr, &img_ptr)) {
        call.ThrowTypeError("activityItems[" + std::to_string(i) +
                            "] must be a string, a URL or a UIImage, got " +
                            call.DescribeValue(elem));
        return;
      }
      [items addObject:(__bridge UIImage*)img_ptr];
      owned_images.push_back(elem);
      continue;
    }
    call.ThrowTypeError("activityItems[" + std::to_string(i) +
                        "] must be a string, a URL or a UIImage, got " +
                        call.DescribeValue(elem));
    return;
  }

  UIActivityViewController* sheet =
      [[UIActivityViewController alloc] initWithActivityItems:items
                                        applicationActivities:nil];
  __weak UIActivityViewController* weakSheet = sheet;
  sheet.completionWithItemsHandler =
      ^(UIActivityType activityType, BOOL completed, NSArray* returnedItems,
        NSError* activityError) {
        (void)returnedItems;
        UIActivityViewController* strongSheet = weakSheet;
        if (strongSheet == nil) return;
        id type = NSNull.null;
        if (activityType != nil) type = NameForPAActivityType(activityType) ?: activityType;
        id failure = NSNull.null;
        if (activityError != nil) {
          failure = @{
            @"message": activityError.localizedDescription ?: @"",
            @"code": @(activityError.code),
            @"domain": activityError.domain ?: @"",
          };
        }
        NSDictionary* result = @{
          @"activityType": type,
          @"completed": @(completed),
          @"activityError": failure,
        };
        NacreEmitEventWithJSON(strongSheet, "UIActivityViewController", @"complete",
                               @(EncodeJSON(result).c_str()),
                               "UIActivityViewControllerCompletionEvent");
        NotifyPADismissedBySystem(strongSheet, "UIActivityViewController");
      };
  call.BindSelf({NacreKeep(sheet), "UIActivityViewController"});
  for (nacre::JsValue img_val : owned_images) call.OwnOne("activityItems", img_val);
}

static void Activity_excludedActivityTypes_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "excludedActivityTypes");
  if (!raw) return;
  UIActivityViewController* sheet = (__bridge UIActivityViewController*)raw;
  NSArray<UIActivityType>* excluded = sheet.excludedActivityTypes;
  if (excluded == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<std::string> names;
  names.reserve(excluded.count);
  for (UIActivityType type in excluded) {
    NSString* mapped = NameForPAActivityType(type) ?: type;
    names.push_back(mapped.UTF8String);
  }
  call.ReturnStringArray(names);
}

static void Activity_excludedActivityTypes_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "excludedActivityTypes");
  if (!raw) return;
  UIActivityViewController* sheet = (__bridge UIActivityViewController*)raw;
  if (call.IsNullOrUndefined(0)) {
    sheet.excludedActivityTypes = nil;
    return;
  }
  std::vector<std::string> names;
  if (!call.AsStringArray(0, "excludedActivityTypes", &names)) return;
  NSMutableArray<UIActivityType>* types = [NSMutableArray arrayWithCapacity:names.size()];
  for (const std::string& name : names) {
    UIActivityType type = PAActivityTypeFromName(@(name.c_str()));
    if (type == nil) {
      call.Warn("unknown enum value '" + name +
                "' for excludedActivityTypes; expected one of " +
                std::string(NamesForPAActivityType().UTF8String ?: "") + ", ignored");
      return;
    }
    [types addObject:type];
  }
  sheet.excludedActivityTypes = types;
}

// ---- UIViewController extensions ----

static void Controller_popoverPresentationController_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "popoverPresentationController");
  if (!raw) return;
  UIViewController* vc = (__bridge UIViewController*)raw;
  call.ReturnOwnedNative("popoverPresentationController",
                         {NacreKeep(vc.popoverPresentationController),
                          "UIPopoverPresentationController"});
}

static void Controller_sheetPresentationController_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequirePASelf(call, "sheetPresentationController");
  if (!raw) return;
  UIViewController* vc = (__bridge UIViewController*)raw;
  call.ReturnOwnedNative("sheetPresentationController",
                         {NacreKeep(vc.sheetPresentationController),
                          "UISheetPresentationController"});
}

// ---- NacreDomain channels (detent @resolve, animateChanges, event subscriptions) ----

static nacre::NativeObjectRef ReadPresentationAlertsInternalObject(id object,
                                                                   const std::string& name) {
  if ([object isKindOfClass:UISheetPresentationControllerDetent.class] &&
      name == "@currentContext") {
    if (gPADetentRequest == nullptr || gPADetentRequest->context == nil) return {};
    return {NacreKeep(gPADetentRequest->context),
            "UISheetPresentationControllerDetentResolutionContext"};
  }
  return {};
}

static bool CallPresentationAlertsInternal(id object, NSString* sel, const NacreArgs& args,
                                         std::string* out, std::string* error) {
  if ([object isKindOfClass:UISheetPresentationController.class] &&
      [sel isEqualToString:@"animateChanges:"]) {
    NSInteger blockId = NACRE_INT(args.value(0), @"animateChanges");
    [((UISheetPresentationController*)object) animateChanges:^{
      NacreCallBlock(blockId, @"[]");
    }];
    *out = "null";
    return true;
  }
  if ([object isKindOfClass:UISheetPresentationControllerDetent.class] &&
      [sel isEqualToString:@"nacre:provideDetentHeight:"]) {
    id val = args.value(0);
    if (gPADetentRequest != nullptr) {
      if (val != nil && val != NSNull.null && [val isKindOfClass:NSNumber.class]) {
        double h = SafeNumber(val);
        if (std::isfinite(h) && h > 0.0) {
          gPADetentRequest->resolved = YES;
          gPADetentRequest->height = (CGFloat)h;
        }
      }
    }
    *out = "null";
    return true;
  }
  return false;
}

static bool PresentationAlertsClassCallObject(const std::string& className, NSString* sel,
                                              const NacreArgs& args,
                                              nacre::NativeObjectRef* out, std::string* error) {
  if (className != "UISheetPresentationControllerDetent") return false;
  if ([sel isEqualToString:@"customDetentWithIdentifier:height:"]) {
    id rawId = args.value(0);
    NSString* ident = [rawId isKindOfClass:NSString.class] ? rawId : nil;
    id rawHeight = args.value(1);
    if (![rawHeight isKindOfClass:NSNumber.class]) {
      *error = "customDetent: height must be a number";
      return true;
    }
    double h = SafeNumber(rawHeight);
    if (!std::isfinite(h) || h <= 0.0) {
      *error = NacreNamedError(@"RangeError", @"customDetent: height must be a positive number");
      return true;
    }
    if (@available(iOS 16.0, *)) {
      UISheetPresentationControllerDetent* detent = [UISheetPresentationControllerDetent
          customDetentWithIdentifier:ident
                            resolver:^CGFloat(
                                id<UISheetPresentationControllerDetentResolutionContext> ctx) {
                              (void)ctx;
                              return (CGFloat)h;
                            }];
      *out = {NacreKeep(detent), "UISheetPresentationControllerDetent"};
    } else {
      *error = NacreNamedError(@"NotSupportedError", @"customDetent requires iOS 16+");
    }
    return true;
  }
  if ([sel isEqualToString:@"customDetentWithIdentifier:resolver"]) {
    id rawId = args.value(0);
    NSString* ident = [rawId isKindOfClass:NSString.class] ? rawId : nil;
    if (@available(iOS 16.0, *)) {
      __block __weak UISheetPresentationControllerDetent* weakDetent = nil;
      UISheetPresentationControllerDetent* detent = [UISheetPresentationControllerDetent
          customDetentWithIdentifier:ident
                            resolver:^CGFloat(
                                id<UISheetPresentationControllerDetentResolutionContext> ctx) {
                              PADetentRequest req;
                              req.context = ctx;
                              req.resolved = NO;
                              req.height = UISheetPresentationControllerDetentInactive;
                              PADetentRequest* outer = gPADetentRequest;
                              gPADetentRequest = &req;
                              UISheetPresentationControllerDetent* strong = weakDetent;
                              if (strong != nil) {
                                NacreEmitEventSync(strong, "UISheetPresentationControllerDetent",
                                                   @"@resolve", nil);
                              }
                              gPADetentRequest = outer;
                              return req.resolved ? req.height
                                                  : UISheetPresentationControllerDetentInactive;
                            }];
      weakDetent = detent;
      *out = {NacreKeep(detent), "UISheetPresentationControllerDetent"};
    } else {
      *error = NacreNamedError(@"NotSupportedError", @"customDetent requires iOS 16+");
    }
    return true;
  }
  return false;
}

static NacreSubscribed PresentationAlertsSubscribe(id object, NSString* type, BOOL on,
                                                   std::string* error) {
  if ([object isKindOfClass:UISheetPresentationController.class]) {
    if (![type isEqualToString:@"detentchange"]) return NacreSubscribed::UnknownEvent;
    UISheetPresentationController* sheet = (UISheetPresentationController*)object;
    NacrePASheetDelegate* part = objc_getAssociatedObject(sheet, kNacrePASheetDelegateKey);
    if (on) {
      if (part == nil) {
        part = [NacrePASheetDelegate new];
        objc_setAssociatedObject(sheet, kNacrePASheetDelegateKey, part,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
      part.listensDetentChange = YES;
      NacreAddDelegatePart(sheet, part);
    } else if (part != nil) {
      part.listensDetentChange = NO;
      NacreRemoveDelegatePart(sheet, part);
      objc_setAssociatedObject(sheet, kNacrePASheetDelegateKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    return true;
  }

  if ([object isKindOfClass:UIAlertAction.class]) {
    if (![type isEqualToString:@"click"]) return NacreSubscribed::UnknownEvent;
    NacrePAAlertActionState* state = objc_getAssociatedObject(object, kNacrePAAlertActionStateKey);
    if (state == nil) {
      *error = "addEventListener: this UIAlertAction was not created by "
               "UIAlertAction.actionWithTitle, so it cannot report taps";
      return true;
    }
    state.subscribed = on;
    return true;
  }

  if ([object isKindOfClass:UIActivityViewController.class]) {
    if ([type isEqualToString:@"complete"]) return true;
    if ([type hasPrefix:@"@"] || IsPresentationEventName(type) || IsPAAppearanceEventName(type)) {
      return false;
    }
    return NacreSubscribed::UnknownEvent;
  }

  if ([object isKindOfClass:UIAlertController.class]) {
    if ([type isEqualToString:@"@dismissed"]) return true;
    if (IsPAAppearanceEventName(type)) return false;
    return NacreSubscribed::UnknownEvent;
  }

  return false;
}

}  // namespace nacre_bridge

@interface NacrePresentationAlertsBridgeRegistration : NSObject
@end

@implementation NacrePresentationAlertsBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;

  {
    NacreDomain d;
    d.name = "presentation-alerts";
    d.classes = {
        UISheetPresentationController.class,
        UISheetPresentationControllerDetent.class,
        UIAlertAction.class,
        UIAlertController.class,
        UIActivityViewController.class,
    };
    d.readObject = ReadPresentationAlertsInternalObject;
    d.call = CallPresentationAlertsInternal;
    d.classCallObject = PresentationAlertsClassCallObject;
    d.subscribe = PresentationAlertsSubscribe;
    NacreRegisterDomain(std::move(d));
  }

  {
    nacre::NativeClassDef d;
    d.name = "UISheetPresentationControllerDetentResolutionContext";
    d.super_name = "NSObject";
    d.constructable = false;
    d.unconstructable_hint = "is created by the runtime, not by new";
    d.properties.push_back(
        {"containerTraitCollection", SheetContext_containerTraitCollection_Get, nullptr, nullptr});
    d.properties.push_back(
        {"maximumDetentValue", SheetContext_maximumDetentValue_Get, nullptr, nullptr});
    NacreRegisterNativeClass(std::move(d));
  }

  nacre_bridge::NacreExtendNativeClass(
      "UIPopoverPresentationController",
      {
          {"sourceRect", Popover_sourceRect_Get, Popover_sourceRect_Set, nullptr},
          {"sourceItem", Popover_sourceItem_Get, Popover_sourceItem_Set, nullptr},
          {"passthroughViews", Popover_passthroughViews_Get, Popover_passthroughViews_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UISheetPresentationControllerDetent",
      {
          {"identifier", SheetDetent_identifier_Get, nullptr, nullptr},
          {"backgroundEffect", SheetDetent_backgroundEffect_Get, SheetDetent_backgroundEffect_Set,
           nullptr},
      },
      {
          {"resolvedValueInContext", SheetDetent_resolvedValueInContext, nullptr},
      },
      {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UISheetPresentationController",
      {
          {"preferredCornerRadius", Sheet_preferredCornerRadius_Get,
           Sheet_preferredCornerRadius_Set, nullptr},
          {"detents", Sheet_detents_Get, Sheet_detents_Set, nullptr},
          {"selectedDetentIdentifier", Sheet_selectedDetentIdentifier_Get,
           Sheet_selectedDetentIdentifier_Set, nullptr},
          {"largestUndimmedDetentIdentifier", Sheet_largestUndimmedDetentIdentifier_Get,
           Sheet_largestUndimmedDetentIdentifier_Set, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UIAlertAction",
      {
          {"title", AlertAction_title_Get, nullptr, nullptr},
      },
      {}, {},
      {
          {"actionWithTitle", AlertAction_Static_actionWithTitle, nullptr},
      });

  nacre_bridge::NacreExtendNativeClass(
      "UIAlertController",
      {
          {"actions", AlertController_actions_Get, nullptr, nullptr},
          {"preferredAction", AlertController_preferredAction_Get,
           AlertController_preferredAction_Set, nullptr},
          {"textFields", AlertController_textFields_Get, nullptr, nullptr},
      },
      {
          {"addAction", AlertController_addAction, nullptr},
          {"addTextField", AlertController_addTextField, nullptr},
      },
      {},
      {
          {"alertControllerWithTitle", AlertController_Static_alertControllerWithTitle, nullptr},
      });

  nacre_bridge::NacreExtendNativeClass(
      "UIActivityViewController",
      {
          {"excludedActivityTypes", Activity_excludedActivityTypes_Get,
           Activity_excludedActivityTypes_Set, nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UIViewController",
      {
          {"popoverPresentationController", Controller_popoverPresentationController_Get, nullptr,
           nullptr},
          {"sheetPresentationController", Controller_sheetPresentationController_Get, nullptr,
           nullptr},
      },
      {}, {}, {});
}
@end
