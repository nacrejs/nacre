// Handwritten NSDraggingDestination and NSView drag-and-drop bridge on macOS.
#import "NacreBridge.h"

#import <objc/runtime.h>

static const void* kNacreDragSubscribedTypesKey = &kNacreDragSubscribedTypesKey;

static NSMutableDictionary<NSNumber*, NSPasteboard*>* DraggingPasteboardParcels(void) {
  static NSMutableDictionary<NSNumber*, NSPasteboard*>* parcels;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ parcels = [NSMutableDictionary dictionary]; });
  return parcels;
}

static NSInteger DepositDraggingPasteboard(NSPasteboard* _Nullable pb) {
  if (pb == nil) return 0;
  static NSInteger nextId = 0;
  nextId += 1;
  DraggingPasteboardParcels()[@(nextId)] = pb;
  return nextId;
}

static NSPasteboard* _Nullable TakeDraggingPasteboard(NSInteger token) {
  if (token <= 0) return nil;
  NSNumber* key = @(token);
  NSPasteboard* pb = DraggingPasteboardParcels()[key];
  if (pb != nil) [DraggingPasteboardParcels() removeObjectForKey:key];
  return pb;
}

static NSMutableSet<NSString*>* SubscribedDragTypesForView(NSView* view, BOOL create) {
  NSMutableSet<NSString*>* set = objc_getAssociatedObject(view, kNacreDragSubscribedTypesKey);
  if (set == nil && create) {
    set = [NSMutableSet set];
    objc_setAssociatedObject(view, kNacreDragSubscribedTypesKey, set,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return set;
}

static BOOL ViewWantsDragType(NSView* view, NSString* type) {
  NSMutableSet<NSString*>* set = objc_getAssociatedObject(view, kNacreDragSubscribedTypesKey);
  return set != nil && [set containsObject:type];
}

static NSArray<NSString*>* NameArrayForDragMask(NSDragOperation mask) {
  if (mask == NSDragOperationEvery) return @[ @"every" ];
  NSMutableArray<NSString*>* out = [NSMutableArray array];
  if (mask & NSDragOperationCopy) [out addObject:@"copy"];
  if (mask & NSDragOperationLink) [out addObject:@"link"];
  if (mask & NSDragOperationGeneric) [out addObject:@"generic"];
  if (mask & NSDragOperationPrivate) [out addObject:@"private"];
  if (mask & NSDragOperationMove) [out addObject:@"move"];
  if (mask & NSDragOperationDelete) [out addObject:@"delete"];
  return out;
}

static NSDragOperation DragOperationFromAnswerJSON(NSString* _Nullable answerJSON) {
  if (answerJSON == nil) return NSDragOperationNone;
  NSData* data = [answerJSON dataUsingEncoding:NSUTF8StringEncoding];
  if (data == nil) return NSDragOperationNone;
  id parsed = [NSJSONSerialization JSONObjectWithData:data
                                              options:NSJSONReadingAllowFragments
                                                error:nil];
  if (![parsed isKindOfClass:NSString.class]) return NSDragOperationNone;
  NSString* s = (NSString*)parsed;
  if ([s isEqualToString:@"none"]) return NSDragOperationNone;
  if ([s isEqualToString:@"copy"]) return NSDragOperationCopy;
  if ([s isEqualToString:@"link"]) return NSDragOperationLink;
  if ([s isEqualToString:@"generic"]) return NSDragOperationGeneric;
  if ([s isEqualToString:@"private"]) return NSDragOperationPrivate;
  if ([s isEqualToString:@"move"]) return NSDragOperationMove;
  if ([s isEqualToString:@"delete"]) return NSDragOperationDelete;
  if ([s isEqualToString:@"every"]) return NSDragOperationEvery;
  return NSDragOperationNone;
}

static NSString* _Nullable PayloadJSONForDragInfo(id<NSDraggingInfo> _Nullable sender) {
  if (sender == nil) return nil;
  NSInteger pbToken = DepositDraggingPasteboard(sender.draggingPasteboard);
  NSDictionary* payload = @{
    @"draggingLocation": nacre_bridge::PointToJSON(sender.draggingLocation),
    @"draggingSourceOperationMask": NameArrayForDragMask(sender.draggingSourceOperationMask),
    @"draggingPasteboardToken": @(pbToken),
    @"draggingSequenceNumber": @(sender.draggingSequenceNumber),
    @"dropOperation": @"none",
  };
  return @(nacre_bridge::EncodeJSON(payload).c_str());
}

// ---- NSView NSDraggingDestination swizzles ----
typedef NSDragOperation (*DragOpIMP)(id, SEL, id<NSDraggingInfo>);
typedef BOOL (*DragBoolIMP)(id, SEL, id<NSDraggingInfo>);
typedef void (*DragVoidIMP)(id, SEL, id<NSDraggingInfo> _Nullable);

static DragOpIMP sOrigDraggingEntered = nullptr;
static DragOpIMP sOrigDraggingUpdated = nullptr;
static DragVoidIMP sOrigDraggingExited = nullptr;
static DragBoolIMP sOrigPrepareForDragOperation = nullptr;
static DragBoolIMP sOrigPerformDragOperation = nullptr;
static DragVoidIMP sOrigConcludeDragOperation = nullptr;

static NSDragOperation Nacre_draggingEntered(NSView* self, SEL _cmd, id<NSDraggingInfo> sender) {
  if (ViewWantsDragType(self, @"draggingentered")) {
    NSString* json = PayloadJSONForDragInfo(sender);
    NSString* answer = nacre_bridge::NacreEmitEventForAnswer(
        self, nacre_bridge::ResponderClassName(self), @"draggingentered", json, @"dropOperation",
        "NSDraggingEvent");
    return DragOperationFromAnswerJSON(answer);
  }
  return sOrigDraggingEntered ? sOrigDraggingEntered(self, _cmd, sender) : NSDragOperationNone;
}

static NSDragOperation Nacre_draggingUpdated(NSView* self, SEL _cmd, id<NSDraggingInfo> sender) {
  if (ViewWantsDragType(self, @"draggingupdated")) {
    NSString* json = PayloadJSONForDragInfo(sender);
    NSString* answer = nacre_bridge::NacreEmitEventForAnswer(
        self, nacre_bridge::ResponderClassName(self), @"draggingupdated", json, @"dropOperation",
        "NSDraggingEvent");
    return DragOperationFromAnswerJSON(answer);
  }
  return sOrigDraggingUpdated ? sOrigDraggingUpdated(self, _cmd, sender) : NSDragOperationNone;
}

static void Nacre_draggingExited(NSView* self, SEL _cmd, id<NSDraggingInfo> _Nullable sender) {
  if (ViewWantsDragType(self, @"draggingexited")) {
    NSString* json = PayloadJSONForDragInfo(sender);
    nacre_bridge::NacreEmitEventWithJSON(self, nacre_bridge::ResponderClassName(self),
                                         @"draggingexited", json, "NSDraggingEvent");
    return;
  }
  if (sOrigDraggingExited) sOrigDraggingExited(self, _cmd, sender);
}

static BOOL Nacre_prepareForDragOperation(NSView* self, SEL _cmd, id<NSDraggingInfo> sender) {
  if (ViewWantsDragType(self, @"preparefordragoperation")) {
    NSString* json = PayloadJSONForDragInfo(sender);
    BOOL prevented = nacre_bridge::NacreEmitEventSync(self, nacre_bridge::ResponderClassName(self),
                                                      @"preparefordragoperation", json,
                                                      "NSDraggingEvent");
    return !prevented;
  }
  return sOrigPrepareForDragOperation ? sOrigPrepareForDragOperation(self, _cmd, sender) : NO;
}

static BOOL Nacre_performDragOperation(NSView* self, SEL _cmd, id<NSDraggingInfo> sender) {
  if (ViewWantsDragType(self, @"performdragoperation")) {
    NSString* json = PayloadJSONForDragInfo(sender);
    BOOL prevented = nacre_bridge::NacreEmitEventSync(self, nacre_bridge::ResponderClassName(self),
                                                      @"performdragoperation", json,
                                                      "NSDraggingEvent");
    return !prevented;
  }
  return sOrigPerformDragOperation ? sOrigPerformDragOperation(self, _cmd, sender) : NO;
}

static void Nacre_concludeDragOperation(NSView* self, SEL _cmd,
                                        id<NSDraggingInfo> _Nullable sender) {
  if (ViewWantsDragType(self, @"concludedragoperation")) {
    NSString* json = PayloadJSONForDragInfo(sender);
    nacre_bridge::NacreEmitEventWithJSON(self, nacre_bridge::ResponderClassName(self),
                                         @"concludedragoperation", json, "NSDraggingEvent");
    return;
  }
  if (sOrigConcludeDragOperation) sOrigConcludeDragOperation(self, _cmd, sender);
}

static void InstallDraggingSwizzles(void) {
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    Class cls = NSView.class;
    Method mEntered = class_getInstanceMethod(cls, @selector(draggingEntered:));
    if (mEntered != nullptr) {
      sOrigDraggingEntered =
          (DragOpIMP)method_setImplementation(mEntered, (IMP)Nacre_draggingEntered);
    } else {
      class_addMethod(cls, @selector(draggingEntered:), (IMP)Nacre_draggingEntered, "Q@:@");
    }

    Method mUpdated = class_getInstanceMethod(cls, @selector(draggingUpdated:));
    if (mUpdated != nullptr) {
      sOrigDraggingUpdated =
          (DragOpIMP)method_setImplementation(mUpdated, (IMP)Nacre_draggingUpdated);
    } else {
      class_addMethod(cls, @selector(draggingUpdated:), (IMP)Nacre_draggingUpdated, "Q@:@");
    }

    Method mExited = class_getInstanceMethod(cls, @selector(draggingExited:));
    if (mExited != nullptr) {
      sOrigDraggingExited =
          (DragVoidIMP)method_setImplementation(mExited, (IMP)Nacre_draggingExited);
    } else {
      class_addMethod(cls, @selector(draggingExited:), (IMP)Nacre_draggingExited, "v@:@");
    }

    Method mPrepare = class_getInstanceMethod(cls, @selector(prepareForDragOperation:));
    if (mPrepare != nullptr) {
      sOrigPrepareForDragOperation =
          (DragBoolIMP)method_setImplementation(mPrepare, (IMP)Nacre_prepareForDragOperation);
    } else {
      class_addMethod(cls, @selector(prepareForDragOperation:),
                      (IMP)Nacre_prepareForDragOperation, "c@:@");
    }

    Method mPerform = class_getInstanceMethod(cls, @selector(performDragOperation:));
    if (mPerform != nullptr) {
      sOrigPerformDragOperation =
          (DragBoolIMP)method_setImplementation(mPerform, (IMP)Nacre_performDragOperation);
    } else {
      class_addMethod(cls, @selector(performDragOperation:),
                      (IMP)Nacre_performDragOperation, "c@:@");
    }

    Method mConclude = class_getInstanceMethod(cls, @selector(concludeDragOperation:));
    if (mConclude != nullptr) {
      sOrigConcludeDragOperation =
          (DragVoidIMP)method_setImplementation(mConclude, (IMP)Nacre_concludeDragOperation);
    } else {
      class_addMethod(cls, @selector(concludeDragOperation:),
                      (IMP)Nacre_concludeDragOperation, "v@:@");
    }
  });
}

