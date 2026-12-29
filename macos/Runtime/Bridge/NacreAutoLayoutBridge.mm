// Handwritten C++ native extensions for macOS Auto Layout on top of NacreAutoLayoutGen.mm.
#import "NacreBridge.h"

#include <cmath>
#include <cstring>

namespace nacre_bridge {

const char* AnchorClassName(NSLayoutAnchor* anchor) {
  if ([anchor isKindOfClass:NSLayoutXAxisAnchor.class]) return "NSLayoutXAxisAnchor";
  if ([anchor isKindOfClass:NSLayoutYAxisAnchor.class]) return "NSLayoutYAxisAnchor";
  if ([anchor isKindOfClass:NSLayoutDimension.class]) return "NSLayoutDimension";
  return "NSLayoutAnchor";
}

static void LayoutGuideOwningView_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "owningView");
  if (!raw) return;
  NSLayoutGuide* guide = (__bridge NSLayoutGuide*)raw;
  call.ReturnOwnedNative("owningView", {NacreKeep(guide.owningView), "NSView"});
}

static void LayoutConstraintIsActive_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "isActive");
  if (!raw) return;
  NSLayoutConstraint* c = (__bridge NSLayoutConstraint*)raw;
  call.ReturnBool(c.isActive);
}

static void LayoutConstraintIsActive_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "isActive");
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

static void LayoutConstraintPriority_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "priority");
  if (!raw) return;
  NSLayoutConstraint* c = (__bridge NSLayoutConstraint*)raw;
  call.ReturnNumber(static_cast<double>(c.priority));
}

static void LayoutConstraintPriority_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "priority");
  if (!raw) return;
  NSLayoutConstraint* c = (__bridge NSLayoutConstraint*)raw;
  double num = 0.0;
  if (!call.AsDouble(0, "priority", &num)) return;
  c.priority = static_cast<NSLayoutPriority>(num);
}

static bool RequireCompatibleAnchor(nacre::NativeCall& call, const char* methodName,
                                    NSLayoutAnchor** outSelf, NSLayoutAnchor** outOther) {
  auto* raw = RequireBridgeSelf(call, methodName);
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
        made = [dim constraintEqualToAnchor:otherDim multiplier:(CGFloat)multiplier constant:(CGFloat)constant];
      } else if (relation == NSLayoutRelationGreaterThanOrEqual) {
        made = [dim constraintGreaterThanOrEqualToAnchor:otherDim multiplier:(CGFloat)multiplier constant:(CGFloat)constant];
      } else {
        made = [dim constraintLessThanOrEqualToAnchor:otherDim multiplier:(CGFloat)multiplier constant:(CGFloat)constant];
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
  BuildAnchorConstraint(call, NSLayoutRelationGreaterThanOrEqual, "constraintGreaterThanOrEqualToAnchor");
}

static void LayoutAnchorConstraintLess(nacre::NativeCall& call, void*) {
  BuildAnchorConstraint(call, NSLayoutRelationLessThanOrEqual, "constraintLessThanOrEqualToAnchor");
}

static void BuildDimensionConstantConstraint(nacre::NativeCall& call, NSLayoutRelation relation,
                                             const char* methodName) {
  auto* raw = RequireBridgeSelf(call, methodName);
  if (!raw) return;
  id selfObj = (__bridge id)raw;
  if (![selfObj isKindOfClass:NSLayoutDimension.class]) {
    call.ThrowTypeError(std::string(methodName) + ": Illegal invocation");
    return;
  }
  NSLayoutDimension* dim = (NSLayoutDimension*)selfObj;
  double val = 0.0;
  if (!call.AsDouble(0, methodName, &val)) return;
  NSLayoutConstraint* made = nil;
  if (relation == NSLayoutRelationEqual) made = [dim constraintEqualToConstant:(CGFloat)val];
  else if (relation == NSLayoutRelationGreaterThanOrEqual) made = [dim constraintGreaterThanOrEqualToConstant:(CGFloat)val];
  else made = [dim constraintLessThanOrEqualToConstant:(CGFloat)val];
  nacre::JsValue cJs = call.WrapObject({NacreKeep(made), "NSLayoutConstraint"});
  call.OwnOn(cJs, "firstAnchor", call.Self());
  call.ReturnValue(cJs);
}

