// Handwritten bridges for NSCursor and NSTrackingArea on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>

@interface NacreTrackingOwner : NSObject
@property(nonatomic, weak) NSTrackingArea* area;
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreTrackingOwner

- (void)dispatch:(NSString*)type event:(NSEvent*)event {
  NSTrackingArea* area = self.area;
  if (area == nil || ![self.types containsObject:type]) return;
  nacre_bridge::NacreEmitEventWithObject(area, "NSTrackingArea", type, event, "NSEvent",
                                         "NSTrackingAreaEvent");
}

- (void)mouseEntered:(NSEvent*)event { [self dispatch:@"mouseenter" event:event]; }
- (void)mouseExited:(NSEvent*)event { [self dispatch:@"mouseexit" event:event]; }
- (void)mouseMoved:(NSEvent*)event { [self dispatch:@"mousemove" event:event]; }
- (void)cursorUpdate:(NSEvent*)event { [self dispatch:@"cursorupdate" event:event]; }

@end

static const void* kNacreTrackingOwnerKey = &kNacreTrackingOwnerKey;

namespace nacre_bridge {

static NSDictionary<NSString*, NSNumber*>* TrackingOptionsTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"mouseEnteredAndExited": @(NSTrackingMouseEnteredAndExited),
      @"mouseMoved": @(NSTrackingMouseMoved),
      @"cursorUpdate": @(NSTrackingCursorUpdate),
      @"activeWhenFirstResponder": @(NSTrackingActiveWhenFirstResponder),
      @"activeInKeyWindow": @(NSTrackingActiveInKeyWindow),
      @"activeInActiveApp": @(NSTrackingActiveInActiveApp),
      @"activeAlways": @(NSTrackingActiveAlways),
      @"assumeInside": @(NSTrackingAssumeInside),
      @"inVisibleRect": @(NSTrackingInVisibleRect),
      @"enabledDuringMouseDrag": @(NSTrackingEnabledDuringMouseDrag),
    };
  });
  return table;
}

static bool TrackingOptionsFromNames(const std::vector<std::string>& names,
                                     NSTrackingAreaOptions* out, std::string* bad) {
  NSTrackingAreaOptions opts = 0;
  NSDictionary<NSString*, NSNumber*>* table = TrackingOptionsTable();
  for (const std::string& n : names) {
    NSNumber* val = table[@(n.c_str())];
    if (val == nil) {
      if (bad) *bad = n;
      return false;
    }
    opts |= (NSTrackingAreaOptions)[val unsignedIntegerValue];
  }
  *out = opts;
  return true;
}

void NacreTrackingArea_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(0) || call.IsNullOrUndefined(1)) {
    call.ThrowTypeError("new NSTrackingArea requires (rect, { options })");
    return;
  }
  nacre::JsValue rObj = call.Arg(0);
  if (!call.IsObjectValue(rObj)) {
    call.ThrowTypeError("NSTrackingArea rect must be a CGRect");
    return;
  }
  double x = 0, y = 0, w = 0, h = 0;
  if (!call.ReadDoubleField(rObj, "x", "rect.x", &x)) return;
  if (!call.ReadDoubleField(rObj, "y", "rect.y", &y)) return;
  if (!call.ReadDoubleField(rObj, "width", "rect.width", &w)) return;
  if (!call.ReadDoubleField(rObj, "height", "rect.height", &h)) return;

  nacre::JsValue optsObj = call.Arg(1);
  if (!call.HasField(1, "options")) {
    call.ThrowTypeError("new NSTrackingArea requires { options }");
    return;
  }
  std::vector<std::string> optNames;
  if (!call.ReadStringArrayField(optsObj, "options", "options", &optNames)) return;
  NSTrackingAreaOptions opts = 0;
  std::string badOpt;
  if (!TrackingOptionsFromNames(optNames, &opts, &badOpt)) {
    call.ThrowTypeError("unknown NSTrackingAreaOptions '" + badOpt + "'");
    return;
  }

  NacreTrackingOwner* owner = [NacreTrackingOwner new];
  owner.types = [NSMutableSet set];
  NSTrackingArea* area = [[NSTrackingArea alloc] initWithRect:CGRectMake(x, y, w, h)
                                                      options:opts
                                                        owner:owner
                                                     userInfo:nil];
  owner.area = area;
  objc_setAssociatedObject(area, kNacreTrackingOwnerKey, owner, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  call.BindSelf({NacreKeep(area), "NSTrackingArea"});
}

