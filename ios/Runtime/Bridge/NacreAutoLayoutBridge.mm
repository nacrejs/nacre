// Handwritten C++ native extensions for the auto-layout domain on top of NacreAutoLayoutGen.mm.
#import "NacreBridge.h"

#include <cmath>
#include <cstdlib>
#include <cstring>

namespace nacre_bridge {

static void* RequireSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
      ? std::string(what) + ": this object is not connected to a scene yet"
      : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static NSString* AutoLayoutContentSizeCategoryName(UIContentSizeCategory category) {
  static NSArray<NSArray*>* pairs;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    pairs = @[
      @[ @"unspecified", UIContentSizeCategoryUnspecified ],
      @[ @"extraSmall", UIContentSizeCategoryExtraSmall ],
      @[ @"small", UIContentSizeCategorySmall ],
      @[ @"medium", UIContentSizeCategoryMedium ],
      @[ @"large", UIContentSizeCategoryLarge ],
      @[ @"extraLarge", UIContentSizeCategoryExtraLarge ],
      @[ @"extraExtraLarge", UIContentSizeCategoryExtraExtraLarge ],
      @[ @"extraExtraExtraLarge", UIContentSizeCategoryExtraExtraExtraLarge ],
      @[ @"accessibilityMedium", UIContentSizeCategoryAccessibilityMedium ],
      @[ @"accessibilityLarge", UIContentSizeCategoryAccessibilityLarge ],
      @[ @"accessibilityExtraLarge", UIContentSizeCategoryAccessibilityExtraLarge ],
      @[ @"accessibilityExtraExtraLarge", UIContentSizeCategoryAccessibilityExtraExtraLarge ],
      @[ @"accessibilityExtraExtraExtraLarge",
         UIContentSizeCategoryAccessibilityExtraExtraExtraLarge ],
    ];
  });
  for (NSArray* pair in pairs) {
    if ([pair[1] isEqualToString:category]) return pair[0];
  }
  return @"unspecified";
}

static void TraitCollectionPreferredContentSizeCategory_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "preferredContentSizeCategory");
  if (!raw) return;
  UITraitCollection* traits = (__bridge UITraitCollection*)raw;
  NSString* name = AutoLayoutContentSizeCategoryName(traits.preferredContentSizeCategory);
  call.ReturnString(name.UTF8String);
}

static void LayoutGuideOwningView_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "owningView");
  if (!raw) return;
  UILayoutGuide* guide = (__bridge UILayoutGuide*)raw;
  call.ReturnOwnedNative("owningView", {NacreKeep(guide.owningView), "UIView"});
}

static void LayoutConstraintIsActive_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "isActive");
  if (!raw) return;
  NSLayoutConstraint* c = (__bridge NSLayoutConstraint*)raw;
  call.ReturnBool(c.isActive);
}

static void LayoutConstraintIsActive_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "isActive");
  if (!raw) return;
  NSLayoutConstraint* c = (__bridge NSLayoutConstraint*)raw;
  bool active = false;
  if (!call.AsBool(0, &active)) return;
  @try {
    c.active = active;
  } @catch (NSException* e) {
    call.ThrowTypeError(
        [NSString stringWithFormat:@"failed to activate constraint: %@", e.reason].UTF8String);
  }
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

static void LayoutConstraintPriority_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "priority");
  if (!raw) return;
  NSLayoutConstraint* c = (__bridge NSLayoutConstraint*)raw;
  call.ReturnNumber(static_cast<double>(c.priority));
}

static void LayoutConstraintPriority_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireSelf(call, "priority");
  if (!raw) return;
  NSLayoutConstraint* c = (__bridge NSLayoutConstraint*)raw;
  std::string s;
  if (!call.AsString(0, &s)) return;
  UILayoutPriority priority = 0;
  if (LayoutPriorityFromValue(@(s.c_str()), &priority)) {
    c.priority = priority;
    return;
  }
  double num = 0.0;
  if (TryParseFiniteNumber(s, &num)) {
    c.priority = static_cast<UILayoutPriority>(num);
    return;
  }
  if (call.IsNullOrUndefined(0) || s == "NaN" || s == "Infinity" ||
      s == "-Infinity" || s == "[object Object]") {
    double checked = 0.0;
    if (!call.AsDouble(0, "priority", &checked)) return;
    c.priority = static_cast<UILayoutPriority>(checked);
    return;
  }
  call.Warn("unknown enum value '" + s + "' for priority; expected one of " +
            std::string(NamesForLayoutPriority().UTF8String) + ", ignored");
}

