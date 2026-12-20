// Handwritten C++ native bindings, extensions, and event subscriptions for the scroll-text domain:
//   - UIScrollView: decelerationRate (number | 'normal' | 'fast'), viewForZooming (weak back edge),
//     9 scroll events + 3 zoom events via NacreAddDelegatePart
//   - UIStackView: custom constructor (arrangedSubviews), alignment (alias-safe ordered table),
//     spacing (number | 'system'), arrangedSubviews, addArrangedSubview, removeArrangedSubview,
//     insertArrangedSubview, setCustomSpacing, customSpacingAfterView
//   - NSTextContainer: maximumNumberOfLines (non-negative integer validation)
//   - UITextView: text (non-nullable UTF-16), insertText (non-nullable UTF-16), attributedText,
//     selectedRange (NSRange), markedTextRange (NSRange | null), scrollRangeToVisible,
//     keyboardAppearance (alias-safe ordered table), textContentType, inputAccessoryView,
//     focus/blur/input/selectionchange + beforefocus/beforeblur/beforeinput/linkclick events
//   - UITextField: text (non-nullable UTF-16), insertText (non-nullable UTF-16), attributedText,
//     attributedPlaceholder, selectedRange (NSRange), markedTextRange (NSRange | null),
//     keyboardAppearance (alias-safe ordered table), textContentType, inputAccessoryView,
//     beforefocus/beforeblur/beforeinput/beforeclear/beforereturn/selectionchange events
#import "NacreBridge.h"

#import <objc/runtime.h>

#include <cmath>
#include <cstdlib>
#include <string>
#include <vector>

static const void* kNacreScrollTextScrollDelegateKey = &kNacreScrollTextScrollDelegateKey;
static const void* kNacreScrollTextZoomDelegateKey = &kNacreScrollTextZoomDelegateKey;
static const void* kNacreScrollTextTextViewObserverKey = &kNacreScrollTextTextViewObserverKey;
static const void* kNacreScrollTextTextViewSelectionKey = &kNacreScrollTextTextViewSelectionKey;
static const void* kNacreScrollTextTextViewShouldKey = &kNacreScrollTextTextViewShouldKey;
static const void* kNacreScrollTextTextFieldDelegateKey = &kNacreScrollTextTextFieldDelegateKey;

namespace nacre_bridge {

static const char* ScrollTextScrollViewClassName(UIScrollView* sv) {
  if ([sv isKindOfClass:UITextView.class]) return "UITextView";
  if ([sv isKindOfClass:UICollectionView.class]) return "UICollectionView";
  return "UIScrollView";
}

static const char* ScrollTextViewClassName(UIView* v) {
  if (v == nil) return "UIView";
  if ([v isKindOfClass:UITextView.class]) return "UITextView";
  if ([v isKindOfClass:UITextField.class]) return "UITextField";
  if ([v isKindOfClass:UICollectionView.class]) return "UICollectionView";
  if ([v isKindOfClass:UIStackView.class]) return "UIStackView";
  if ([v isKindOfClass:UIScrollView.class]) return "UIScrollView";
  if ([v isKindOfClass:UIToolbar.class]) return "UIToolbar";
  if ([v isKindOfClass:UILabel.class]) return "UILabel";
  if ([v isKindOfClass:UIButton.class]) return "UIButton";
  if ([v isKindOfClass:UIImageView.class]) return "UIImageView";
  if ([v isKindOfClass:UIControl.class]) return "UIControl";
  return "UIView";
}

}  // namespace nacre_bridge

// ---- Delegates and notification observers ----

@interface NacreScrollTextScrollDelegate : NSObject <UIScrollViewDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@property(nonatomic, assign) BOOL scrollPending;
@end

@implementation NacreScrollTextScrollDelegate

- (void)emit:(NSString*)type from:(UIScrollView*)sv {
  if (![self.types containsObject:type]) return;
  nacre_bridge::NacreEmitEvent(sv, nacre_bridge::ScrollTextScrollViewClassName(sv), type);
}

- (void)scrollViewDidScroll:(UIScrollView*)scrollView {
  if (![self.types containsObject:@"scroll"]) return;
  if (self.scrollPending) return;
  self.scrollPending = YES;
  nacre_bridge::NacreEmitEvent(
      scrollView, nacre_bridge::ScrollTextScrollViewClassName(scrollView), @"scroll");
  __weak NacreScrollTextScrollDelegate* weakSelf = self;
  dispatch_async(dispatch_get_main_queue(), ^{ weakSelf.scrollPending = NO; });
}

- (void)scrollViewWillBeginDragging:(UIScrollView*)scrollView {
  [self emit:@"dragbegin" from:scrollView];
}

- (void)scrollViewWillEndDragging:(UIScrollView*)scrollView
                     withVelocity:(CGPoint)velocity
              targetContentOffset:(inout CGPoint*)targetContentOffset {
  if (![self.types containsObject:@"beforedragend"]) return;
  NSDictionary* payload = @{
    @"velocity": @{@"x": @(velocity.x), @"y": @(velocity.y)},
    @"targetContentOffset": @{@"x": @(targetContentOffset->x), @"y": @(targetContentOffset->y)},
  };
  NSData* data = [NSJSONSerialization dataWithJSONObject:payload options:0 error:nil];
  NSString* json =
      data != nil ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding] : nil;
  NSString* answer = nacre_bridge::NacreEmitEventForAnswer(
      scrollView, nacre_bridge::ScrollTextScrollViewClassName(scrollView), @"beforedragend", json,
      @"targetContentOffset", "UIScrollViewDragEndEvent");
  if (answer == nil) return;
  id point = [NSJSONSerialization JSONObjectWithData:[answer dataUsingEncoding:NSUTF8StringEncoding]
                                             options:0
                                               error:nil];
  if (![point isKindOfClass:NSDictionary.class]) return;
  id x = point[@"x"];
  id y = point[@"y"];
  if (![x isKindOfClass:NSNumber.class] || ![y isKindOfClass:NSNumber.class]) return;
  const double px = [x doubleValue];
  const double py = [y doubleValue];
  if (!std::isfinite(px) || !std::isfinite(py)) return;
  *targetContentOffset = CGPointMake(px, py);
}

- (void)scrollViewDidEndDragging:(UIScrollView*)scrollView willDecelerate:(BOOL)decelerate {
  [self emit:@"dragend" from:scrollView];
}

- (void)scrollViewWillBeginDecelerating:(UIScrollView*)scrollView {
  [self emit:@"deceleratebegin" from:scrollView];
}

- (void)scrollViewDidEndDecelerating:(UIScrollView*)scrollView {
  [self emit:@"decelerateend" from:scrollView];
}

