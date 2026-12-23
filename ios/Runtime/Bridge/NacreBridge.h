// Internal interface of the capability-exposure layer.
//
// Only **declarations** live here: the dispatch functions that hand iOS capabilities to JS, and the
// small helpers they share. The implementations are split across several .mm files under Bridge/,
// one per capability domain.
//
// This is the runtime's internal header and is not public. The public surface is
// ios/Runtime/NacreRuntime.h.
#pragma once

#import <UIKit/UIKit.h>
#import <QuartzCore/QuartzCore.h>

#include <memory>
#include <mutex>
#include <string>
#include <vector>

#include "Engine.h"   // core/engine/, the engine shared by both platforms

// The set meant for capability packages (NacreKeep, NacreAsyncResult, DecodeJSON, the enum macros,
// the registration interface...) is in a header of its own, and the core takes them from there too.
#import "../NacreExtension.h"


// WebSocket's event outlet. NacreWebSocket.mm does not know NacreRuntime, so the runtime plugs this
// in at startup, the same way as the file system's done block.
// A nil json means no payload; a non-nil blob means the payload is a Blob (a binary message).
@class NacreBlob;
// Only mentioned in declarations; files that use them #import <WebKit/WebKit.h> themselves
@class WKWebView;
@class WKWebsiteDataStore;
typedef void (^NacreWebSocketEmit)(id task, NSString* type, NSString* json,
                                   NacreBlob* blob, const char* eventClass);

// The web page's event outlet, same approach. A nil json means no payload
typedef void (^NacreWebContentsEmit)(id contents, NSString* type, NSString* json,
                                     const char* eventClass);
// Outlet for cancelable web page events: after dispatch, answer hands back whether a listener
// canceled it. **answer must be called exactly once**: it is wired to a system callback, and if
// that callback is never answered, WebKit throws an exception
typedef void (^NacreWebContentsAsk)(id contents, NSString* type, NSString* json,
                                    const char* eventClass, void (^answer)(BOOL prevented));

// So it provides a singleton itself as the native pointer in the wrapper table.
@interface NacreDisplayLinkTarget : NSObject
@property(nonatomic, weak) id runtime;
@property(nonatomic, weak) CADisplayLink* link;
@property(nonatomic, assign) BOOL subscribed;
- (void)tick:(CADisplayLink*)sender;
@end

// Outlet for trait collection changes: whose traits changed, and what they were before
typedef void (^NacreTraitEmit)(id environment, UITraitCollection* previous);

// Frame information of an animated image, attached to that UIImage (see NacreAnimatedImage.mm).
// UIImage itself can only express "every frame has the same duration" and "loop forever"; the file
// carries more than that.
@interface NacreImageFrames : NSObject
@property(nonatomic, copy) NSArray<UIImage*>* images;
/// How long each frame is shown, in seconds. Same count as images
@property(nonatomic, copy) NSArray<NSNumber*>* durations;
/// How long one pass takes, in seconds
@property(nonatomic) NSTimeInterval duration;
/// How many times it plays in total. 0 means forever
@property(nonatomic) NSInteger loopCount;
@end

namespace nacre_bridge {

// A data snapshot for application: written on the main thread, read on the JS thread.
// UIKit may only be touched on the main thread, so the values are cached here; callbacks on the JS
// thread only read the cache and never touch UIKit.
struct AppSnapshot {
  std::string infoJSON;                 // Captured once at startup, never changes
  std::mutex mutex;                     // Guards the one below
  std::string environmentJSON = "{}";   // rebuilt on the main thread on relevant notifications
};

// ---- Logging, time ----
void WriteJSLog(nacre::LogLevel level, const std::string& message);
void WriteRuntimeLog(NSString* message);
double NowMs();

// ---- JSON and structs ----
id SanitizeForJSON(id value);
// EncodeJSON is declared in NacreExtension.h (capability packages need it too)
NSDictionary* PointToJSON(CGPoint p);
NSDictionary* SizeToJSON(CGSize z);
NSDictionary* InsetsToJSON(UIEdgeInsets i);
NSDictionary* RectToJSON(CGRect r);
NSDictionary* FrameRateRangeToJSON(CAFrameRateRange r);
CAFrameRateRange JSONToFrameRateRange(id v);
CGPoint JSONToPoint(id v);
CGSize JSONToSize(id v);
CGRect JSONToRect(id v);
UIEdgeInsets JSONToInsets(id v);
NSDictionary* DirectionalInsetsToJSON(NSDirectionalEdgeInsets i);
NSDirectionalEdgeInsets JSONToDirectionalInsets(id v);
NSDictionary* TransformToJSON(CGAffineTransform t);
CGAffineTransform JSONToTransform(id v);
// A layer's 3D transform: 16 fields m11...m44
NSDictionary* Transform3DToJSON(CATransform3D t);
CATransform3D JSONToTransform3D(id v);

// ---- Taking arguments ----
// RequireNumber / RequireInteger / RequireBool and the three macros NACRE_NUM / NACRE_INT /
// NACRE_BOOL moved to NacreExtension.h: capability packages use them to take arguments too.
// For places without an error outlet (struct decoding, colors): anything that is not a number
// becomes 0, never a crash
double SafeNumber(id value);

static inline void* RequireBridgeSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static inline const char* BridgeControllerClassName(UIViewController* vc) {
  if ([vc isKindOfClass:UINavigationController.class]) return "UINavigationController";
  if ([vc isKindOfClass:UITabBarController.class]) return "UITabBarController";
  if ([vc isKindOfClass:UIAlertController.class]) return "UIAlertController";
  if ([vc isKindOfClass:UIActivityViewController.class]) return "UIActivityViewController";
  if ([vc isKindOfClass:NSClassFromString(@"UIImagePickerController")]) {
    return "UIImagePickerController";
  }
  return "UIViewController";
}

static inline bool ReadBridgeCGPointValue(nacre::NativeCall& call, nacre::JsValue v,
                                            const char* what, CGPoint* out,
                                            bool prefix_fields = false) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " must be a CGPoint");
    return false;
  }
  double x = 0.0;
  double y = 0.0;
  std::string x_what = prefix_fields ? std::string(what) + ".x" : what;
  std::string y_what = prefix_fields ? std::string(what) + ".y" : what;
  if (!call.ReadDoubleField(v, "x", x_what.c_str(), &x)) return false;
  if (!call.ReadDoubleField(v, "y", y_what.c_str(), &y)) return false;
  *out = CGPointMake(x, y);
  return true;
}