namespace nacre_bridge {

static void View_registeredDraggedTypes_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "registeredDraggedTypes");
  if (!raw) return;
  NSArray<NSPasteboardType>* types = ((__bridge NSView*)raw).registeredDraggedTypes;
  std::vector<std::string> out;
  out.reserve(types.count);
  for (NSString* t in types) out.push_back(t.UTF8String);
  call.ReturnStringArray(out);
}

static void View_registerForDraggedTypes(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "registerForDraggedTypes");
  if (!raw) return;
  nacre::JsValue arr = call.Arg(0);
  if (!call.IsObjectValue(arr)) {
    call.ThrowTypeError("registerForDraggedTypes requires an array of pasteboard type strings");
    return;
  }
  nacre::JsValue lenVal = call.Field(arr, "length");
  if (!call.IsNumberValue(lenVal)) {
    call.ThrowTypeError("registerForDraggedTypes requires an array of pasteboard type strings");
    return;
  }
  double lenD = 0;
  if (!call.AsDoubleValue(lenVal, "newTypes.length", &lenD)) return;
  NSMutableArray<NSString*>* list = [NSMutableArray arrayWithCapacity:static_cast<NSUInteger>(lenD)];
  for (size_t i = 0; i < static_cast<size_t>(lenD); i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    nacre::JsValue item = call.Field(arr, buf);
    if (!call.IsStringValue(item)) {
      call.ThrowTypeError("registerForDraggedTypes items must be strings");
      return;
    }
    std::u16string u16;
    if (!call.AsUtf16Value(item, &u16)) return;
    [list addObject:NSStringFromUtf16(u16)];
  }
  [(__bridge NSView*)raw registerForDraggedTypes:list];
  call.ReturnUndefined();
}

