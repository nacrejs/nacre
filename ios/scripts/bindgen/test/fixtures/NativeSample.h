#define NS_ENUM(_type, _name) enum __attribute__((enum_extensibility(open))) _name : _type _name; enum _name : _type
#define NS_OPTIONS(_type, _name) enum __attribute__((flag_enum, enum_extensibility(open))) _name : _type _name; enum _name : _type
#define API_DEPRECATED(...) __attribute__((deprecated(__VA_ARGS__)))
#define API_AVAILABLE(...)
#define NS_UNAVAILABLE __attribute__((unavailable))
#define UI_APPEARANCE_SELECTOR

typedef signed char BOOL;
typedef long NSInteger;
typedef unsigned long NSUInteger;
typedef double CGFloat;
typedef struct CGColor *CGColorRef;

struct CGPoint { CGFloat x; CGFloat y; };
typedef struct CGPoint CGPoint;
struct CGRect { CGPoint origin; CGPoint size; };
typedef struct CGRect CGRect;

__attribute__((objc_root_class))
@interface NSObject
- (instancetype _Nonnull)init;
- (NSUInteger)hash;
@end

@interface NSString : NSObject
@end

@interface UIColor : NSObject
- (instancetype _Nonnull)init NS_UNAVAILABLE;
@property (class, nonatomic, readonly, nonnull) UIColor *redColor;
@property (class, nonatomic, readonly, nonnull) UIColor *glassTintColor API_AVAILABLE(ios(26.0));
+ (instancetype _Nonnull)colorWithRed:(CGFloat)red green:(CGFloat)green blue:(CGFloat)blue alpha:(CGFloat)alpha;
@end

typedef NS_ENUM(NSInteger, BoxMode) {
    BoxModePlain = 0,
    BoxModeGlass API_AVAILABLE(ios(26.0)) = 1,
};

@interface LegacyBox : NSObject
@property (nonatomic) BOOL isHidden;
@property (nonatomic) CGFloat alpha;
@property (nonatomic, strong, nullable) UIColor *backgroundColor;
@property (nonatomic, nullable) CGColorRef borderColor;
@property (nonatomic) BoxMode mode;
@property (nonatomic) BOOL legacyFocusFlag;
@property (nonatomic, strong, nullable) LegacyBox *child;
@property (nonatomic, weak, nullable) LegacyBox *parent;
- (void)layoutSubviews;
- (void)addChild:(LegacyBox * _Nonnull)child;
- (void)removeChild:(LegacyBox * _Nonnull)child;
- (void)futureMethod API_AVAILABLE(ios(27.0));
@end

API_AVAILABLE(ios(26.0))
@interface LegacyBox (ModernAdditions)
@property (nonatomic, copy, nullable) NSString *modernLabel;
- (void)applyModernReset;
@end

API_AVAILABLE(ios(26.0))
@interface ModernGlass : NSObject
- (instancetype _Nonnull)init NS_UNAVAILABLE;
+ (instancetype _Nonnull)effectWithStyle:(BoxMode)style;
@property (nonatomic) CGFloat spacing;
@property (nonatomic) BOOL prefersAdaptive API_AVAILABLE(ios(27.0));
@end