// How object values are taken, for the "write an object property" channel (those functions return
// void).
// Following Web IDL: objects are not converted. null is allowed, since these properties are all
// nullable in ObjC; a given object must be of the required class, otherwise the error is filled in
// and the enclosing function returns.
// The old way was `[value isKindOfClass:X.class] ? value : nil`: a wrong type was treated as nil,
// so label.font = someColor silently cleared the font.
#define NACRE_OBJECT_OR_NIL(v, Cls, what)                              \
  ({                                                                   \
    id _ov = (v);                                                      \
    if (_ov != nil && ![_ov isKindOfClass:[Cls class]]) {              \
      nacre_bridge::ObjectTypeError((what), #Cls, true, error);        \
      return;                                                          \
    }                                                                  \
    (Cls*)_ov;                                                         \
  })
void ObjectTypeError(const std::string& what, const char* className, bool nullable,
                     std::string* error);

// ---- Environment snapshot ----
NSString* BackgroundRefreshName(UIBackgroundRefreshStatus status);
NSString* SceneActivationName(UISceneActivationState state);
const char* StateName(int state);
void RebuildEnvironment(const std::shared_ptr<AppSnapshot>& snapshot);
std::string InfoDictionaryJSON();
// The script directory the host shell gives the runtime (JS/ inside the app bundle in the
// template). application.fileSystem.assets is the assets/ under it: the CLI copies the project's
// assets/ there
void NacreSetScriptsDirectory(NSURL* directory);

// ---- Enums (the numeric-enum macro is in NacreExtension.h; these are the other two kinds) ----
// Enums whose values are NSString constants (kCAFillRuleNonZero, kCACornerCurveCircular...).
// The only difference from NACRE_ENUM_MAP: that macro's values must be numbers (NS_ENUM).
//
// **Ordered pairs** rather than a dictionary, for the same reason as StackAlignment: when one value
// has two names, the reverse lookup needs a definite answer, which an unordered dictionary cannot
// give. Before the macro existed these were seven identical copies, and a mix-up between them
// (NamesForLineJoin iterating LineCapPairs) was **invisible** to the three-way check: it extracts
// names from the source text of LineJoinPairs and does not look at what the function body uses.
// With each name appearing only once, that kind of mistake is impossible.
#define NACRE_STRING_ENUM_MAP(FuncName, ...)                                  \
  static NSArray<NSArray*>* FuncName##Pairs(void) {                           \
    static NSArray<NSArray*>* pairs;                                          \
    static dispatch_once_t once;                                              \
    dispatch_once(&once, ^{ pairs = @[__VA_ARGS__]; });                       \
    return pairs;                                                             \
  }                                                                           \
  NSString* FuncName##FromName(NSString* name) {                              \
    if (![name isKindOfClass:NSString.class]) return nil;                     \
    for (NSArray* pair in FuncName##Pairs()) {                                \
      if ([pair[0] isEqualToString:name]) return pair[1];                     \
    }                                                                         \
    return nil;                                                               \
  }                                                                           \
  NSString* NameFor##FuncName(NSString* value) {                              \
    for (NSArray* pair in FuncName##Pairs()) {                                \
      if ([pair[1] isEqualToString:value]) return pair[0];                    \
    }                                                                         \
    return nil;                                                               \
  }                                                                           \
  NSString* NamesFor##FuncName(void) {                                        \
    NSMutableArray<NSString*>* names = [NSMutableArray array];                \
    for (NSArray* pair in FuncName##Pairs()) [names addObject:pair[0]];       \
    return [names componentsJoinedByString:@" / "];                           \
  }