- (void)scrollViewDidEndScrollingAnimation:(UIScrollView*)scrollView {
  [self emit:@"scrollanimationend" from:scrollView];
}

- (void)scrollViewDidScrollToTop:(UIScrollView*)scrollView {
  [self emit:@"scrolltotop" from:scrollView];
}

- (void)scrollViewDidChangeAdjustedContentInset:(UIScrollView*)scrollView {
  [self emit:@"adjustedcontentinsetchange" from:scrollView];
}

@end

@interface NacreScrollTextZoomDelegate : NSObject <UIScrollViewDelegate>
@property(nonatomic, weak) UIView* zoomView;
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@property(nonatomic, assign) BOOL zoomPending;
@end

@implementation NacreScrollTextZoomDelegate

- (UIView*)viewForZoomingInScrollView:(UIScrollView*)scrollView {
  return self.zoomView;
}

- (void)scrollViewWillBeginZooming:(UIScrollView*)scrollView withView:(UIView*)view {
  if (![self.types containsObject:@"zoombegin"]) return;
  nacre_bridge::NacreEmitEvent(
      scrollView, nacre_bridge::ScrollTextScrollViewClassName(scrollView), @"zoombegin");
}

- (void)scrollViewDidZoom:(UIScrollView*)scrollView {
  if (![self.types containsObject:@"zoom"]) return;
  if (self.zoomPending) return;
  self.zoomPending = YES;
  nacre_bridge::NacreEmitEvent(
      scrollView, nacre_bridge::ScrollTextScrollViewClassName(scrollView), @"zoom");
  __weak NacreScrollTextZoomDelegate* weakSelf = self;
  dispatch_async(dispatch_get_main_queue(), ^{ weakSelf.zoomPending = NO; });
}

- (void)scrollViewDidEndZooming:(UIScrollView*)scrollView
                       withView:(UIView*)view
                        atScale:(CGFloat)scale {
  if (![self.types containsObject:@"zoomend"]) return;
  nacre_bridge::NacreEmitEvent(
      scrollView, nacre_bridge::ScrollTextScrollViewClassName(scrollView), @"zoomend");
}

@end

@interface NacreScrollTextTextViewObserver : NSObject
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreScrollTextTextViewObserver

- (void)textViewNotified:(NSNotification*)note {
  UITextView* view = [note.object isKindOfClass:UITextView.class] ? note.object : nil;
  if (view == nil) return;
  NSString* type = nil;
  if ([note.name isEqualToString:UITextViewTextDidBeginEditingNotification]) {
    type = @"focus";
  } else if ([note.name isEqualToString:UITextViewTextDidEndEditingNotification]) {
    type = @"blur";
  } else if ([note.name isEqualToString:UITextViewTextDidChangeNotification]) {
    type = @"input";
  }
  if (type == nil || ![self.types containsObject:type]) return;
  nacre_bridge::NacreEmitEvent(view, "UITextView", type);
}

- (void)dealloc {
  [NSNotificationCenter.defaultCenter removeObserver:self];
}

@end

@interface NacreScrollTextTextViewSelectionDelegate : NSObject <UITextViewDelegate>
@end

@implementation NacreScrollTextTextViewSelectionDelegate

- (void)textViewDidChangeSelection:(UITextView*)textView {
  nacre_bridge::NacreEmitEvent(textView, "UITextView", @"selectionchange");
}

@end

@interface NacreScrollTextTextViewShouldDelegate : NSObject <UITextViewDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreScrollTextTextViewShouldDelegate

- (BOOL)ask:(NSString*)type view:(UITextView*)view json:(NSString*)json {
  if (![self.types containsObject:type]) return YES;
  const char* eventClass = [type isEqualToString:@"beforeinput"] ? "UITextBeforeInputEvent"
                           : [type isEqualToString:@"linkclick"] ? "UITextViewLinkClickEvent"
                                                                 : nullptr;
  return !nacre_bridge::NacreEmitEventSync(view, "UITextView", type, json, eventClass);
}

- (BOOL)textViewShouldBeginEditing:(UITextView*)textView {
  return [self ask:@"beforefocus" view:textView json:nil];
}

- (BOOL)textViewShouldEndEditing:(UITextView*)textView {
  return [self ask:@"beforeblur" view:textView json:nil];
}

- (BOOL)textView:(UITextView*)textView
    shouldChangeTextInRange:(NSRange)range
            replacementText:(NSString*)text {
  if (![self.types containsObject:@"beforeinput"]) return YES;
  NSDictionary* fields = @{
    @"range": @{@"location": @(range.location), @"length": @(range.length)},
    @"replacementString": text ?: @"",
  };
  return [self ask:@"beforeinput"
              view:textView
              json:@(nacre_bridge::EncodeJSON(fields).c_str())];
}

- (UIAction*)textView:(UITextView*)textView
    primaryActionForTextItem:(UITextItem*)textItem
               defaultAction:(UIAction*)defaultAction {
  if (![self.types containsObject:@"linkclick"]) return defaultAction;
  if (textItem.contentType != UITextItemContentTypeLink || textItem.link == nil) {
    return defaultAction;
  }
  const NSRange range = textItem.range;
  NSDictionary* fields = @{
    @"url": textItem.link.absoluteString ?: @"",
    @"range": @{@"location": @(range.location), @"length": @(range.length)},
  };
  return [self ask:@"linkclick" view:textView json:@(nacre_bridge::EncodeJSON(fields).c_str())]
             ? defaultAction
             : nil;
}

@end

@interface NacreScrollTextTextFieldDelegate : NSObject <UITextFieldDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreScrollTextTextFieldDelegate

- (BOOL)ask:(NSString*)type field:(UITextField*)field json:(NSString*)json {
  if (![self.types containsObject:type]) return YES;
  const char* eventClass = [type isEqualToString:@"beforeinput"] ? "UITextBeforeInputEvent" : nullptr;
  return !nacre_bridge::NacreEmitEventSync(field, "UITextField", type, json, eventClass);
}

- (BOOL)textFieldShouldBeginEditing:(UITextField*)textField {
  return [self ask:@"beforefocus" field:textField json:nil];
}

- (BOOL)textFieldShouldEndEditing:(UITextField*)textField {
  return [self ask:@"beforeblur" field:textField json:nil];
}

- (BOOL)textField:(UITextField*)textField
    shouldChangeCharactersInRange:(NSRange)range
                replacementString:(NSString*)string {
  if (![self.types containsObject:@"beforeinput"]) return YES;
  NSDictionary* fields = @{
    @"range": @{@"location": @(range.location), @"length": @(range.length)},
    @"replacementString": string ?: @"",
  };
  return [self ask:@"beforeinput"
             field:textField
              json:@(nacre_bridge::EncodeJSON(fields).c_str())];
}