static bool RequireCompatibleAnchor(nacre::NativeCall& call, const char* methodName,
                                    NSLayoutAnchor** outSelf, NSLayoutAnchor** outOther) {
  auto* raw = RequireSelf(call, methodName);
  if (!raw) return false;
  id selfObj = (__bridge id)raw;
  if (![selfObj isKindOfClass:NSLayoutAnchor.class]) {
    call.ThrowTypeError(std::string(methodName) + ": Illegal invocation");
    return false;
  }
  NSLayoutAnchor* anchor = (NSLayoutAnchor*)selfObj;
  void* otherPtr = nullptr;
  if (!call.AsNative(0, "NSLayoutAnchor", false, methodName, &otherPtr)) return false;
  NSLayoutAnchor* other = (__bridge NSLayoutAnchor*)otherPtr;
  if (std::strcmp(AnchorClassName(anchor), AnchorClassName(other)) != 0) {
    call.ThrowTypeError(
        [NSString stringWithFormat:@"%s cannot be constrained to %s: their units are not compatible",
                                   AnchorClassName(anchor), AnchorClassName(other)]
            .UTF8String);
    return false;
  }
  *outSelf = anchor;
  *outOther = other;
  return true;
}

static void BuildAnchorConstraint(nacre::NativeCall& call, NSLayoutRelation relation,
                                  const char* methodName) {
  NSLayoutAnchor* anchor = nil;
  NSLayoutAnchor* other = nil;
  if (!RequireCompatibleAnchor(call, methodName, &anchor, &other)) return;

  bool hasMultiplier = call.HasField(1, "multiplier");
  bool hasConstant = call.HasField(1, "constant");
  double multiplier = 1.0;
  double constant = 0.0;
  if (hasMultiplier) {
    if (![anchor isKindOfClass:NSLayoutDimension.class]) {
      call.ThrowTypeError(std::string(methodName) +
                          ": multiplier is only supported on NSLayoutDimension");
      return;
    }
    if (!call.ReadDoubleField(call.Arg(1), "multiplier", "multiplier", &multiplier)) return;
  }
  if (hasConstant) {
    if (!call.ReadDoubleField(call.Arg(1), "constant", "constant", &constant)) return;
  }

  NSLayoutConstraint* made = nil;
  if (hasMultiplier) {
    NSLayoutDimension* dim = (NSLayoutDimension*)anchor;
    NSLayoutDimension* otherDim = (NSLayoutDimension*)other;
    if (hasConstant) {
      if (relation == NSLayoutRelationEqual) {
        made = [dim constraintEqualToAnchor:otherDim
                                 multiplier:(CGFloat)multiplier
                                   constant:(CGFloat)constant];
      } else if (relation == NSLayoutRelationGreaterThanOrEqual) {
        made = [dim constraintGreaterThanOrEqualToAnchor:otherDim
                                              multiplier:(CGFloat)multiplier
                                                constant:(CGFloat)constant];
      } else {
        made = [dim constraintLessThanOrEqualToAnchor:otherDim
                                           multiplier:(CGFloat)multiplier
                                             constant:(CGFloat)constant];
      }
    } else {
      if (relation == NSLayoutRelationEqual) {
        made = [dim constraintEqualToAnchor:otherDim multiplier:(CGFloat)multiplier];
      } else if (relation == NSLayoutRelationGreaterThanOrEqual) {
        made = [dim constraintGreaterThanOrEqualToAnchor:otherDim multiplier:(CGFloat)multiplier];
      } else {
        made = [dim constraintLessThanOrEqualToAnchor:otherDim multiplier:(CGFloat)multiplier];
      }
    }
  } else if (hasConstant) {
    if (relation == NSLayoutRelationEqual) {
      made = [anchor constraintEqualToAnchor:other constant:(CGFloat)constant];
    } else if (relation == NSLayoutRelationGreaterThanOrEqual) {
      made = [anchor constraintGreaterThanOrEqualToAnchor:other constant:(CGFloat)constant];
    } else {
      made = [anchor constraintLessThanOrEqualToAnchor:other constant:(CGFloat)constant];
    }
  } else {
    if (relation == NSLayoutRelationEqual) {
      made = [anchor constraintEqualToAnchor:other];
    } else if (relation == NSLayoutRelationGreaterThanOrEqual) {
      made = [anchor constraintGreaterThanOrEqualToAnchor:other];
    } else {
      made = [anchor constraintLessThanOrEqualToAnchor:other];
    }
  }
  nacre::JsValue cJs = call.WrapObject({NacreKeep(made), "NSLayoutConstraint"});
  call.OwnOn(cJs, "firstAnchor", call.Self());
  call.OwnOn(cJs, "secondAnchor", call.Arg(0));
  call.ReturnValue(cJs);
}

