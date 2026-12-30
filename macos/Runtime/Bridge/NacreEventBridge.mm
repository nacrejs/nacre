// Handwritten extensions for NSEvent on macOS (static properties, isARepeat, local monitors).
#import "NacreBridge.h"

@interface NacreEventMonitorToken : NSObject {
 @public
  void* rawObserver;
}
@end

@implementation NacreEventMonitorToken
@end

namespace nacre_bridge {

static std::vector<std::string> ModifierFlagsToNames(NSEventModifierFlags flags) {
  std::vector<std::string> out;
  if (flags & NSEventModifierFlagCapsLock) out.push_back("capsLock");
  if (flags & NSEventModifierFlagShift) out.push_back("shift");
  if (flags & NSEventModifierFlagControl) out.push_back("control");
  if (flags & NSEventModifierFlagOption) out.push_back("option");
  if (flags & NSEventModifierFlagCommand) out.push_back("command");
  if (flags & NSEventModifierFlagNumericPad) out.push_back("numericPad");
  if (flags & NSEventModifierFlagHelp) out.push_back("help");
  if (flags & NSEventModifierFlagFunction) out.push_back("function");
  return out;
}

static NSDictionary<NSString*, NSNumber*>* EventMaskTable(void) {
  static NSDictionary<NSString*, NSNumber*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"leftMouseDown": @(NSEventMaskLeftMouseDown),
      @"leftMouseUp": @(NSEventMaskLeftMouseUp),
      @"rightMouseDown": @(NSEventMaskRightMouseDown),
      @"rightMouseUp": @(NSEventMaskRightMouseUp),
      @"mouseMoved": @(NSEventMaskMouseMoved),
      @"leftMouseDragged": @(NSEventMaskLeftMouseDragged),
      @"rightMouseDragged": @(NSEventMaskRightMouseDragged),
      @"mouseEntered": @(NSEventMaskMouseEntered),
      @"mouseExited": @(NSEventMaskMouseExited),
      @"keyDown": @(NSEventMaskKeyDown),
      @"keyUp": @(NSEventMaskKeyUp),
      @"flagsChanged": @(NSEventMaskFlagsChanged),
      @"appKitDefined": @(NSEventMaskAppKitDefined),
      @"systemDefined": @(NSEventMaskSystemDefined),
      @"applicationDefined": @(NSEventMaskApplicationDefined),
      @"periodic": @(NSEventMaskPeriodic),
      @"cursorUpdate": @(NSEventMaskCursorUpdate),
      @"scrollWheel": @(NSEventMaskScrollWheel),
      @"tabletPoint": @(NSEventMaskTabletPoint),
      @"tabletProximity": @(NSEventMaskTabletProximity),
      @"otherMouseDown": @(NSEventMaskOtherMouseDown),
      @"otherMouseUp": @(NSEventMaskOtherMouseUp),
      @"otherMouseDragged": @(NSEventMaskOtherMouseDragged),
      @"gesture": @(NSEventMaskGesture),
      @"magnify": @(NSEventMaskMagnify),
      @"swipe": @(NSEventMaskSwipe),
      @"rotate": @(NSEventMaskRotate),
      @"beginGesture": @(NSEventMaskBeginGesture),
      @"endGesture": @(NSEventMaskEndGesture),
      @"smartMagnify": @(NSEventMaskSmartMagnify),
      @"pressure": @(NSEventMaskPressure),
      @"directTouch": @(NSEventMaskDirectTouch),
      @"changeMode": @(NSEventMaskChangeMode),
      @"any": @(NSEventMaskAny),
    };
  });
  return table;
}

static bool EventMaskFromNames(const std::vector<std::string>& names, NSEventMask* out,
                               std::string* bad) {
  NSEventMask mask = 0;
  NSDictionary<NSString*, NSNumber*>* table = EventMaskTable();
  for (const std::string& n : names) {
    NSNumber* val = table[@(n.c_str())];
    if (val == nil) {
      if (bad) *bad = n;
      return false;
    }
    mask |= (NSEventMask)[val unsignedLongLongValue];
  }
  *out = mask;
  return true;
}

static void Event_isARepeat_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "isARepeat");
  if (!raw) return;
  NSEvent* ev = (__bridge NSEvent*)raw;
  bool repeat = false;
  if (ev.type == NSEventTypeKeyDown || ev.type == NSEventTypeKeyUp) {
    repeat = ev.isARepeat == YES;
  }
  call.ReturnBool(repeat);
}

static void Event_Static_modifierFlags_Get(nacre::NativeCall& call, void*) {
  call.ReturnStringArray(ModifierFlagsToNames(NSEvent.modifierFlags));
}