// Bitmasks. One number splits into a set of names, so on the JS side it is an array of strings.
// The single-value enum macros are not enough: they map one name to one value, while this needs
// splitting and combining in both directions.
#define NACRE_MASK_MAP(FuncName, Type, ...)                                   \
  static NSDictionary<NSString*, NSNumber*>* FuncName##Table(void) {          \
    static NSDictionary<NSString*, NSNumber*>* table;                         \
    static dispatch_once_t once;                                              \
    dispatch_once(&once, ^{ table = @{__VA_ARGS__}; });                       \
    return table;                                                             \
  }                                                                           \
  BOOL FuncName##FromNames(id value, Type* out, id* bad) {                    \
    *bad = nil;                                                               \
    /* "not an array" and "unknown name" are different errors, reported separately */                        \
    if (![value isKindOfClass:NSArray.class]) return NO;                      \
    NSDictionary<NSString*, NSNumber*>* table = FuncName##Table();            \
    Type mask = (Type)0;                                                      \
    for (id name in (NSArray*)value) {                                        \
      NSNumber* bit = [name isKindOfClass:NSString.class] ? table[name] : nil; \
      if (bit == nil) { *bad = name; return NO; }                             \
      mask = (Type)(mask | (Type)bit.unsignedIntegerValue);                   \
    }                                                                         \
    *out = mask;                                                              \
    return YES;                                                               \
  }                                                                           \
  NSArray<NSString*>* NamesIn##FuncName(Type value) {                         \
    NSDictionary<NSString*, NSNumber*>* table = FuncName##Table();            \
    NSArray<NSString*>* keys = [table.allKeys                                 \
        sortedArrayUsingComparator:^NSComparisonResult(NSString* a, NSString* b) { \
          return [table[a] compare:table[b]];                                 \
        }];                                                                   \
    NSMutableArray<NSString*>* out = [NSMutableArray array];                  \
    for (NSString* key in keys) {                                             \
      if (value & (Type)table[key].unsignedIntegerValue) [out addObject:key]; \
    }                                                                         \
    return out;                                                               \
  }                                                                           \
  NSString* NamesFor##FuncName(void) { return JoinEnumNames(FuncName##Table()); }



// Declarations for string enums, paired with NACRE_STRING_ENUM_MAP
#define NACRE_STRING_ENUM_DECL(FuncName)                \
  NSString* FuncName##FromName(NSString* name);         \
  NSString* NameFor##FuncName(NSString* value);         \
  NSString* NamesFor##FuncName(void);


// Bitmasks. The only difference from single-value enums: one number corresponds to **a set** of
// names, so on the JS side it is an array of strings. An empty array is valid (nothing selected),
// but "not an array" must throw.
#define NACRE_MASK_DECL(FuncName, Type)                 \
  BOOL FuncName##FromNames(id value, Type* out, id* bad); \
  NSArray<NSString*>* NamesIn##FuncName(Type value);    \
  NSString* NamesFor##FuncName(void);