void NacreCursor_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(0) || call.IsNullOrUndefined(1)) {
    call.ThrowTypeError("new NSCursor requires (image, { hotSpot })");
    return;
  }
  void* imgPtr = nullptr;
  if (!call.AsNative(0, "NSImage", false, "NSCursor image", &imgPtr)) return;
  if (!call.HasField(1, "hotSpot")) {
    call.ThrowTypeError("new NSCursor requires { hotSpot }");
    return;
  }
  CGPoint hotSpot;
  if (!ReadBridgeCGPointValue(call, call.Field(call.Arg(1), "hotSpot"), "hotSpot", &hotSpot, true)) {
    return;
  }
  NSCursor* cursor = [[NSCursor alloc] initWithImage:(__bridge NSImage*)imgPtr hotSpot:hotSpot];
  call.BindSelf({NacreKeep(cursor), "NSCursor"});
}

#define NACRE_STATIC_CURSOR(Prop)                                          \
  static void Cursor_Static_##Prop##_Get(nacre::NativeCall& call, void*) { \
    NSCursor* c = NSCursor.Prop;                                           \
    if (c == nil) call.ReturnNull();                                       \
    else call.ReturnNative({NacreKeep(c), "NSCursor"});                    \
  }

NACRE_STATIC_CURSOR(currentCursor)
NACRE_STATIC_CURSOR(currentSystemCursor)
NACRE_STATIC_CURSOR(arrowCursor)
NACRE_STATIC_CURSOR(IBeamCursor)
NACRE_STATIC_CURSOR(IBeamCursorForVerticalLayout)
NACRE_STATIC_CURSOR(pointingHandCursor)
NACRE_STATIC_CURSOR(closedHandCursor)
NACRE_STATIC_CURSOR(openHandCursor)
NACRE_STATIC_CURSOR(crosshairCursor)
NACRE_STATIC_CURSOR(disappearingItemCursor)
NACRE_STATIC_CURSOR(operationNotAllowedCursor)
NACRE_STATIC_CURSOR(dragLinkCursor)
NACRE_STATIC_CURSOR(dragCopyCursor)
NACRE_STATIC_CURSOR(contextualMenuCursor)
NACRE_STATIC_CURSOR(resizeLeftCursor)
NACRE_STATIC_CURSOR(resizeRightCursor)
NACRE_STATIC_CURSOR(resizeLeftRightCursor)
NACRE_STATIC_CURSOR(resizeUpCursor)
NACRE_STATIC_CURSOR(resizeDownCursor)
NACRE_STATIC_CURSOR(resizeUpDownCursor)
NACRE_STATIC_CURSOR(zoomInCursor)
NACRE_STATIC_CURSOR(zoomOutCursor)

static void Cursor_Static_pop(nacre::NativeCall& call, void*) {
  [NSCursor pop];
  call.ReturnUndefined();
}

static void Cursor_Static_hide(nacre::NativeCall& call, void*) {
  [NSCursor hide];
  call.ReturnUndefined();
}

static void Cursor_Static_unhide(nacre::NativeCall& call, void*) {
  [NSCursor unhide];
  call.ReturnUndefined();
}

static void Cursor_Static_setHiddenUntilMouseMoves(nacre::NativeCall& call, void*) {
  bool flag = false;
  if (!call.AsBool(0, &flag)) return;
  [NSCursor setHiddenUntilMouseMoves:flag ? YES : NO];
  call.ReturnUndefined();
}