static void LayoutAnchorConstraintEqual(nacre::NativeCall& call, void*) {
  BuildAnchorConstraint(call, NSLayoutRelationEqual, "constraintEqualToAnchor");
}

static void LayoutAnchorConstraintGreater(nacre::NativeCall& call, void*) {
  BuildAnchorConstraint(call, NSLayoutRelationGreaterThanOrEqual,
                        "constraintGreaterThanOrEqualToAnchor");
}

static void LayoutAnchorConstraintLess(nacre::NativeCall& call, void*) {
  BuildAnchorConstraint(call, NSLayoutRelationLessThanOrEqual,
                        "constraintLessThanOrEqualToAnchor");
}

static void BuildSystemSpacingConstraint(nacre::NativeCall& call, BOOL isXAxis,
                                         NSLayoutRelation relation, const char* methodName) {
  NSLayoutAnchor* anchor = nil;
  NSLayoutAnchor* other = nil;
  if (!RequireCompatibleAnchor(call, methodName, &anchor, &other)) return;
  Class expected = isXAxis ? NSLayoutXAxisAnchor.class : NSLayoutYAxisAnchor.class;
  if (![anchor isKindOfClass:expected]) {
    call.ThrowTypeError(std::string(methodName) + ": Illegal invocation");
    return;
  }

  double multiplier = 1.0;
  if (call.HasField(1, "multiplier")) {
    if (!call.ReadDoubleField(call.Arg(1), "multiplier", "multiplier", &multiplier)) return;
  }

  NSLayoutConstraint* made = nil;
  if (isXAxis) {
    NSLayoutXAxisAnchor* x = (NSLayoutXAxisAnchor*)anchor;
    NSLayoutXAxisAnchor* ox = (NSLayoutXAxisAnchor*)other;
    if (relation == NSLayoutRelationEqual) {
      made = [x constraintEqualToSystemSpacingAfterAnchor:ox multiplier:(CGFloat)multiplier];
    } else if (relation == NSLayoutRelationGreaterThanOrEqual) {
      made = [x constraintGreaterThanOrEqualToSystemSpacingAfterAnchor:ox
                                                            multiplier:(CGFloat)multiplier];
    } else {
      made = [x constraintLessThanOrEqualToSystemSpacingAfterAnchor:ox
                                                         multiplier:(CGFloat)multiplier];
    }
  } else {
    NSLayoutYAxisAnchor* y = (NSLayoutYAxisAnchor*)anchor;
    NSLayoutYAxisAnchor* oy = (NSLayoutYAxisAnchor*)other;
    if (relation == NSLayoutRelationEqual) {
      made = [y constraintEqualToSystemSpacingBelowAnchor:oy multiplier:(CGFloat)multiplier];
    } else if (relation == NSLayoutRelationGreaterThanOrEqual) {
      made = [y constraintGreaterThanOrEqualToSystemSpacingBelowAnchor:oy
                                                            multiplier:(CGFloat)multiplier];
    } else {
      made = [y constraintLessThanOrEqualToSystemSpacingBelowAnchor:oy
                                                         multiplier:(CGFloat)multiplier];
    }
  }
  nacre::JsValue cJs = call.WrapObject({NacreKeep(made), "NSLayoutConstraint"});
  call.OwnOn(cJs, "firstAnchor", call.Self());
  call.OwnOn(cJs, "secondAnchor", call.Arg(0));
  call.ReturnValue(cJs);
}

static void XAnchorSystemSpacingEqual(nacre::NativeCall& call, void*) {
  BuildSystemSpacingConstraint(call, YES, NSLayoutRelationEqual,
                               "constraintEqualToSystemSpacingAfterAnchor");
}

static void XAnchorSystemSpacingGreater(nacre::NativeCall& call, void*) {
  BuildSystemSpacingConstraint(call, YES, NSLayoutRelationGreaterThanOrEqual,
                               "constraintGreaterThanOrEqualToSystemSpacingAfterAnchor");
}

static void XAnchorSystemSpacingLess(nacre::NativeCall& call, void*) {
  BuildSystemSpacingConstraint(call, YES, NSLayoutRelationLessThanOrEqual,
                               "constraintLessThanOrEqualToSystemSpacingAfterAnchor");
}