NACRE_ENUM_DECL(TextAlignment, NSTextAlignment)
NACRE_ENUM_DECL(WebNavigationType, NSInteger)
NACRE_ENUM_DECL(LineBreakMode, NSLineBreakMode)
NACRE_ENUM_DECL(ContentMode, UIViewContentMode)
NACRE_ENUM_DECL(BaselineAdjustment, UIBaselineAdjustment)
NACRE_ENUM_DECL(ImageOrientation, UIImageOrientation)
NACRE_ENUM_DECL(ImageRenderingMode, UIImageRenderingMode)
NACRE_ENUM_DECL(ImageResizingMode, UIImageResizingMode)
NACRE_ENUM_DECL(LayoutRelation, NSLayoutRelation)
NACRE_ENUM_DECL(LayoutAttribute, NSLayoutAttribute)
NACRE_ENUM_DECL(LayoutConstraintAxis, UILayoutConstraintAxis)
NACRE_MASK_DECL(CornerMask, CACornerMask)
NACRE_MASK_DECL(ControlState, UIControlState)
// Control events: the values themselves are bits, but JS subscribes to one type at a time, so they
// are looked up as single values
NACRE_ENUM_DECL(ControlEvent, UIControlEvents)
NACRE_ENUM_DECL(ControlHorizontalAlignment, UIControlContentHorizontalAlignment)
NACRE_ENUM_DECL(ControlVerticalAlignment, UIControlContentVerticalAlignment)
NACRE_ENUM_DECL(ButtonType, UIButtonType)
NACRE_ENUM_DECL(ButtonRole, UIButtonRole)
// ---- Text fields ----
NACRE_ENUM_DECL(KeyboardType, UIKeyboardType)
NACRE_ENUM_DECL(ReturnKeyType, UIReturnKeyType)
NACRE_ENUM_DECL(TextAutocapitalizationType, UITextAutocapitalizationType)
NACRE_ENUM_DECL(TextAutocorrectionType, UITextAutocorrectionType)
NACRE_ENUM_DECL(TextSpellCheckingType, UITextSpellCheckingType)
NACRE_ENUM_DECL(KeyboardAppearance, UIKeyboardAppearance)
NACRE_ENUM_DECL(TextBorderStyle, UITextBorderStyle)
NACRE_ENUM_DECL(TextFieldViewMode, UITextFieldViewMode)
// textContentType is NSString constants, not an NS_ENUM, so it does not go through that macro
BOOL TextContentTypeFromName(NSString* name, UITextContentType* out);
NSString* NameForTextContentType(UITextContentType value);
NSString* NamesForTextContentType(void);
NACRE_ENUM_DECL(StackDistribution, UIStackViewDistribution)
NACRE_ENUM_DECL(ModalPresentationStyle, UIModalPresentationStyle)
NACRE_ENUM_DECL(ModalTransitionStyle, UIModalTransitionStyle)
BOOL TabBarMinimizeBehaviorFromName(NSString* name, UITabBarMinimizeBehavior* out) API_AVAILABLE(ios(26.0));
NSString* NameForTabBarMinimizeBehavior(UITabBarMinimizeBehavior value) API_AVAILABLE(ios(26.0));
NSString* NamesForTabBarMinimizeBehavior(void);
NACRE_ENUM_DECL(BarButtonSystemItem, UIBarButtonSystemItem)
// The second enum with an alias (done == prominent); it does not go through the macro either, see
// NacreEnums.mm
NACRE_ENUM_DECL(BarButtonItemStyle, UIBarButtonItemStyle)
NACRE_ENUM_DECL(IndicatorStyle, UIScrollViewIndicatorStyle)
NACRE_ENUM_DECL(ContentInsetAdjustmentBehavior,
                UIScrollViewContentInsetAdjustmentBehavior)
// UIStackViewAlignment is the first enum with aliases (leading==top, trailing==bottom), so it does
// not go through NACRE_ENUM_MAP: that macro's NameFor iterates an unordered dictionary, and when
// one value has two keys the string read back is not deterministic. The implementation uses ordered
// pairs instead, see NacreEnums.mm
NACRE_ENUM_DECL(StackAlignment, UIStackViewAlignment)

// A state **used as an argument** differs from reading state: 'normal' must be accepted. Its value
// is 0 and it is not in the bitmask table, but setTitle(..., { forState: ['normal'] }) is the most
// common way to write it.
BOOL ControlStateArgFromNames(id value, UIControlState* out, id* bad);
NSString* NamesForControlStateArg(void);

// spacing's two sentinel values (UseSystem is FLT_MIN, UseDefault is FLT_MAX) are the strings
// 'system' / 'default' on the JS side. The numbers do not cross the bridge, for the same reason as
// enums: expecting JS developers to type 1.1754943508222875e-38 is unrealistic, and hard-coding a
// platform constant into JS breaks on another platform.
// With allowDefault NO only 'system' is accepted: setting the spacing property to UseDefault has
// the effect of 0 and is meaningless; only setCustomSpacing:afterView: needs to "take it back".
BOOL StackSpacingFromValue(id value, CGFloat* out, BOOL allowDefault);
id ValueForStackSpacing(CGFloat spacing);
NSString* NamesForStackSpacing(BOOL allowDefault);

// decelerationRate is, like spacing, "a number or a named constant": Normal is 0.998 and Fast is
// 0.99, which nobody remembers, but it does accept any number.
BOOL DecelerationRateFromValue(id value, CGFloat* out);
id ValueForDecelerationRate(CGFloat rate);
NSString* NamesForDecelerationRate(void);

// UIScrollView's event names. They derive from the delegate's method names rather than ObjC
// constants, so they follow our own naming convention of all lowercase (consistent with the scene /
// window events).
BOOL IsPresentationEventName(NSString* name);
NSString* NamesForPresentationEvent(void);
BOOL IsBarButtonEventName(NSString* name);
NSString* NamesForBarButtonEvent(void);
BOOL IsNavEventName(NSString* name);
NSString* NamesForNavEvent(void);
BOOL IsTabEventName(NSString* name);
NSString* NamesForTabEvent(void);
BOOL IsScrollEventName(NSString* name);
NSString* NamesForScrollEvent(void);

// cornerCurve's values are NSString constants, not an enum, same as text styles
NACRE_STRING_ENUM_DECL(CornerCurve)

// Gradient types. NSString constants like cornerCurve (kCAGradientLayerAxial...)
NACRE_STRING_ENUM_DECL(GradientType)