- (BOOL)textFieldShouldClear:(UITextField*)textField {
  return [self ask:@"beforeclear" field:textField json:nil];
}

- (BOOL)textFieldShouldReturn:(UITextField*)textField {
  return [self ask:@"beforereturn" field:textField json:nil];
}

- (void)textFieldDidChangeSelection:(UITextField*)textField {
  if (![self.types containsObject:@"selectionchange"]) return;
  nacre_bridge::NacreEmitEvent(textField, "UITextField", @"selectionchange");
}

@end

namespace nacre_bridge {

static void* RequireScrollTextSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static bool TryParseFiniteNumber(const std::string& raw, double* out) {
  size_t start = 0;
  while (start < raw.size() && (raw[start] == ' ' || raw[start] == '\t' ||
                                raw[start] == '\n' || raw[start] == '\r')) {
    start++;
  }
  size_t end = raw.size();
  while (end > start && (raw[end - 1] == ' ' || raw[end - 1] == '\t' ||
                         raw[end - 1] == '\n' || raw[end - 1] == '\r')) {
    end--;
  }
  if (start == end) return false;
  std::string trimmed = raw.substr(start, end - start);
  char* parse_end = nullptr;
  double val = std::strtod(trimmed.c_str(), &parse_end);
  if (parse_end != trimmed.c_str() + trimmed.size() || !std::isfinite(val)) {
    return false;
  }
  *out = val;
  return true;
}

static bool ReadNonNegativeClampedUInt(nacre::NativeCall& call, nacre::JsValue val,
                                       const char* what, NSUInteger* out) {
  double d = 0.0;
  if (!call.AsDoubleValue(val, what, &d)) return false;
  double truncated = std::trunc(d) + 0.0;
  if (truncated < 0.0) {
    call.ThrowTypeError(std::string(what) + " must be a non-negative integer");
    return false;
  }
  static const double kLargest = 9007199254740991.0;
  *out = static_cast<NSUInteger>(truncated > kLargest ? kLargest : truncated);
  return true;
}

static bool ReadRangeArg(nacre::NativeCall& call, int index, const char* what, NSRange* out) {
  nacre::JsValue obj = call.Arg(index);
  if (obj.opaque == nullptr || !call.IsObjectValue(obj) ||
      call.DescribeValue(obj) == "an array") {
    call.ThrowTypeError(std::string(what) + " needs an object with location and length");
    return false;
  }
  nacre::JsValue loc_v = call.Field(obj, "location");
  if (loc_v.opaque == nullptr) {
    call.ThrowTypeError(std::string(what) + " is missing location");
    return false;
  }
  nacre::JsValue len_v = call.Field(obj, "length");
  if (len_v.opaque == nullptr) {
    call.ThrowTypeError(std::string(what) + " is missing length");
    return false;
  }
  NSUInteger loc = 0;
  NSUInteger len = 0;
  if (!ReadNonNegativeClampedUInt(call, loc_v, (std::string(what) + ".location").c_str(), &loc)) {
    return false;
  }
  if (!ReadNonNegativeClampedUInt(call, len_v, (std::string(what) + ".length").c_str(), &len)) {
    return false;
  }
  *out = NSMakeRange(loc, len);
  return true;
}

static void ReturnNSRange(nacre::NativeCall& call, NSRange r) {
  double fields[] = {static_cast<double>(r.location), static_cast<double>(r.length)};
  call.ReturnStruct("NSRange", fields, 2);
}

static void ReturnMarkedTextRange(nacre::NativeCall& call, id<UITextInput> input) {
  UITextRange* marked = input.markedTextRange;
  if (marked == nil) {
    call.ReturnNull();
    return;
  }
  NSInteger location = [input offsetFromPosition:input.beginningOfDocument toPosition:marked.start];
  NSInteger length = [input offsetFromPosition:marked.start toPosition:marked.end];
  ReturnNSRange(call, NSMakeRange(static_cast<NSUInteger>(MAX(location, (NSInteger)0)),
                                  static_cast<NSUInteger>(MAX(length, (NSInteger)0))));
}

static void ReturnTextInputAccessoryView(nacre::NativeCall& call, UIResponder* responder) {
  UIView* accessory = responder.inputAccessoryView;
  call.ReturnOwnedNative("inputAccessoryView",
                         {NacreKeep(accessory), ScrollTextViewClassName(accessory)});
}

static void SetTextInputAccessoryView(nacre::NativeCall& call, UIResponder* responder) {
  void* view_ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIView", true, "inputAccessoryView", &view_ptr)) return;
  UIView* accessory = (__bridge UIView*)view_ptr;
  if (responder.inputAccessoryView != accessory) {
    [(id)responder setInputAccessoryView:accessory];
    if (responder.isFirstResponder) [responder reloadInputViews];
  }
  call.Own("inputAccessoryView", call.Arg(0));
}

// ---- UIScrollView ----

static void ScrollView_scrollIndicatorInsets_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "scrollIndicatorInsets");
  if (!raw) return;
  UIScrollView* sv = (__bridge UIScrollView*)raw;
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
  UIEdgeInsets val = sv.scrollIndicatorInsets;
#pragma clang diagnostic pop
  double fields[] = {val.top, val.left, val.bottom, val.right};
  call.ReturnStruct("UIEdgeInsets", fields, 4);
}

static void ScrollView_scrollIndicatorInsets_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "scrollIndicatorInsets");
  if (!raw) return;
  UIScrollView* sv = (__bridge UIScrollView*)raw;
  nacre::JsValue val_obj = call.Arg(0);
  double val_top = 0.0;
  double val_left = 0.0;
  double val_bottom = 0.0;
  double val_right = 0.0;
  if (!call.ReadDoubleField(val_obj, "top", "scrollIndicatorInsets.top", &val_top)) return;
  if (!call.ReadDoubleField(val_obj, "left", "scrollIndicatorInsets.left", &val_left)) return;
  if (!call.ReadDoubleField(val_obj, "bottom", "scrollIndicatorInsets.bottom", &val_bottom)) return;
  if (!call.ReadDoubleField(val_obj, "right", "scrollIndicatorInsets.right", &val_right)) return;
  UIEdgeInsets val = UIEdgeInsetsMake(val_top, val_left, val_bottom, val_right);
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
  sv.scrollIndicatorInsets = val;
#pragma clang diagnostic pop
}