static void DimensionConstraintEqualToConstant(nacre::NativeCall& call, void*) {
  BuildDimensionConstantConstraint(call, NSLayoutRelationEqual, "constraintEqualToConstant");
}

static void DimensionConstraintGreaterThanOrEqualToConstant(nacre::NativeCall& call, void*) {
  BuildDimensionConstantConstraint(call, NSLayoutRelationGreaterThanOrEqual, "constraintGreaterThanOrEqualToConstant");
}

static void DimensionConstraintLessThanOrEqualToConstant(nacre::NativeCall& call, void*) {
  BuildDimensionConstantConstraint(call, NSLayoutRelationLessThanOrEqual, "constraintLessThanOrEqualToConstant");
}

static void ConstraintStaticSetActive(nacre::NativeCall& call, bool active, const char* what) {
  std::vector<void*> ptrs;
  if (!call.AsNativeArray(0, "NSLayoutConstraint", what, &ptrs)) return;
  NSMutableArray<NSLayoutConstraint*>* list = [NSMutableArray arrayWithCapacity:ptrs.size()];
  for (void* p : ptrs) {
    [list addObject:(__bridge NSLayoutConstraint*)p];
  }
  @try {
    if (active) [NSLayoutConstraint activateConstraints:list];
    else [NSLayoutConstraint deactivateConstraints:list];
  } @catch (NSException* e) {
    call.ThrowTypeError(
        [NSString stringWithFormat:@"%s failed: %@", what, e.reason].UTF8String);
  }
  call.ReturnUndefined();
}

static void Constraint_Static_activateConstraints(nacre::NativeCall& call, void*) {
  ConstraintStaticSetActive(call, true, "activateConstraints");
}

static void Constraint_Static_deactivateConstraints(nacre::NativeCall& call, void*) {
  ConstraintStaticSetActive(call, false, "deactivateConstraints");
}

static void Constraint_animator(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "animator");
  if (!raw) return;
  NSLayoutConstraint* c = (__bridge NSLayoutConstraint*)raw;
  call.ReturnNative({NacreKeep([c animator]), "NSLayoutConstraint"});
}

}  // namespace nacre_bridge

@interface NacreAutoLayoutBridgeRegistration : NSObject
@end
@implementation NacreAutoLayoutBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSLayoutGuide",
      {{"owningView", LayoutGuideOwningView_Get, nullptr, nullptr}},
      {});
  NacreExtendNativeClass(
      "NSLayoutAnchor", {},
      {
          {"constraintEqualToAnchor", LayoutAnchorConstraintEqual, nullptr},
          {"constraintGreaterThanOrEqualToAnchor", LayoutAnchorConstraintGreater, nullptr},
          {"constraintLessThanOrEqualToAnchor", LayoutAnchorConstraintLess, nullptr},
      });
  NacreExtendNativeClass(
      "NSLayoutDimension", {},
      {
          {"constraintEqualToConstant", DimensionConstraintEqualToConstant, nullptr},
          {"constraintGreaterThanOrEqualToConstant", DimensionConstraintGreaterThanOrEqualToConstant, nullptr},
          {"constraintLessThanOrEqualToConstant", DimensionConstraintLessThanOrEqualToConstant, nullptr},
      });
  NacreExtendNativeClass(
      "NSLayoutConstraint",
      {
          {"isActive", LayoutConstraintIsActive_Get, LayoutConstraintIsActive_Set, nullptr},
          {"priority", LayoutConstraintPriority_Get, LayoutConstraintPriority_Set, nullptr},
      },
      {{"animator", Constraint_animator, nullptr}}, {},
      {
          {"activateConstraints", Constraint_Static_activateConstraints, nullptr},
          {"deactivateConstraints", Constraint_Static_deactivateConstraints, nullptr},
      });
}
@end