// CAShapeLayer's three enums. NSString constants again (kCAFillRuleNonZero...)
NACRE_STRING_ENUM_DECL(FillRule)
NACRE_STRING_ENUM_DECL(LineCap)
NACRE_STRING_ENUM_DECL(LineJoin)

// Animation fill modes and timing function names. NSString constants again.
// NameForTimingFunctionName is unused (timing functions are objects and are not read back by name),
// but the macro generates it anyway; one special case fewer is worth more than one function saved
NACRE_STRING_ENUM_DECL(FillMode)
NACRE_STRING_ENUM_DECL(TimingFunctionName)
// Keyframes: the calculation mode, and whether to rotate when moving along a path
NACRE_STRING_ENUM_DECL(CalculationMode)
NACRE_STRING_ENUM_DECL(RotationMode)
// Run loop modes: which mode a CADisplayLink is added to
NACRE_STRING_ENUM_DECL(RunLoopMode)
BOOL IsAnimationEventName(NSString* name);
NSString* NamesForAnimationEvent(void);
// Which control events carry touch points. The table exists only once, in the native layer, see
// NacreEnumsControl.mm
BOOL IsTouchControlEvent(NSString* name);
BOOL IsDisplayLinkEventName(NSString* name);
NSString* NamesForDisplayLinkEvent(void);

// CABasicAnimation's fromValue / toValue / byValue are id in ObjC; what type goes in **depends on
// keyPath**. This table can only live in the native layer.
typedef NS_ENUM(NSInteger, NacreAnimValueKind) {
  NacreAnimValueNumber = 0,
  NacreAnimValuePoint,
  NacreAnimValueSize,
  NacreAnimValueRect,
  NacreAnimValueColor,
  NacreAnimValuePath,
  NacreAnimValueImage,
  NacreAnimValueTransform3D,
};
BOOL AnimValueKindForKeyPath(NSString* keyPath, NacreAnimValueKind* out);
NSString* NamesForAnimationKeyPath(void);

// Which corners of a rounded rectangle to round. A bitmask, so it is an array of strings on the JS
// side.
// **allCorners is not accepted**: its value is ~0, which is not the same number as "all four
// selected" and would not round-trip. Listing all four rounds every corner.
NACRE_MASK_DECL(RectCorner, UIRectCorner)

// Font weights and text styles are not enums (CGFloat / NSString constants), but JS uses strings
// for them all the same
BOOL FontWeightFromName(NSString* name, UIFontWeight* out);
NSString* NamesForFontWeight(void);
UIFontTextStyle TextStyleFromName(NSString* name);
NSString* NamesForTextStyle(void);
// Priority is a float with only seven named values, so writing accepts a name or a number
BOOL LayoutPriorityFromValue(id value, UILayoutPriority* out);
NSString* NamesForLayoutPriority(void);

// ---- Auto Layout anchors ----
const char* AnchorClassName(NSLayoutAnchor* anchor);
nacre::NativeObjectRef AnchorNamed(id owner, const std::string& name);

// ---- Property dispatch ----
std::string ReadNativeProperty(id object, const std::string& name);
// warning: filled in (with error left empty) when an enum property is written with an unknown
// value. The value is untouched and JS logs a warning instead of throwing. Other errors still fill
// in error
void WriteNativeProperty(id object, const std::string& name, const std::string& json,
                         std::string* error, std::string* warning);

// "Was the most recent error an unknown enum value?" EnumError sets it; the property-write entry
// point clears it before dispatch and checks it afterwards. JS and native both run on the main
// thread, so a static variable is enough.
// It is used instead of matching the error text: the text is for people, and rewording it should
// not change behavior
void NacreClearUnknownEnumValue(void);
bool NacreSawUnknownEnumValue(void);
nacre::NativeObjectRef ReadNativeObjectProperty(id object, const std::string& name);
void WriteNativeObjectProperty(id object, const std::string& name, void* valuePtr,
                               std::string* error);
std::vector<nacre::NativeObjectRef> ReadNativeObjectArrayProperty(
    id object, const std::string& name);
void WriteNativeObjectArrayProperty(id object, const std::string& name,
                                    const std::vector<void*>& values,
                                    std::string* error);
nacre::NativeObjectRef ReadClassObjectProperty(const std::string& className,
                                               const std::string& name);
NSDictionary<NSString*, UIColor*>* NamedColors();

// Property implementations split by capability domain, one NacreProps*.mm per domain. The
// dispatcher only decides the order in which they are asked; see the notes at the top of
// NacreProperties.mm. Conventions:
//   read         returning nil means this domain does not know the name
//   write        returning YES means this domain handled it (written, or error filled in)
//   object read  returning a ref with an empty class_name means not handled
//   array read   only appends to refs; there is no "who claims first"

id ReadSceneProperty(id object, NSString* key);
BOOL WriteSceneProperty(id object, NSString* key, id value, std::string* error);
nacre::NativeObjectRef ReadSceneObjectProperty(id object, const std::string& name);
void WriteSceneObjectProperty(id object, const std::string& name, id value,
                              std::string* error);