static NacreScrollTextZoomDelegate* ScrollTextZoomPart(UIScrollView* sv) {
  return objc_getAssociatedObject(sv, kNacreScrollTextZoomDelegateKey);
}

static NacreScrollTextZoomDelegate* ScrollTextAddZoomPart(UIScrollView* sv) {
  NacreScrollTextZoomDelegate* part = ScrollTextZoomPart(sv);
  if (part != nil) return part;
  part = [NacreScrollTextZoomDelegate new];
  part.types = [NSMutableSet set];
  objc_setAssociatedObject(sv, kNacreScrollTextZoomDelegateKey, part,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  NacreAddDelegatePart(sv, part);
  return part;
}

static void ScrollTextDropZoomPartIfUnused(UIScrollView* sv) {
  NacreScrollTextZoomDelegate* part = ScrollTextZoomPart(sv);
  if (part == nil || part.zoomView != nil || part.types.count > 0) return;
  NacreRemoveDelegatePart(sv, part);
  objc_setAssociatedObject(sv, kNacreScrollTextZoomDelegateKey, nil,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
}

static void ScrollView_decelerationRate_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "decelerationRate");
  if (!raw) return;
  UIScrollView* sv = (__bridge UIScrollView*)raw;
  id val = ValueForDecelerationRate(sv.decelerationRate);
  if ([val isKindOfClass:NSString.class]) {
    call.ReturnString(((NSString*)val).UTF8String);
  } else {
    call.ReturnNumber([val doubleValue]);
  }
}

static void ScrollView_decelerationRate_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "decelerationRate");
  if (!raw) return;
  UIScrollView* sv = (__bridge UIScrollView*)raw;
  nacre::JsValue arg = call.Arg(0);
  if (call.IsNumberValue(arg)) {
    double num = 0.0;
    if (!call.AsDouble(0, "decelerationRate", &num)) return;
    sv.decelerationRate = static_cast<CGFloat>(num);
    return;
  }
  if (call.IsStringValue(arg)) {
    std::string s;
    if (!call.AsString(0, &s)) return;
    CGFloat rate = 0.0;
    if (DecelerationRateFromValue(@(s.c_str()), &rate)) {
      sv.decelerationRate = rate;
      return;
    }
    double num = 0.0;
    if (TryParseFiniteNumber(s, &num)) {
      sv.decelerationRate = static_cast<CGFloat>(num);
      return;
    }
    call.Warn("unknown enum value '" + s + "' for decelerationRate; expected one of " +
              std::string(NamesForDecelerationRate().UTF8String) + ", ignored");
    return;
  }
  double num = 0.0;
  if (!call.AsDouble(0, "decelerationRate", &num)) return;
  sv.decelerationRate = static_cast<CGFloat>(num);
}

static void ScrollView_viewForZooming_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "viewForZooming");
  if (!raw) return;
  UIScrollView* sv = (__bridge UIScrollView*)raw;
  UIView* zv = ScrollTextZoomPart(sv).zoomView;
  call.ReturnNative({NacreKeep(zv), ScrollTextViewClassName(zv)});
}

static void ScrollView_viewForZooming_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "viewForZooming");
  if (!raw) return;
  UIScrollView* sv = (__bridge UIScrollView*)raw;
  void* view_ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIView", true, "viewForZooming", &view_ptr)) return;
  UIView* zv = (__bridge UIView*)view_ptr;
  if (zv != nil) {
    ScrollTextAddZoomPart(sv).zoomView = zv;
  } else {
    NacreScrollTextZoomDelegate* part = ScrollTextZoomPart(sv);
    if (part != nil) {
      part.zoomView = nil;
      ScrollTextDropZoomPartIfUnused(sv);
    }
  }
}

// ---- UIStackView ----

void NacreScrollText_UIStackView_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    UIStackView* stack = [[UIStackView alloc] init];
    call.BindSelf({NacreKeep(stack), "UIStackView"});
    return;
  }
  bool is_null = false;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "UIStackView", true, &is_null, &items)) return;
  NSMutableArray<UIView*>* views = [NSMutableArray arrayWithCapacity:items.size()];
  for (size_t i = 0; i < items.size(); ++i) {
    void* view_ptr = nullptr;
    if (!call.AsNativeValue(items[i], "UIView", false, "UIStackView", &view_ptr)) return;
    [views addObject:(__bridge UIView*)view_ptr];
  }
  UIStackView* stack = nil;
  @try {
    stack = [[UIStackView alloc] initWithArrangedSubviews:views];
  } @catch (NSException* e) {
    call.ThrowTypeError(
        [NSString stringWithFormat:@"UIStackView: raised %@ (%@)", e.name, e.reason ?: @""]
            .UTF8String);
    return;
  }
  call.BindSelf({NacreKeep(stack), "UIStackView"});
  for (const nacre::JsValue& item : items) {
    call.OwnOne("subviews", item);
  }
}

static void StackView_alignment_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "alignment");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  NSString* name = NameForStackAlignment(stack.alignment);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static void StackView_alignment_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "alignment");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  std::string name;
  if (!call.AsString(0, &name)) return;
  UIStackViewAlignment a;
  if (!StackAlignmentFromName(@(name.c_str()), &a)) {
    call.Warn("unknown enum value '" + name + "' for alignment; expected one of " +
              std::string(NamesForStackAlignment().UTF8String) + ", ignored");
    return;
  }
  stack.alignment = a;
}

static void StackView_spacing_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "spacing");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  id val = ValueForStackSpacing(stack.spacing);
  if ([val isKindOfClass:NSString.class]) {
    call.ReturnString(((NSString*)val).UTF8String);
  } else {
    call.ReturnNumber([val doubleValue]);
  }
}

static void StackView_spacing_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "spacing");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  nacre::JsValue arg = call.Arg(0);
  if (call.IsNumberValue(arg)) {
    double num = 0.0;
    if (!call.AsDouble(0, "spacing", &num)) return;
    stack.spacing = static_cast<CGFloat>(num);
    return;
  }
  if (call.IsStringValue(arg)) {
    std::string s;
    if (!call.AsString(0, &s)) return;
    CGFloat sp = 0.0;
    if (StackSpacingFromValue(@(s.c_str()), &sp, NO)) {
      stack.spacing = sp;
      return;
    }
    double num = 0.0;
    if (TryParseFiniteNumber(s, &num)) {
      stack.spacing = static_cast<CGFloat>(num);
      return;
    }
    call.Warn("unknown enum value '" + s + "' for spacing; expected one of " +
              std::string(NamesForStackSpacing(NO).UTF8String) + ", ignored");
    return;
  }
  double num = 0.0;
  if (!call.AsDouble(0, "spacing", &num)) return;
  stack.spacing = static_cast<CGFloat>(num);
}