static void Event_Static_mouseLocation_Get(nacre::NativeCall& call, void*) {
  NSPoint pt = NSEvent.mouseLocation;
  double fields[] = {pt.x, pt.y};
  call.ReturnStruct("CGPoint", fields, 2);
}

static void Event_Static_pressedMouseButtons_Get(nacre::NativeCall& call, void*) {
  call.ReturnInt(static_cast<int64_t>(NSEvent.pressedMouseButtons));
}

static void Event_Static_addLocalMonitor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 2) {
    call.ThrowTypeError("addLocalMonitorForEventsMatchingMask requires (mask, { handler })");
    return;
  }
  nacre::JsValue arr = call.Arg(0);
  if (!call.IsObjectValue(arr)) {
    call.ThrowTypeError("addLocalMonitorForEventsMatchingMask mask must be an array");
    return;
  }
  nacre::JsValue lenVal = call.Field(arr, "length");
  if (!call.IsNumberValue(lenVal)) {
    call.ThrowTypeError("addLocalMonitorForEventsMatchingMask mask must be an array");
    return;
  }
  double lenD = 0;
  if (!call.AsDoubleValue(lenVal, "mask.length", &lenD)) return;
  std::vector<std::string> names;
  size_t len = static_cast<size_t>(lenD);
  names.reserve(len);
  for (size_t i = 0; i < len; i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    std::string item;
    if (!call.ReadStringField(arr, buf, &item)) return;
    names.push_back(std::move(item));
  }
  NSEventMask mask = 0;
  std::string bad;
  if (!EventMaskFromNames(names, &mask, &bad)) {
    call.ThrowTypeError("unknown NSEventMask '" + bad + "'");
    return;
  }
  int64_t monitorId = 0;
  if (!call.AsInt64(1, "monitorId", &monitorId)) return;

  NSString* payloadJSON = [NSString stringWithFormat:@"{\"id\":%lld}", (long long)monitorId];
  id token = [NSEvent addLocalMonitorForEventsMatchingMask:mask
                                                   handler:^NSEvent*(NSEvent* event) {
    nacre_bridge::ScopedSyncResult sync;
    NacreEmitEventNow(event, "NSEvent", @"@localmonitor", payloadJSON, nullptr);
    const nacre_bridge::NacreSyncResult& res = sync.Result();
    switch (res.kind) {
      case nacre_bridge::NacreSyncResult::Kind::Null:
        return nil;
      case nacre_bridge::NacreSyncResult::Kind::Object: {
        id obj = res.objectValue;
        return [obj isKindOfClass:NSEvent.class] ? (NSEvent*)obj : event;
      }
      case nacre_bridge::NacreSyncResult::Kind::Unset:
      case nacre_bridge::NacreSyncResult::Kind::Undefined:
      case nacre_bridge::NacreSyncResult::Kind::Bool:
      case nacre_bridge::NacreSyncResult::Kind::Number:
        return event;
    }
  }];
  if (token == nil) {
    call.ReturnNull();
    return;
  }
  NacreEventMonitorToken* holder = [NacreEventMonitorToken new];
  holder->rawObserver = (__bridge void*)token;
  call.ReturnNative({NacreKeep(holder), "NSObject"});
}

static void Event_Static_removeMonitor(nacre::NativeCall& call, void*) {
  void* ptr = nullptr;
  if (!call.AsNative(0, "NSObject", false, "removeMonitor", &ptr)) return;
  if (ptr) {
    id obj = (__bridge id)ptr;
    if ([obj isKindOfClass:NacreEventMonitorToken.class]) {
      NacreEventMonitorToken* holder = (NacreEventMonitorToken*)obj;
      void* obs = holder->rawObserver;
      holder->rawObserver = nullptr;
      if (obs) [NSEvent removeMonitor:(__bridge id)obs];
    } else {
      [NSEvent removeMonitor:obj];
    }
  }
  call.ReturnUndefined();
}

}  // namespace nacre_bridge

@interface NacreEventBridgeRegistration : NSObject
@end
@implementation NacreEventBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSEvent",
      {
          {"isARepeat", Event_isARepeat_Get, nullptr, nullptr},
      },
      {},
      {
          {"modifierFlags", Event_Static_modifierFlags_Get, nullptr, nullptr},
          {"mouseLocation", Event_Static_mouseLocation_Get, nullptr, nullptr},
          {"pressedMouseButtons", Event_Static_pressedMouseButtons_Get, nullptr, nullptr},
      },
      {
          {"addLocalMonitorForEventsMatchingMask", Event_Static_addLocalMonitor, nullptr},
          {"removeMonitor", Event_Static_removeMonitor, nullptr},
      });
}
@end