static NacreSubscribed TrackingSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:NSTrackingArea.class]) return NacreSubscribed::NotMine;
  static NSSet<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = [NSSet setWithArray:@[ @"mouseenter", @"mouseexit", @"mousemove", @"cursorupdate" ]];
  });
  if (![names containsObject:type]) return NacreSubscribed::UnknownEvent;
  NacreTrackingOwner* owner = objc_getAssociatedObject(object, kNacreTrackingOwnerKey);
  if (owner != nil) {
    if (on) [owner.types addObject:type];
    else [owner.types removeObject:type];
  }
  return NacreSubscribed::Handled;
}

}  // namespace nacre_bridge

@interface NacreCursorTrackingBridgeRegistration : NSObject
@end
@implementation NacreCursorTrackingBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSCursor", {}, {},
      {
          {"currentCursor", Cursor_Static_currentCursor_Get, nullptr, nullptr},
          {"currentSystemCursor", Cursor_Static_currentSystemCursor_Get, nullptr, nullptr},
          {"arrowCursor", Cursor_Static_arrowCursor_Get, nullptr, nullptr},
          {"IBeamCursor", Cursor_Static_IBeamCursor_Get, nullptr, nullptr},
          {"IBeamCursorForVerticalLayout", Cursor_Static_IBeamCursorForVerticalLayout_Get, nullptr, nullptr},
          {"pointingHandCursor", Cursor_Static_pointingHandCursor_Get, nullptr, nullptr},
          {"closedHandCursor", Cursor_Static_closedHandCursor_Get, nullptr, nullptr},
          {"openHandCursor", Cursor_Static_openHandCursor_Get, nullptr, nullptr},
          {"crosshairCursor", Cursor_Static_crosshairCursor_Get, nullptr, nullptr},
          {"disappearingItemCursor", Cursor_Static_disappearingItemCursor_Get, nullptr, nullptr},
          {"operationNotAllowedCursor", Cursor_Static_operationNotAllowedCursor_Get, nullptr, nullptr},
          {"dragLinkCursor", Cursor_Static_dragLinkCursor_Get, nullptr, nullptr},
          {"dragCopyCursor", Cursor_Static_dragCopyCursor_Get, nullptr, nullptr},
          {"contextualMenuCursor", Cursor_Static_contextualMenuCursor_Get, nullptr, nullptr},
          {"resizeLeftCursor", Cursor_Static_resizeLeftCursor_Get, nullptr, nullptr},
          {"resizeRightCursor", Cursor_Static_resizeRightCursor_Get, nullptr, nullptr},
          {"resizeLeftRightCursor", Cursor_Static_resizeLeftRightCursor_Get, nullptr, nullptr},
          {"resizeUpCursor", Cursor_Static_resizeUpCursor_Get, nullptr, nullptr},
          {"resizeDownCursor", Cursor_Static_resizeDownCursor_Get, nullptr, nullptr},
          {"resizeUpDownCursor", Cursor_Static_resizeUpDownCursor_Get, nullptr, nullptr},
          {"zoomInCursor", Cursor_Static_zoomInCursor_Get, nullptr, nullptr},
          {"zoomOutCursor", Cursor_Static_zoomOutCursor_Get, nullptr, nullptr},
      },
      {
          {"pop", Cursor_Static_pop, nullptr},
          {"hide", Cursor_Static_hide, nullptr},
          {"unhide", Cursor_Static_unhide, nullptr},
          {"setHiddenUntilMouseMoves", Cursor_Static_setHiddenUntilMouseMoves, nullptr},
      });

  NacreDomain d;
  d.name = "cursor-tracking";
  d.classes = {NSTrackingArea.class};
  d.subscribe = TrackingSubscribe;
  NacreRegisterDomain(d);
}
@end