static void StackView_arrangedSubviews_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "arrangedSubviews");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  NSArray<UIView*>* views = stack.arrangedSubviews;
  std::vector<nacre::JsValue> wrapped;
  std::vector<nacre::NativeObjectRef> refs;
  wrapped.reserve(views.count);
  refs.reserve(views.count);
  for (UIView* child in views) {
    nacre::NativeObjectRef ref{NacreKeep(child), ScrollTextViewClassName(child)};
    wrapped.push_back(call.WrapObject(ref));
    refs.push_back(ref);
  }
  call.OwnAll("arrangedSubviews", wrapped);
  call.ReturnNativeArray(refs);
}

static void StackView_addArrangedSubview(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "addArrangedSubview");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "UIView", false, "addArrangedSubview", &view_ptr)) return;
  UIView* child = (__bridge UIView*)view_ptr;
  @try {
    [stack addArrangedSubview:child];
  } @catch (NSException* e) {
    call.ThrowTypeError(
        [NSString stringWithFormat:@"addArrangedSubview: raised %@ (%@)", e.name, e.reason ?: @""]
            .UTF8String);
    return;
  }
  call.OwnOne("subviews", call.Arg(0));
  call.ReturnUndefined();
}

static void StackView_removeArrangedSubview(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "removeArrangedSubview");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "UIView", false, "removeArrangedSubview", &view_ptr)) return;
  [stack removeArrangedSubview:(__bridge UIView*)view_ptr];
  call.ReturnUndefined();
}

static void StackView_insertArrangedSubview(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "insertArrangedSubview");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "UIView", false, "insertArrangedSubview", &view_ptr)) return;
  if (!call.HasField(1, "atIndex")) {
    call.ThrowTypeError("insertArrangedSubview needs { atIndex }");
    return;
  }
  double idx_raw = 0.0;
  if (!call.ReadDoubleField(call.Arg(1), "atIndex", "atIndex", &idx_raw)) return;
  NSInteger index = static_cast<NSInteger>(std::trunc(idx_raw) + 0.0);
  if (index < 0 || static_cast<NSUInteger>(index) > stack.arrangedSubviews.count) {
    call.ThrowTypeError(
        [NSString stringWithFormat:@"insertArrangedSubview: atIndex %ld is out of range (0...%lu)",
                                   (long)index,
                                   (unsigned long)stack.arrangedSubviews.count]
            .UTF8String);
    return;
  }
  @try {
    [stack insertArrangedSubview:(__bridge UIView*)view_ptr atIndex:static_cast<NSUInteger>(index)];
  } @catch (NSException* e) {
    call.ThrowTypeError(
        [NSString stringWithFormat:@"insertArrangedSubview: raised %@ (%@)",
                                   e.name, e.reason ?: @""]
            .UTF8String);
    return;
  }
  call.OwnOne("subviews", call.Arg(0));
  call.ReturnUndefined();
}

static void StackView_setCustomSpacing(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "setCustomSpacing");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  if (!call.HasField(1, "afterView")) {
    call.ThrowTypeError("setCustomSpacing needs { afterView }");
    return;
  }
  CGFloat sp = 0.0;
  nacre::JsValue arg = call.Arg(0);
  if (call.IsNumberValue(arg)) {
    double num = 0.0;
    if (!call.AsDouble(0, "setCustomSpacing", &num)) return;
    sp = static_cast<CGFloat>(num);
  } else if (call.IsStringValue(arg)) {
    std::string s;
    if (!call.AsString(0, &s)) return;
    if (!StackSpacingFromValue(@(s.c_str()), &sp, YES)) {
      double num = 0.0;
      if (TryParseFiniteNumber(s, &num)) {
        sp = static_cast<CGFloat>(num);
      } else {
        call.ThrowTypeError(EnumError(@"setCustomSpacing", @(s.c_str()), NamesForStackSpacing(YES)));
        return;
      }
    }
  } else {
    double num = 0.0;
    if (!call.AsDouble(0, "setCustomSpacing", &num)) return;
    sp = static_cast<CGFloat>(num);
  }
  void* view_ptr = nullptr;
  if (!call.AsNativeValue(call.Field(call.Arg(1), "afterView"), "UIView", false,
                          "setCustomSpacing", &view_ptr)) {
    return;
  }
  [stack setCustomSpacing:sp afterView:(__bridge UIView*)view_ptr];
  call.ReturnUndefined();
}

static void StackView_customSpacingAfterView(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "customSpacingAfterView");
  if (!raw) return;
  UIStackView* stack = (__bridge UIStackView*)raw;
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "UIView", false, "customSpacingAfterView", &view_ptr)) return;
  CGFloat sp = [stack customSpacingAfterView:(__bridge UIView*)view_ptr];
  id val = ValueForStackSpacing(sp);
  if ([val isKindOfClass:NSString.class]) {
    call.ReturnString(((NSString*)val).UTF8String);
  } else {
    call.ReturnNumber([val doubleValue]);
  }
}

// ---- NSTextContainer ----

static void TextContainer_maximumNumberOfLines_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "maximumNumberOfLines");
  if (!raw) return;
  NSTextContainer* box = (__bridge NSTextContainer*)raw;
  call.ReturnInt(static_cast<int64_t>(box.maximumNumberOfLines));
}

static void TextContainer_maximumNumberOfLines_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "maximumNumberOfLines");
  if (!raw) return;
  NSTextContainer* box = (__bridge NSTextContainer*)raw;
  NSUInteger lines = 0;
  if (!ReadNonNegativeClampedUInt(call, call.Arg(0), "maximumNumberOfLines", &lines)) return;
  box.maximumNumberOfLines = lines;
}

// ---- Shared UITextView / UITextField helpers ----