static void View_takeDraggingPasteboard(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1) {
    call.ReturnNull();
    return;
  }
  int64_t token = 0;
  if (!call.AsInt64(0, "__takeDraggingPasteboard", &token)) return;
  NSPasteboard* pb = TakeDraggingPasteboard(static_cast<NSInteger>(token));
  if (pb == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(pb), "NSPasteboard"});
}

static NacreSubscribed DraggingSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:NSView.class]) return NacreSubscribed::NotMine;
  static NSSet<NSString*>* dragTypes;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    dragTypes = [NSSet setWithObjects:@"draggingentered", @"draggingupdated", @"draggingexited",
                                      @"preparefordragoperation", @"performdragoperation",
                                      @"concludedragoperation", nil];
  });
  if (![dragTypes containsObject:type]) return NacreSubscribed::UnknownEvent;
  InstallDraggingSwizzles();
  NSMutableSet<NSString*>* set = SubscribedDragTypesForView((NSView*)object, on);
  if (set != nil) {
    if (on) [set addObject:type];
    else [set removeObject:type];
  }
  return NacreSubscribed::Handled;
}

}  // namespace nacre_bridge

@interface NacreDraggingBridgeRegistration : NSObject
@end
@implementation NacreDraggingBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSView",
      {{"registeredDraggedTypes", View_registeredDraggedTypes_Get, nullptr, nullptr}},
      {
          {"registerForDraggedTypes", View_registerForDraggedTypes, nullptr},
          {"__takeDraggingPasteboard", View_takeDraggingPasteboard, nullptr},
      });

  NacreDomain d;
  d.name = "dragging";
  d.classes = {NSView.class};
  d.subscribe = DraggingSubscribe;
  NacreRegisterDomain(d);
}
@end