void ReadSceneObjectArray(id object, const std::string& name, std::vector<nacre::NativeObjectRef>& refs);
BOOL WriteSceneObjectArray(id object, const std::string& name, const std::vector<void*>& values, std::string* error);

id ReadControlProperty(id object, NSString* key);
BOOL WriteControlProperty(id object, NSString* key, id value, std::string* error);
nacre::NativeObjectRef ReadControlObjectProperty(id object, const std::string& name);
void WriteControlObjectProperty(id object, const std::string& name, id value,
                                std::string* error);

id ReadLayoutProperty(id object, NSString* key);
BOOL WriteLayoutProperty(id object, NSString* key, id value, std::string* error);
nacre::NativeObjectRef ReadLayoutObjectProperty(id object, const std::string& name);

id ReadLayerProperty(id object, NSString* key);
BOOL WriteLayerProperty(id object, NSString* key, id value, std::string* error);
nacre::NativeObjectRef ReadLayerObjectProperty(id object, const std::string& name);
void WriteLayerObjectProperty(id object, const std::string& name, id value,
                              std::string* error);
void ReadLayerObjectArray(id object, const std::string& name, std::vector<nacre::NativeObjectRef>& refs);
BOOL WriteLayerObjectArray(id object, const std::string& name, const std::vector<void*>& values, std::string* error);

// Which class a CALayer* really is. The wrapper table caches by pointer, and once something is
// wrapped as a class it stays that class, so every place that hands a layer to JS must ask here
// rather than always writing "CALayer"; otherwise a gradient layer first read from sublayers would
// forever be a CALayer.
const char* LayerClassName(CALayer* layer);

// The haptic feedback, pasteboard and gesture domains are registered (the +load at the end of each
// file), so they are not declared here: the core does not know about them. Newly bound domains all
// do the same.

// ---- Cryptography ----
bool FillRandom(void* bytes, size_t length);
// Runs one crypto.subtle operation (NacreCrypto.mm). Returns false when the system crypto fails;
// called off the main thread
bool CryptoOperation(const nacre::CryptoRequest& request, std::vector<uint8_t>* out);

// ---- Trait collection ----
// One domain per file (NacreTrait.mm). Its enums are used only in that file, so they are not
// declared here
bool TraitObservable(id object);
bool TraitSetSubscription(id object, NSString* type, BOOL on, NacreTraitEmit emit,
                          std::string* error);
id ReadTraitProperty(id object, NSString* key);
BOOL WriteTraitProperty(id object, NSString* key, id value, std::string* error);
nacre::NativeObjectRef ReadTraitObjectProperty(id object, const std::string& name);

// ---- WebSocket ----
void WebSocketSetEmitter(NacreWebSocketEmit emit);
nacre::NativeObjectRef WebSocketConstruct(id urlValue, id options);
id ReadWebSocketProperty(id object, NSString* key);
BOOL WriteWebSocketProperty(id object, NSString* key, id value, std::string* error);
bool WebSocketCallAsync(id object, const std::string& name, const std::string& argsJSON,
                        const std::vector<void*>& argPtrs, NacreAsyncDone done);

const char* AnimationClassName(CAAnimation* anim);

id ReadViewProperty(id object, NSString* key);
BOOL WriteViewProperty(id object, NSString* key, id value, std::string* error);
nacre::NativeObjectRef ReadViewObjectProperty(id object, const std::string& name);
void ReadViewObjectArray(id object, const std::string& name, std::vector<nacre::NativeObjectRef>& refs);
void WriteViewObjectProperty(id object, const std::string& name, id value,
                             std::string* error);

id ReadResourceProperty(id object, NSString* key);
bool WriteResourceProperty(id object, NSString* key, id value, std::string* error);

// Decode a run of bytes as UTF-8 text the way the Web does (Blob and the response's text()):
// invalid bytes become U+FFFD and a leading BOM is removed.
// Uses core/engine's TextCodec, the same decoder as TextDecoder
NSString* NacreDecodeUtf8(NSData* data);
void ReadResourceObjectArray(id object, const std::string& name, std::vector<nacre::NativeObjectRef>& refs);