static void ReturnKeyboardAppearance(nacre::NativeCall& call, UIKeyboardAppearance val) {
  NSString* name = NameForKeyboardAppearance(val);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static bool ParseKeyboardAppearanceOrWarn(nacre::NativeCall& call, UIKeyboardAppearance* out) {
  std::string name;
  if (!call.AsString(0, &name)) return false;
  if (!KeyboardAppearanceFromName(@(name.c_str()), out)) {
    call.Warn("unknown enum value '" + name + "' for keyboardAppearance; expected one of " +
              std::string(NamesForKeyboardAppearance().UTF8String) + ", ignored");
    return false;
  }
  return true;
}

static void ReturnTextContentType(nacre::NativeCall& call, UITextContentType val) {
  NSString* name = NameForTextContentType(val);
  if (name == nil) call.ReturnNull();
  else call.ReturnString(name.UTF8String);
}

static bool ParseTextContentTypeOrWarn(nacre::NativeCall& call, bool* is_null,
                                       UITextContentType* out) {
  if (call.IsNullOrUndefined(0)) {
    *is_null = true;
    *out = nil;
    return true;
  }
  *is_null = false;
  std::string name;
  if (!call.AsString(0, &name)) return false;
  if (!TextContentTypeFromName(@(name.c_str()), out)) {
    call.Warn("unknown enum value '" + name + "' for textContentType; expected one of " +
              std::string(NamesForTextContentType().UTF8String) + ", ignored");
    return false;
  }
  return true;
}

// ---- UITextView ----

static void TextView_text_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "text");
  if (!raw) return;
  UITextView* tv = (__bridge UITextView*)raw;
  call.ReturnUtf16(Utf16FromNSString(tv.text ?: @""));
}

static void TextView_text_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "text");
  if (!raw) return;
  UITextView* tv = (__bridge UITextView*)raw;
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &is_null, &u16)) return;
  tv.text = is_null ? @"" : NSStringFromUtf16(u16);
}

static void TextView_insertText(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "insertText");
  if (!raw) return;
  UITextView* tv = (__bridge UITextView*)raw;
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &is_null, &u16)) return;
  [tv insertText:(is_null ? @"" : NSStringFromUtf16(u16))];
  call.ReturnUndefined();
}

static void TextView_attributedText_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "attributedText");
  if (!raw) return;
  UITextView* tv = (__bridge UITextView*)raw;
  NSAttributedString* snap = [tv.attributedText copy];
  call.ReturnNative({NacreKeep(snap), "NSAttributedString"});
}

static void TextView_attributedText_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "attributedText");
  if (!raw) return;
  UITextView* tv = (__bridge UITextView*)raw;
  void* val_ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSAttributedString", true, "attributedText", &val_ptr)) return;
  NSAttributedString* attr = (__bridge NSAttributedString*)val_ptr;
  tv.attributedText = attr ?: [[NSAttributedString alloc] init];
  call.Own("attributedText", call.Arg(0));
}

static void TextView_selectedRange_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "selectedRange");
  if (!raw) return;
  UITextView* tv = (__bridge UITextView*)raw;
  ReturnNSRange(call, tv.selectedRange);
}

static void TextView_selectedRange_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "selectedRange");
  if (!raw) return;
  UITextView* tv = (__bridge UITextView*)raw;
  NSRange r;
  if (!ReadRangeArg(call, 0, "selectedRange", &r)) return;
  tv.selectedRange = r;
}

static void TextView_markedTextRange_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "markedTextRange");
  if (!raw) return;
  ReturnMarkedTextRange(call, (__bridge UITextView*)raw);
}

static void TextView_scrollRangeToVisible(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "scrollRangeToVisible");
  if (!raw) return;
  UITextView* tv = (__bridge UITextView*)raw;
  NSRange r;
  if (!ReadRangeArg(call, 0, "scrollRangeToVisible", &r)) return;
  [tv scrollRangeToVisible:r];
  call.ReturnUndefined();
}

static void TextView_keyboardAppearance_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "keyboardAppearance");
  if (!raw) return;
  ReturnKeyboardAppearance(call, ((__bridge UITextView*)raw).keyboardAppearance);
}

static void TextView_keyboardAppearance_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "keyboardAppearance");
  if (!raw) return;
  UIKeyboardAppearance val;
  if (!ParseKeyboardAppearanceOrWarn(call, &val)) return;
  ((__bridge UITextView*)raw).keyboardAppearance = val;
}

static void TextView_textContentType_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "textContentType");
  if (!raw) return;
  ReturnTextContentType(call, ((__bridge UITextView*)raw).textContentType);
}

static void TextView_textContentType_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "textContentType");
  if (!raw) return;
  bool is_null = false;
  UITextContentType val = nil;
  if (!ParseTextContentTypeOrWarn(call, &is_null, &val)) return;
  ((__bridge UITextView*)raw).textContentType = val;
}

static void TextView_inputAccessoryView_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "inputAccessoryView");
  if (!raw) return;
  ReturnTextInputAccessoryView(call, (__bridge UITextView*)raw);
}

static void TextView_inputAccessoryView_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "inputAccessoryView");
  if (!raw) return;
  SetTextInputAccessoryView(call, (__bridge UITextView*)raw);
}

// ---- UITextField ----

static void TextField_text_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "text");
  if (!raw) return;
  UITextField* field = (__bridge UITextField*)raw;
  call.ReturnUtf16(Utf16FromNSString(field.text ?: @""));
}

static void TextField_text_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "text");
  if (!raw) return;
  UITextField* field = (__bridge UITextField*)raw;
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &is_null, &u16)) return;
  field.text = is_null ? @"" : NSStringFromUtf16(u16);
}

static void TextField_insertText(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "insertText");
  if (!raw) return;
  UITextField* field = (__bridge UITextField*)raw;
  bool is_null = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &is_null, &u16)) return;
  [field insertText:(is_null ? @"" : NSStringFromUtf16(u16))];
  call.ReturnUndefined();
}

static void TextField_attributedText_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "attributedText");
  if (!raw) return;
  UITextField* field = (__bridge UITextField*)raw;
  NSAttributedString* snap = [field.attributedText copy];
  call.ReturnNative({NacreKeep(snap), "NSAttributedString"});
}

static void TextField_attributedText_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "attributedText");
  if (!raw) return;
  UITextField* field = (__bridge UITextField*)raw;
  void* val_ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSAttributedString", true, "attributedText", &val_ptr)) return;
  field.attributedText = (__bridge NSAttributedString*)val_ptr;
  call.Own("attributedText", call.Arg(0));
}

static void TextField_attributedPlaceholder_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "attributedPlaceholder");
  if (!raw) return;
  UITextField* field = (__bridge UITextField*)raw;
  NSAttributedString* snap = [field.attributedPlaceholder copy];
  call.ReturnNative({NacreKeep(snap), "NSAttributedString"});
}

static void TextField_attributedPlaceholder_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "attributedPlaceholder");
  if (!raw) return;
  UITextField* field = (__bridge UITextField*)raw;
  void* val_ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSAttributedString", true, "attributedPlaceholder", &val_ptr)) {
    return;
  }
  field.attributedPlaceholder = (__bridge NSAttributedString*)val_ptr;
  call.Own("attributedPlaceholder", call.Arg(0));
}