static void YAnchorSystemSpacingEqual(nacre::NativeCall& call, void*) {
  BuildSystemSpacingConstraint(call, NO, NSLayoutRelationEqual,
                               "constraintEqualToSystemSpacingBelowAnchor");
}

static void YAnchorSystemSpacingGreater(nacre::NativeCall& call, void*) {
  BuildSystemSpacingConstraint(call, NO, NSLayoutRelationGreaterThanOrEqual,
                               "constraintGreaterThanOrEqualToSystemSpacingBelowAnchor");
}

static void YAnchorSystemSpacingLess(nacre::NativeCall& call, void*) {
  BuildSystemSpacingConstraint(call, NO, NSLayoutRelationLessThanOrEqual,
                               "constraintLessThanOrEqualToSystemSpacingBelowAnchor");
}

static void AnchorWithOffset(nacre::NativeCall& call, BOOL isXAxis) {
  NSLayoutAnchor* anchor = nil;
  NSLayoutAnchor* other = nil;
  if (!RequireCompatibleAnchor(call, "anchorWithOffsetToAnchor", &anchor, &other)) return;
  Class expected = isXAxis ? NSLayoutXAxisAnchor.class : NSLayoutYAxisAnchor.class;
  if (![anchor isKindOfClass:expected]) {
    call.ThrowTypeError("anchorWithOffsetToAnchor: Illegal invocation");
    return;
  }
  NSLayoutDimension* dim = isXAxis
    ? [(NSLayoutXAxisAnchor*)anchor anchorWithOffsetToAnchor:(NSLayoutXAxisAnchor*)other]
    : [(NSLayoutYAxisAnchor*)anchor anchorWithOffsetToAnchor:(NSLayoutYAxisAnchor*)other];
  nacre::JsValue dimJs = call.WrapObject({NacreKeep(dim), "NSLayoutDimension"});
  call.OwnOn(dimJs, "from", call.Self());
  call.OwnOn(dimJs, "to", call.Arg(0));
  call.ReturnValue(dimJs);
}

static void XAnchorWithOffsetToAnchor(nacre::NativeCall& call, void*) {
  AnchorWithOffset(call, YES);
}

static void YAnchorWithOffsetToAnchor(nacre::NativeCall& call, void*) {
  AnchorWithOffset(call, NO);
}

static void BuildDimensionConstantConstraint(nacre::NativeCall& call, NSLayoutRelation relation,
                                             const char* methodName) {
  auto* raw = RequireSelf(call, methodName);
  if (!raw) return;
  id selfObj = (__bridge id)raw;
  if (![selfObj isKindOfClass:NSLayoutDimension.class]) {
    call.ThrowTypeError(std::string(methodName) + ": Illegal invocation");
    return;
  }
  double constant = 0.0;
  if (!call.AsDouble(0, "constant", &constant)) return;
  NSLayoutDimension* dim = (NSLayoutDimension*)selfObj;
  NSLayoutConstraint* made = nil;
  if (relation == NSLayoutRelationEqual) {
    made = [dim constraintEqualToConstant:(CGFloat)constant];
  } else if (relation == NSLayoutRelationGreaterThanOrEqual) {
    made = [dim constraintGreaterThanOrEqualToConstant:(CGFloat)constant];
  } else {
    made = [dim constraintLessThanOrEqualToConstant:(CGFloat)constant];
  }
  nacre::JsValue cJs = call.WrapObject({NacreKeep(made), "NSLayoutConstraint"});
  call.OwnOn(cJs, "firstAnchor", call.Self());
  call.ReturnValue(cJs);
}

static void SetConstraintsActive(nacre::NativeCall& call, bool activate, const char* what) {
  std::vector<void*> ptrs;
  if (!call.AsNativeArray(0, "NSLayoutConstraint", what, &ptrs)) return;
  NSMutableArray<NSLayoutConstraint*>* list = [NSMutableArray arrayWithCapacity:ptrs.size()];
  for (void* ptr : ptrs) {
    id obj = (__bridge id)ptr;
    if (![obj isKindOfClass:NSLayoutConstraint.class]) {
      call.ThrowTypeError(std::string(what) + " needs a list of NSLayoutConstraint");
      return;
    }
    [list addObject:(NSLayoutConstraint*)obj];
  }
  @try {
    if (activate) {
      [NSLayoutConstraint activateConstraints:list];
    } else {
      [NSLayoutConstraint deactivateConstraints:list];
    }
  } @catch (NSException* e) {
    call.ThrowTypeError(
        [NSString stringWithFormat:@"failed to activate constraint: %@", e.reason].UTF8String);
  }
}