// ---- Animated images (NacreAnimatedImage.mm) ----
// When data is a multi-frame GIF / APNG / WebP, attach the frame information to image; otherwise
// return it unchanged
UIImage* NacreAttachFrames(UIImage* image, NSData* data);
// Decode an image (and animated frames if multi-frame) from bytes, optionally downsampling via
// kCGImageSourceThumbnailMaxPixelSize when maxPixelSize > 0
UIImage* NacreImageFromData(NSData* data, CGFloat scale, CGFloat maxPixelSize);
// Load an image (and animated frames if multi-frame) from a file path, optionally downsampling via
// kCGImageSourceThumbnailMaxPixelSize when maxPixelSize > 0
UIImage* NacreImageFromFile(NSString* path, CGFloat maxPixelSize);
// The bytes of the file imageNamed resolved to; nil if not found (for example when the image is in
// an Asset Catalog)
NSData* NacreDataForNamedImage(NSString* name, UIImage* image);
NacreImageFrames* NacreFramesOfImage(UIImage* image);
// Attach or remove the frame animation according to the image the image view should currently show
void NacreSyncFrameAnimation(UIImageView* view);
// Decode every frame in the background; done is called on a background thread
void NacrePrepareFramesForDisplay(UIImage* image, void (^done)(UIImage* ready));
// Decode downsampled thumbnail frames in the background; done is called on a background thread
void NacrePrepareFramesThumbnail(UIImage* image, CGSize size, void (^done)(UIImage* ready));
extern NSString* const NacreImageFramesAnimationKey;

// ---- Method dispatch ----
// name is the full ObjC selector (the JS layer turns "first segment + options" back into it), so
// the table here matches Apple's documentation one to one. Object arguments are NSNull in args; the
// real pointers sit at the same index in argPtrs.
void CallVoidMethod(id object, const std::string& name);
std::string CallMethod(id object, const std::string& name, const std::string& argsJSON,
                       const std::vector<void*>& argPtrs, std::string* error);
nacre::NativeObjectRef CallObjectMethod(id object, const std::string& name,
                                        const std::string& argsJSON,
                                        const std::vector<void*>& argPtrs,
                                        std::string* error);
std::vector<nacre::NativeObjectRef> CallObjectArrayMethod(
    id object, const std::string& name, const std::string& argsJSON,
    const std::vector<void*>& argPtrs, std::string* error);
// Class methods whose return value is not a native object. Same rules as CallMethod
std::string CallClassMethod(const std::string& className, const std::string& name,
                            const std::string& argsJSON,
                            const std::vector<void*>& argPtrs, std::string* error);
nacre::NativeObjectRef CallClassObjectMethod(const std::string& className,
                                             const std::string& name,
                                             const std::string& argsJSON,
                                             const std::vector<void*>& argPtrs,
                                             std::string* error);
nacre::NativeObjectRef ConstructNative(const std::string& className,
                                       const std::string& argsJSON,
                                       const std::vector<void*>& args,
                                       std::string* error);

// ---- Method-call argument pack ----
// NacreArgs moved to NacreExtension.h: registered domains need it too.

// ---- Navigation ----
// One domain per file, holding its branches on every channel; each entry point returns whether it
// claims the call
bool NavCallVoidMethod(id object, const std::string& name);
// The parent/child controller group (addChildViewController: etc.), accepted for any
// UIViewController
bool ContainerCallMethod(id object, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error);

// ---- Layers ----
// Same shape as navigation: one domain per file, each entry point returns whether it claims the
// call
bool LayerCallMethod(id object, NSString* sel, const NacreArgs& args,
                     std::string* out, std::string* error);

// ---- WebView ----
void WebViewSetEmitter(NacreWebContentsEmit emit);
void WebViewSetAsker(NacreWebContentsAsk ask);
void WebExecuteJavaScript(WKWebView* webView, NSString* code, BOOL isExpression,
                          NacreAsyncDone done);

// ---- Session (NacreWebSession.mm): partitions, cookies, clearing data ----
WKWebsiteDataStore* WebStoreForPartition(NSString* partition);
void WebSessionSetEmitter(NacreWebContentsEmit emit);

// ---- WebSocket ----
bool WebSocketCallMethod(id object, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error);

// Intl: the classes are all in built-in scripts; the native side only has a few class-level calls
// (NacreIntl.mm)
bool IntlCallClassMethod(const std::string& className, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error);
// The date group (NacreIntlDate.mm). Returns true when claimed
bool IntlDateCallClassMethod(NSString* sel, const NacreArgs& args, std::string* out,
                             std::string* error);
// The plural rules group (NacreIntlPlural.mm). Returns true when claimed
bool IntlPluralCallClassMethod(NSString* sel, const NacreArgs& args, std::string* out,
                               std::string* error);

// ---- Colors ----
// Upper-layer colors are strings parsed on the JS side (pure text processing); what crosses the
// bridge is a normalized spec.
UIColor* ColorFromSpec(id spec);
NSDictionary* ColorToSpec(UIColor* color);
bool ColorCallMethod(id object, const std::string& name, std::string* out);

// ---- Navigation pop gesture proxy (NacreNavigationAdditions.mm / NacreGesture.mm) ----
BOOL NacreNavKeepsPopWhenBarHidden(UINavigationController* nav);
void NacreGestureSyncNavProxy(UINavigationController* nav);