static void TextField_selectedRange_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "selectedRange");
  if (!raw) return;
  UITextField* field = (__bridge UITextField*)raw;
  UITextRange* selected = field.selectedTextRange;
  if (selected == nil) {
    ReturnNSRange(call, NSMakeRange(0, 0));
    return;
  }
  NSInteger location =
      [field offsetFromPosition:field.beginningOfDocument toPosition:selected.start];
  NSInteger length = [field offsetFromPosition:selected.start toPosition:selected.end];
  ReturnNSRange(call, NSMakeRange(static_cast<NSUInteger>(MAX(location, (NSInteger)0)),
                                  static_cast<NSUInteger>(MAX(length, (NSInteger)0))));
}

static void TextField_selectedRange_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "selectedRange");
  if (!raw) return;
  UITextField* field = (__bridge UITextField*)raw;
  NSRange range;
  if (!ReadRangeArg(call, 0, "selectedRange", &range)) return;
  const NSUInteger total = field.text.length;
  if (range.location > total) {
    range = NSMakeRange(total, 0);
  } else if (range.length > total - range.location) {
    range.length = 0;
  }
  UITextPosition* start =
      [field positionFromPosition:field.beginningOfDocument offset:(NSInteger)range.location];
  UITextPosition* end =
      start == nil ? nil : [field positionFromPosition:start offset:(NSInteger)range.length];
  if (start == nil || end == nil) return;
  field.selectedTextRange = [field textRangeFromPosition:start toPosition:end];
}

static void TextField_markedTextRange_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "markedTextRange");
  if (!raw) return;
  ReturnMarkedTextRange(call, (__bridge UITextField*)raw);
}

static void TextField_keyboardAppearance_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "keyboardAppearance");
  if (!raw) return;
  ReturnKeyboardAppearance(call, ((__bridge UITextField*)raw).keyboardAppearance);
}

static void TextField_keyboardAppearance_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "keyboardAppearance");
  if (!raw) return;
  UIKeyboardAppearance val;
  if (!ParseKeyboardAppearanceOrWarn(call, &val)) return;
  ((__bridge UITextField*)raw).keyboardAppearance = val;
}

static void TextField_textContentType_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "textContentType");
  if (!raw) return;
  ReturnTextContentType(call, ((__bridge UITextField*)raw).textContentType);
}

static void TextField_textContentType_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "textContentType");
  if (!raw) return;
  bool is_null = false;
  UITextContentType val = nil;
  if (!ParseTextContentTypeOrWarn(call, &is_null, &val)) return;
  ((__bridge UITextField*)raw).textContentType = val;
}

static void TextField_inputAccessoryView_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "inputAccessoryView");
  if (!raw) return;
  ReturnTextInputAccessoryView(call, (__bridge UITextField*)raw);
}

static void TextField_inputAccessoryView_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireScrollTextSelf(call, "inputAccessoryView");
  if (!raw) return;
  SetTextInputAccessoryView(call, (__bridge UITextField*)raw);
}

// ---- Event subscriptions ----

static NSArray<NSString*>* ScrollTextZoomEventNames(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ names = @[ @"zoombegin", @"zoom", @"zoomend" ]; });
  return names;
}

static NSArray<NSString*>* ScrollTextTextViewShouldEventNames(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = @[ @"beforefocus", @"beforeblur", @"beforeinput", @"linkclick" ];
  });
  return names;
}

static NSArray<NSString*>* ScrollTextTextFieldDelegateEventNames(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = @[
      @"beforefocus", @"beforeblur", @"beforeinput", @"beforeclear", @"beforereturn",
      @"selectionchange",
    ];
  });
  return names;
}

static NSNotificationName ScrollTextTextViewNotificationForEvent(NSString* type) {
  if ([type isEqualToString:@"focus"]) return UITextViewTextDidBeginEditingNotification;
  if ([type isEqualToString:@"blur"]) return UITextViewTextDidEndEditingNotification;
  if ([type isEqualToString:@"input"]) return UITextViewTextDidChangeNotification;
  return nil;
}