static void LayoutConstraintActivateConstraints(nacre::NativeCall& call, void*) {
  SetConstraintsActive(call, true, "activateConstraints");
}

static void LayoutConstraintDeactivateConstraints(nacre::NativeCall& call, void*) {
  SetConstraintsActive(call, false, "deactivateConstraints");
}

static void DimensionConstraintEqualToConstant(nacre::NativeCall& call, void*) {
  BuildDimensionConstantConstraint(call, NSLayoutRelationEqual, "constraintEqualToConstant");
}

static void DimensionConstraintGreaterToConstant(nacre::NativeCall& call, void*) {
  BuildDimensionConstantConstraint(call, NSLayoutRelationGreaterThanOrEqual,
                                   "constraintGreaterThanOrEqualToConstant");
}

static void DimensionConstraintLessToConstant(nacre::NativeCall& call, void*) {
  BuildDimensionConstantConstraint(call, NSLayoutRelationLessThanOrEqual,
                                   "constraintLessThanOrEqualToConstant");
}

}  // namespace nacre_bridge

@interface NacreAutoLayoutBridgeRegistration : NSObject
@end
@implementation NacreAutoLayoutBridgeRegistration
+ (void)load {
  nacre_bridge::NacreExtendNativeClass(
      "UITraitCollection",
      {
          {"preferredContentSizeCategory",
           nacre_bridge::TraitCollectionPreferredContentSizeCategory_Get, nullptr, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "UILayoutGuide",
      {
          {"owningView", nacre_bridge::LayoutGuideOwningView_Get, nullptr, nullptr},
      },
      {}, {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "NSLayoutConstraint",
      {
          {"isActive", nacre_bridge::LayoutConstraintIsActive_Get,
           nacre_bridge::LayoutConstraintIsActive_Set, nullptr},
          {"priority", nacre_bridge::LayoutConstraintPriority_Get,
           nacre_bridge::LayoutConstraintPriority_Set, nullptr},
      },
      {}, {},
      {
          {"activateConstraints", nacre_bridge::LayoutConstraintActivateConstraints, nullptr},
          {"deactivateConstraints", nacre_bridge::LayoutConstraintDeactivateConstraints, nullptr},
      });

  nacre_bridge::NacreExtendNativeClass(
      "NSLayoutAnchor",
      {},
      {
          {"constraintEqualToAnchor", nacre_bridge::LayoutAnchorConstraintEqual, nullptr},
          {"constraintGreaterThanOrEqualToAnchor", nacre_bridge::LayoutAnchorConstraintGreater,
           nullptr},
          {"constraintLessThanOrEqualToAnchor", nacre_bridge::LayoutAnchorConstraintLess, nullptr},
      },
      {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "NSLayoutXAxisAnchor",
      {},
      {
          {"constraintEqualToSystemSpacingAfterAnchor", nacre_bridge::XAnchorSystemSpacingEqual,
           nullptr},
          {"constraintGreaterThanOrEqualToSystemSpacingAfterAnchor",
           nacre_bridge::XAnchorSystemSpacingGreater, nullptr},
          {"constraintLessThanOrEqualToSystemSpacingAfterAnchor",
           nacre_bridge::XAnchorSystemSpacingLess, nullptr},
          {"anchorWithOffsetToAnchor", nacre_bridge::XAnchorWithOffsetToAnchor, nullptr},
      },
      {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "NSLayoutYAxisAnchor",
      {},
      {
          {"constraintEqualToSystemSpacingBelowAnchor", nacre_bridge::YAnchorSystemSpacingEqual,
           nullptr},
          {"constraintGreaterThanOrEqualToSystemSpacingBelowAnchor",
           nacre_bridge::YAnchorSystemSpacingGreater, nullptr},
          {"constraintLessThanOrEqualToSystemSpacingBelowAnchor",
           nacre_bridge::YAnchorSystemSpacingLess, nullptr},
          {"anchorWithOffsetToAnchor", nacre_bridge::YAnchorWithOffsetToAnchor, nullptr},
      },
      {}, {});

  nacre_bridge::NacreExtendNativeClass(
      "NSLayoutDimension",
      {},
      {
          {"constraintEqualToConstant", nacre_bridge::DimensionConstraintEqualToConstant, nullptr},
          {"constraintGreaterThanOrEqualToConstant",
           nacre_bridge::DimensionConstraintGreaterToConstant, nullptr},
          {"constraintLessThanOrEqualToConstant", nacre_bridge::DimensionConstraintLessToConstant,
           nullptr},
      },
      {}, {});
}
@end