// ---- Capability domain dispatch (core use; registration half is in NacreExtension.h) ----
/// Capability packages that registered built-in scripts, sorted by package name. Run in order after
/// the core parts have finished
NSArray<NSBundle*>* NacreRegisteredPartBundles();
/// Ask each registered capability domain in turn and return the result of the one that claims it
bool NacreDispatchAsyncMethod(id object, const std::string& name, const std::string& argsJSON,
                              const std::vector<void*>& argPtrs, NacreAsyncDone done);
/// class_name is empty when nobody claims it
nacre::NativeObjectRef NacreDispatchClassObject(const std::string& className,
                                                const std::string& name);

// Dispatch of registered domains (NacreRegisterDomain) on each channel. The core dispatcher asks
// here before running its own chain of ifs. Same conventions as a single domain's handlers: a read
// returning nil / an empty ref means nobody claimed it; otherwise returning true means some domain
// handled it.
id NacreDomainRead(id object, NSString* key);
bool NacreDomainWrite(id object, NSString* key, id value, std::string* error);
nacre::NativeObjectRef NacreDomainReadObject(id object, const std::string& name);
bool NacreDomainWriteObject(id object, const std::string& name, id value,
                            std::string* error);
void NacreDomainReadObjectArray(id object, const std::string& name,
                                std::vector<nacre::NativeObjectRef>& refs);
bool NacreDomainWriteObjectArray(id object, const std::string& name,
                                 const std::vector<void*>& values, std::string* error);
bool NacreDomainCallVoid(id object, const std::string& name);
bool NacreDomainCall(id object, NSString* sel, const NacreArgs& args, std::string* out,
                     std::string* error);
bool NacreDomainCallObject(id object, NSString* sel, const NacreArgs& args,
                           nacre::NativeObjectRef* out, std::string* error);
bool NacreDomainCallObjectArray(id object, NSString* sel, const NacreArgs& args,
                                std::vector<nacre::NativeObjectRef>* out,
                                std::string* error);
bool NacreDomainConstruct(const std::string& className, const NacreArgs& args,
                          nacre::NativeObjectRef* out, std::string* error);
bool NacreDomainClassCall(const std::string& className, NSString* sel,
                          const NacreArgs& args, std::string* out, std::string* error);
bool NacreDomainClassCallObject(const std::string& className, NSString* sel,
                                const NacreArgs& args, nacre::NativeObjectRef* out,
                                std::string* error);
NacreSubscribed NacreDomainSubscribe(id object, NSString* type, BOOL on, std::string* error);

// Installs all native classes and extensions registered via NacreRegisterNativeClass /
// NacreExtendNativeClass into the newly constructed JS engine.
void NacreInstallNativeClasses(nacre::Engine* engine);

/// The other end of the event outlet: NacreRuntime plugs its own dispatch in at startup, and
/// registered domains reach it when they call NacreEmitEvent.... At most one of json and payload is
/// given.
typedef void (^NacreEventSink)(id object, const char* className, NSString* type,
                               NSString* json, id payload, const char* payloadClass,
                               const char* eventClass);
void NacreSetEventSink(NacreEventSink sink);

/// The other end of synchronous callbacks, also plugged in by NacreRuntime at startup.
/// ask: dispatch an event synchronously and return whether it was canceled. With cancelable NO it
/// is a "synchronous notification" and always returns NO.
/// call: call a piece of code JS registered; with later YES it runs on the next turn.
typedef BOOL (^NacreSyncAsk)(id object, const char* className, NSString* type,
                             NSString* json, BOOL cancelable, const char* eventClass);
typedef void (^NacreBlockCall)(NSInteger blockId, NSString* argsJSON, BOOL later);
void NacreSetSyncSinks(NacreSyncAsk ask, NacreBlockCall call);
/// The "need a value right now" end: dispatch synchronously, then hand back the value of the
/// event's field encoded as JSON text; nil when there is no answer. See NacreEmitEventForAnswer in
/// NacreExtension.h
typedef NSString* _Nullable (^NacreAnswerAsk)(id object, const char* className, NSString* type,
                                              NSString* json, NSString* field,
                                              const char* eventClass);
void NacreSetAnswerSink(NacreAnswerAsk ask);

// ---- Opened by a link ----
/// Adds the three link-receiving methods to the scene delegate's class and turns them into
/// application's openurl event. Called once at runtime startup: it must happen before the first
/// scene connects. See NacreOpenURL.mm
void InstallOpenURLForwarding(void);

// ---- File system ----
/// Whether it claims the call. If it does, it dispatches the work to a background queue itself and
/// calls done on a **background thread** when finished; getting back to the main thread is the
/// caller's job, since this file does not know NacreRuntime.
bool FileSystemCallAsync(id object, const std::string& name, const std::string& argsJSON,
                         const std::vector<void*>& argPtrs, NacreAsyncDone done);

// ---- URL ----
// Normalization is done entirely in the native layer (NSURLComponents + standardizedURL); the JS
// side only decodes.
std::string ParseURL(const std::string& text, const std::string& base);

}  // namespace nacre_bridge