static NacreSubscribed ScrollTextSetSubscription(id object, NSString* type, BOOL on,
                                                   std::string* error) {
  (void)error;
  if ([object isKindOfClass:UITextField.class]) {
    if (![ScrollTextTextFieldDelegateEventNames() containsObject:type]) {
      return false;  // Let UIControl handle focus / input / blur / return / touch events.
    }
    UITextField* field = (UITextField*)object;
    NacreScrollTextTextFieldDelegate* d =
        objc_getAssociatedObject(field, kNacreScrollTextTextFieldDelegateKey);
    if (on) {
      if (d == nil) {
        d = [NacreScrollTextTextFieldDelegate new];
        d.types = [NSMutableSet set];
        objc_setAssociatedObject(field, kNacreScrollTextTextFieldDelegateKey, d,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        field.delegate = d;
      }
      [d.types addObject:type];
    } else if (d != nil) {
      [d.types removeObject:type];
      if (d.types.count == 0) {
        if (field.delegate == d) field.delegate = nil;
        objc_setAssociatedObject(field, kNacreScrollTextTextFieldDelegateKey, nil,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
    }
    return true;
  }

  if ([object isKindOfClass:UITextView.class]) {
    UITextView* tv = (UITextView*)object;
    if ([type isEqualToString:@"selectionchange"]) {
      NacreScrollTextTextViewSelectionDelegate* part =
          objc_getAssociatedObject(tv, kNacreScrollTextTextViewSelectionKey);
      if (on) {
        if (part == nil) {
          part = [NacreScrollTextTextViewSelectionDelegate new];
          objc_setAssociatedObject(tv, kNacreScrollTextTextViewSelectionKey, part,
                                   OBJC_ASSOCIATION_RETAIN_NONATOMIC);
          NacreAddDelegatePart(tv, part);
        }
      } else if (part != nil) {
        NacreRemoveDelegatePart(tv, part);
        objc_setAssociatedObject(tv, kNacreScrollTextTextViewSelectionKey, nil,
                                 OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      }
      return true;
    }

    if ([ScrollTextTextViewShouldEventNames() containsObject:type]) {
      NacreScrollTextTextViewShouldDelegate* part =
          objc_getAssociatedObject(tv, kNacreScrollTextTextViewShouldKey);
      if (on) {
        if (part == nil) {
          part = [NacreScrollTextTextViewShouldDelegate new];
          part.types = [NSMutableSet set];
          objc_setAssociatedObject(tv, kNacreScrollTextTextViewShouldKey, part,
                                   OBJC_ASSOCIATION_RETAIN_NONATOMIC);
          NacreAddDelegatePart(tv, part);
        }
        [part.types addObject:type];
      } else if (part != nil) {
        [part.types removeObject:type];
        if (part.types.count == 0) {
          NacreRemoveDelegatePart(tv, part);
          objc_setAssociatedObject(tv, kNacreScrollTextTextViewShouldKey, nil,
                                   OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        }
      }
      return true;
    }

    NSNotificationName notification = ScrollTextTextViewNotificationForEvent(type);
    if (notification != nil) {
      NacreScrollTextTextViewObserver* observer =
          objc_getAssociatedObject(tv, kNacreScrollTextTextViewObserverKey);
      if (on) {
        if (observer == nil) {
          observer = [NacreScrollTextTextViewObserver new];
          observer.types = [NSMutableSet set];
          objc_setAssociatedObject(tv, kNacreScrollTextTextViewObserverKey, observer,
                                   OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        }
        if ([observer.types containsObject:type]) return true;
        [observer.types addObject:type];
        [NSNotificationCenter.defaultCenter addObserver:observer
                                               selector:@selector(textViewNotified:)
                                                   name:notification
                                                 object:tv];
      } else if (observer != nil && [observer.types containsObject:type]) {
        [observer.types removeObject:type];
        [NSNotificationCenter.defaultCenter removeObserver:observer name:notification object:tv];
        if (observer.types.count == 0) {
          objc_setAssociatedObject(tv, kNacreScrollTextTextViewObserverKey, nil,
                                   OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        }
      }
      return true;
    }
    // Fall through to UIScrollView events below.
  }

  if ([object isKindOfClass:UIScrollView.class]) {
    UIScrollView* sv = (UIScrollView*)object;
    if ([ScrollTextZoomEventNames() containsObject:type]) {
      if (on) {
        [ScrollTextAddZoomPart(sv).types addObject:type];
      } else {
        NacreScrollTextZoomDelegate* part = ScrollTextZoomPart(sv);
        if (part != nil) {
          [part.types removeObject:type];
          ScrollTextDropZoomPartIfUnused(sv);
        }
      }
      return true;
    }

    if (IsScrollEventName(type)) {
      NacreScrollTextScrollDelegate* d =
          objc_getAssociatedObject(sv, kNacreScrollTextScrollDelegateKey);
      if (on) {
        if (d == nil) {
          d = [NacreScrollTextScrollDelegate new];
          d.types = [NSMutableSet set];
          objc_setAssociatedObject(sv, kNacreScrollTextScrollDelegateKey, d,
                                   OBJC_ASSOCIATION_RETAIN_NONATOMIC);
          NacreAddDelegatePart(sv, d);
        }
        [d.types addObject:type];
      } else if (d != nil) {
        [d.types removeObject:type];
        if (d.types.count == 0) {
          NacreRemoveDelegatePart(sv, d);
          objc_setAssociatedObject(sv, kNacreScrollTextScrollDelegateKey, nil,
                                   OBJC_ASSOCIATION_RETAIN_NONATOMIC);
        }
      }
      return true;
    }

    return NacreSubscribed::UnknownEvent;
  }

  return false;
}

}  // namespace nacre_bridge

@interface NacreScrollTextBridgeRegistration : NSObject
@end
@implementation NacreScrollTextBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;

  NacreExtendNativeClass(
      "UIScrollView",
      {
          {"scrollIndicatorInsets", ScrollView_scrollIndicatorInsets_Get,
           ScrollView_scrollIndicatorInsets_Set, nullptr},
          {"decelerationRate", ScrollView_decelerationRate_Get, ScrollView_decelerationRate_Set,
           nullptr},
          {"viewForZooming", ScrollView_viewForZooming_Get, ScrollView_viewForZooming_Set, nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UIStackView",
      {
          {"alignment", StackView_alignment_Get, StackView_alignment_Set, nullptr},
          {"spacing", StackView_spacing_Get, StackView_spacing_Set, nullptr},
          {"arrangedSubviews", StackView_arrangedSubviews_Get, nullptr, nullptr},
      },
      {
          {"addArrangedSubview", StackView_addArrangedSubview, nullptr},
          {"removeArrangedSubview", StackView_removeArrangedSubview, nullptr},
          {"insertArrangedSubview", StackView_insertArrangedSubview, nullptr},
          {"setCustomSpacing", StackView_setCustomSpacing, nullptr},
          {"customSpacingAfterView", StackView_customSpacingAfterView, nullptr},
      },
      {}, {});

  NacreExtendNativeClass(
      "NSTextContainer",
      {
          {"maximumNumberOfLines", TextContainer_maximumNumberOfLines_Get,
           TextContainer_maximumNumberOfLines_Set, nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UITextView",
      {
          {"text", TextView_text_Get, TextView_text_Set, nullptr},
          {"attributedText", TextView_attributedText_Get, TextView_attributedText_Set, nullptr},
          {"selectedRange", TextView_selectedRange_Get, TextView_selectedRange_Set, nullptr},
          {"markedTextRange", TextView_markedTextRange_Get, nullptr, nullptr},
          {"keyboardAppearance", TextView_keyboardAppearance_Get, TextView_keyboardAppearance_Set,
           nullptr},
          {"textContentType", TextView_textContentType_Get, TextView_textContentType_Set, nullptr},
          {"inputAccessoryView", TextView_inputAccessoryView_Get, TextView_inputAccessoryView_Set,
           nullptr},
      },
      {
          {"insertText", TextView_insertText, nullptr},
          {"scrollRangeToVisible", TextView_scrollRangeToVisible, nullptr},
      },
      {}, {});

  NacreExtendNativeClass(
      "UITextField",
      {
          {"text", TextField_text_Get, TextField_text_Set, nullptr},
          {"attributedText", TextField_attributedText_Get, TextField_attributedText_Set, nullptr},
          {"attributedPlaceholder", TextField_attributedPlaceholder_Get,
           TextField_attributedPlaceholder_Set, nullptr},
          {"selectedRange", TextField_selectedRange_Get, TextField_selectedRange_Set, nullptr},
          {"markedTextRange", TextField_markedTextRange_Get, nullptr, nullptr},
          {"keyboardAppearance", TextField_keyboardAppearance_Get, TextField_keyboardAppearance_Set,
           nullptr},
          {"textContentType", TextField_textContentType_Get, TextField_textContentType_Set,
           nullptr},
          {"inputAccessoryView", TextField_inputAccessoryView_Get, TextField_inputAccessoryView_Set,
           nullptr},
      },
      {
          {"insertText", TextField_insertText, nullptr},
      },
      {}, {});

  NacreDomain d;
  d.name = "scroll-text";
  d.classes = {UIScrollView.class, UITextView.class, UITextField.class};
  d.subscribe = ScrollTextSetSubscription;
  NacreRegisterDomain(d);
}
@end
