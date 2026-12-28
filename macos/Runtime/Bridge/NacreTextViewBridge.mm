// Handwritten extensions and NSTextViewDelegate trampoline for NSText and NSTextView on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>
#include <cmath>

@interface NacreTextViewDelegateProxy : NSObject <NSTextViewDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreTextViewDelegateProxy

- (void)emit:(NSString*)type view:(id)sender {
  if (![self.types containsObject:type] || sender == nil) return;
  nacre_bridge::NacreEmitEvent(sender, "NSTextView", type);
}

- (void)textDidBeginEditing:(NSNotification*)note { [self emit:@"didbeginediting" view:note.object]; }
- (void)textDidEndEditing:(NSNotification*)note { [self emit:@"didendediting" view:note.object]; }
- (void)textDidChange:(NSNotification*)note { [self emit:@"change" view:note.object]; }
- (void)textViewDidChangeSelection:(NSNotification*)note { [self emit:@"selectionchange" view:note.object]; }

@end

static const void* kNacreTextViewDelegateKey = &kNacreTextViewDelegateKey;

namespace nacre_bridge {

static bool ReadTextRange(nacre::NativeCall& call, nacre::JsValue v, NSRange* out) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError("range must be an NSRange");
    return false;
  }
  double loc = 0, len = 0;
  if (!call.ReadDoubleField(v, "location", "range.location", &loc)) return false;
  if (!call.ReadDoubleField(v, "length", "range.length", &len)) return false;
  if (loc < 0 || len < 0 || std::floor(loc) != loc || std::floor(len) != len) {
    call.ThrowError("RangeError", "NSRange location and length must be non-negative integers");
    return false;
  }
  *out = NSMakeRange(static_cast<NSUInteger>(loc), static_cast<NSUInteger>(len));
  return true;
}

void NacreTextView_Ctor(nacre::NativeCall& call, void*) {
  NSTextView* tv = nil;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    tv = [[NSTextView alloc] initWithFrame:NSZeroRect];
  } else {
    nacre::JsValue v = call.Arg(0);
    if (!call.IsObjectValue(v)) {
      call.ThrowTypeError("NSTextView frame must be a CGRect");
      return;
    }
    double x = 0, y = 0, w = 0, h = 0;
    if (!call.ReadDoubleField(v, "x", "frame.x", &x)) return;
    if (!call.ReadDoubleField(v, "y", "frame.y", &y)) return;
    if (!call.ReadDoubleField(v, "width", "frame.width", &w)) return;
    if (!call.ReadDoubleField(v, "height", "frame.height", &h)) return;
    tv = [[NSTextView alloc] initWithFrame:CGRectMake(x, y, w, h)];
  }
  call.BindSelf({NacreKeep(tv), "NSTextView"});
}

static void Text_selectedRange_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "selectedRange");
  if (!raw) return;
  NSRange r = ((__bridge NSText*)raw).selectedRange;
  double fields[] = {static_cast<double>(r.location), static_cast<double>(r.length)};
  call.ReturnStruct("NSRange", fields, 2);
}

static void Text_selectedRange_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "selectedRange");
  if (!raw) return;
  NSRange r;
  if (!ReadTextRange(call, call.Arg(0), &r)) return;
  ((__bridge NSText*)raw).selectedRange = r;
}

static void TextView_textStorage_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "textStorage");
  if (!raw) return;
  NSTextStorage* ts = ((__bridge NSTextView*)raw).textStorage;
  if (ts == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(ts), "NSMutableAttributedString"});
}

static void TextView_setSelectedRange(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setSelectedRange");
  if (!raw) return;
  NSRange r;
  if (!ReadTextRange(call, call.Arg(0), &r)) return;
  [(__bridge NSTextView*)raw setSelectedRange:r];
  call.ReturnUndefined();
}

static void TextView_insertText(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "insertText");
  if (!raw) return;
  NSTextView* tv = (__bridge NSTextView*)raw;
  id strOrAttr = nil;
  if (call.IsStringValue(call.Arg(0))) {
    std::u16string u16;
    if (!call.AsUtf16(0, &u16)) return;
    strOrAttr = NSStringFromUtf16(u16);
  } else {
    void* ptr = nullptr;
    if (!call.AsNative(0, "NSAttributedString", false, "insertText", &ptr)) return;
    strOrAttr = (__bridge NSAttributedString*)ptr;
  }
  if (call.ArgCount() < 2 || !call.HasField(1, "replacementRange")) {
    call.ThrowTypeError("insertText requires { replacementRange }");
    return;
  }
  NSRange r;
  if (!ReadTextRange(call, call.Field(call.Arg(1), "replacementRange"), &r)) return;
  [tv insertText:strOrAttr replacementRange:r];
  call.ReturnUndefined();
}

static NacreSubscribed TextViewSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if (![object isKindOfClass:NSTextView.class]) return NacreSubscribed::NotMine;
  static NSSet<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = [NSSet setWithArray:@[ @"change", @"didbeginediting", @"didendediting", @"selectionchange" ]];
  });
  if (![names containsObject:type]) return NacreSubscribed::UnknownEvent;

  NSTextView* tv = (NSTextView*)object;
  NacreTextViewDelegateProxy* proxy = objc_getAssociatedObject(tv, kNacreTextViewDelegateKey);
  if (on) {
    if (proxy == nil) {
      proxy = [NacreTextViewDelegateProxy new];
      proxy.types = [NSMutableSet set];
      objc_setAssociatedObject(tv, kNacreTextViewDelegateKey, proxy,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      NacreAddDelegatePart(tv, proxy);
    }
    [proxy.types addObject:type];
  } else if (proxy != nil) {
    [proxy.types removeObject:type];
    if (proxy.types.count == 0) {
      NacreRemoveDelegatePart(tv, proxy);
      objc_setAssociatedObject(tv, kNacreTextViewDelegateKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return NacreSubscribed::Handled;
}

}  // namespace nacre_bridge

@interface NacreTextViewBridgeRegistration : NSObject
@end
@implementation NacreTextViewBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSText",
      {{"selectedRange", Text_selectedRange_Get, Text_selectedRange_Set, nullptr}},
      {});

  NacreExtendNativeClass(
      "NSTextView",
      {{"textStorage", TextView_textStorage_Get, nullptr, nullptr}},
      {
          {"setSelectedRange", TextView_setSelectedRange, nullptr},
          {"insertText", TextView_insertText, nullptr},
      });

  NacreDomain d;
  d.name = "text-view";
  d.classes = {NSTextView.class};
  d.subscribe = TextViewSubscribe;
  NacreRegisterDomain(d);
}
@end
