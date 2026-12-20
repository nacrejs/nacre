// Method dispatch and construction. selector is the full ObjC selector.

#import "NacreBridge.h"

#import <os/log.h>

namespace nacre_bridge {

void CallVoidMethod(id object, const std::string& name) {
  // Every channel asks registered domains first (NacreRegisterDomain), then the hard-coded ones
  // below
  if (NacreDomainCallVoid(object, name)) return;
  if (NavCallVoidMethod(object, name)) return;
}

// Methods with arguments. name is the full ObjC selector (the JS layer turns "first segment +
// options" back into the selector), so the table here matches Apple's documentation one to one.
// Object arguments are NSNull in args; the real pointers sit at the same index in argPtrs.
// Nothing fills in error yet: none of these methods take enum arguments so far. The channel is laid
// down first and will be used once NSLayoutConstraint and UIControlEvents arrive.
std::string CallMethod(id object, const std::string& name, const std::string& argsJSON,
                       const std::vector<void*>& argPtrs, std::string* error) {
  // Color -> spec is in NacrePropsResource.mm, same rules
  std::string colorResult;
  if (ColorCallMethod(object, name, &colorResult)) return colorResult;

  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  id result = nil;

  // Registered domains
  {
    std::string domainResult;
    if (NacreDomainCall(object, sel, NacreArgs{args, &argPtrs}, &domainResult, error)) {
      return domainResult;
    }
  }

  auto objectArg = [&](size_t i) -> id {
    return i < argPtrs.size() ? (__bridge id)argPtrs[i] : nil;
  };
  auto valueArg = [&](NSUInteger i) -> id { return i < args.count ? args[i] : nil; };
  // Object arguments. Following Web IDL: objects are not converted, and anything that is not the
  // required class throws: el.appendChild(5) is a TypeError.
  // If it cannot be obtained, the error is filled in. Merely returning nil would let a call site
  // written as `if (UIView* child = viewArg(0)) …` skip the whole statement with nothing happening
  // and no error (view.addSubview(someColor)). Call sites need no change: they still skip, and the
  // engine throws when it sees the error.
  NSString* head = [sel componentsSeparatedByString:@":"].firstObject ?: sel;
  auto typedArg = [&](size_t i, Class cls, bool required) -> id {
    id v = objectArg(i);
    if ([v isKindOfClass:cls]) return v;
    if (v == nil && !required) return nil;
    ObjectTypeError(head.UTF8String, NSStringFromClass(cls).UTF8String, !required, error);
    return nil;
  };
  auto viewArg = [&](size_t i) -> UIView* { return typedArg(i, UIView.class, true); };
  // The optional kind: convertPoint's toView given as null means converting to window coordinates
  auto optionalViewArg = [&](size_t i) -> UIView* {
    return typedArg(i, UIView.class, false);
  };
  // State arguments: string array -> UIControlState. If it cannot be obtained, fill in the error
  // and return false
  auto stateArg = [&](NSUInteger i, UIControlState* out) {
    id given = i < args.count ? args[i] : nil;
    id bad = nil;
    if (ControlStateArgFromNames(given, out, &bad)) return true;
    *error = bad != nil
                 ? EnumError(@"forState", bad, NamesForControlStateArg())
                 : [NSString stringWithFormat:
                       @"forState needs an array of state names; expected any of: %@",
                       NamesForControlStateArg()].UTF8String;
    return false;
  };
  auto guideArg = [&](size_t i) -> UILayoutGuide* {
    return typedArg(i, UILayoutGuide.class, true);
  };

  // ---- first responder ----
  // This decides whether a text field brings up the keyboard. The return value says whether it
  // succeeded: the system may refuse (the view is not on screen yet, canBecomeFirstResponder is
  // false), so the JS side should not ignore it.
  // endEditing: is the most common way to dismiss the keyboard: it makes the first responder
  // anywhere in the subtree resign, without first finding which control it is.
  if ([object isKindOfClass:UIResponder.class]) {
    UIResponder* responder = (UIResponder*)object;
    if ([sel isEqualToString:@"becomeFirstResponder"]) {
      return EncodeJSON(@([responder becomeFirstResponder]));
    }
    if ([sel isEqualToString:@"resignFirstResponder"]) {
      return EncodeJSON(@([responder resignFirstResponder]));
    }
    if ([sel isEqualToString:@"endEditing:"] && [object isKindOfClass:UIView.class]) {
      return EncodeJSON(@([(UIView*)object endEditing:NACRE_BOOL(valueArg(0), sel)]));
    }
  }

  if ([object isKindOfClass:UIButton.class]) {
    UIButton* button = (UIButton*)object;
    // Per-state colors and images can be given as null (clearing the setting for that state)
    auto colorArg = [&](size_t i) -> UIColor* { return typedArg(i, UIColor.class, false); };
    auto imageArg = [&](size_t i) -> UIImage* { return typedArg(i, UIImage.class, false); };
    UIControlState state;
    if ([sel isEqualToString:@"setTitle:forState:"]) {
      if (!stateArg(1, &state)) return "null";
      id title = args.count > 0 ? args[0] : nil;
      [button setTitle:[title isKindOfClass:NSString.class] ? title : nil forState:state];
      return "null";
    }
    if ([sel isEqualToString:@"setTitleColor:forState:"]) {
      if (!stateArg(1, &state)) return "null";
      [button setTitleColor:colorArg(0) forState:state];
      return "null";
    }
    if ([sel isEqualToString:@"setImage:forState:"]) {
      if (!stateArg(1, &state)) return "null";
      [button setImage:imageArg(0) forState:state];
      return "null";
    }
    if ([sel isEqualToString:@"setBackgroundImage:forState:"]) {
      if (!stateArg(1, &state)) return "null";
      [button setBackgroundImage:imageArg(0) forState:state];
      return "null";
    }
    if ([sel isEqualToString:@"titleForState:"]) {
      if (!stateArg(0, &state)) return "null";
      return EncodeJSON([button titleForState:state]);
    }
  }

  {
    std::string layerResult;
    if (LayerCallMethod(object, sel, NacreArgs{args, &argPtrs}, &layerResult, error)) {
      return layerResult;
    }
  }

  {
    std::string wsResult;
    if (WebSocketCallMethod(object, sel, NacreArgs{args, &argPtrs}, &wsResult, error)) {
      return wsResult;
    }
  }

  {
    std::string navResult;
    if (ContainerCallMethod(object, sel, NacreArgs{args, &argPtrs}, &navResult, error)) {
      return navResult;
    }
  }

  if ([object isKindOfClass:UIView.class]) {
    UIView* view = (UIView*)object;
    if ([view isKindOfClass:UIVisualEffectView.class] &&
        ([sel isEqualToString:@"addSubview:"] ||
         [sel isEqualToString:@"insertSubview:atIndex:"] ||
         [sel isEqualToString:@"insertSubview:belowSubview:"] ||
         [sel isEqualToString:@"insertSubview:aboveSubview:"])) {
      *error = std::string(head.UTF8String) +
               ": cannot add subviews to UIVisualEffectView; add them to its contentView";
      return "null";
    }
    if ([sel isEqualToString:@"addSubview:"]) {
      if (UIView* child = viewArg(0)) [view addSubview:child];
    } else if ([sel isEqualToString:@"insertSubview:atIndex:"]) {
      if (UIView* child = viewArg(0)) {
        [view insertSubview:child atIndex:NACRE_INT(valueArg(1), sel)];
      }
    } else if ([sel isEqualToString:@"insertSubview:belowSubview:"]) {
      if (UIView* child = viewArg(0)) {
        if (UIView* sibling = viewArg(1)) [view insertSubview:child belowSubview:sibling];
      }
    } else if ([sel isEqualToString:@"insertSubview:aboveSubview:"]) {
      if (UIView* child = viewArg(0)) {
        if (UIView* sibling = viewArg(1)) [view insertSubview:child aboveSubview:sibling];
      }
    } else if ([sel isEqualToString:@"removeFromSuperview"]) {
      [view removeFromSuperview];
    } else if ([sel isEqualToString:@"bringSubviewToFront:"]) {
      if (UIView* child = viewArg(0)) [view bringSubviewToFront:child];
    } else if ([sel isEqualToString:@"sendSubviewToBack:"]) {
      if (UIView* child = viewArg(0)) [view sendSubviewToBack:child];
    } else if ([sel isEqualToString:@"isDescendantOfView:"]) {
      UIView* other = viewArg(0);
      result = @(other != nil && [view isDescendantOfView:other]);
    } else if ([sel isEqualToString:@"sizeThatFits:"]) {
      result = SizeToJSON([view sizeThatFits:JSONToSize(valueArg(0))]);
    } else if ([sel isEqualToString:@"sizeToFit"]) {
      [view sizeToFit];
    } else if ([sel isEqualToString:@"convertPoint:toView:"]) {
      result = PointToJSON([view convertPoint:JSONToPoint(valueArg(0)) toView:optionalViewArg(1)]);
    } else if ([sel isEqualToString:@"convertPoint:fromView:"]) {
      result = PointToJSON([view convertPoint:JSONToPoint(valueArg(0)) fromView:optionalViewArg(1)]);
    } else if ([sel isEqualToString:@"convertRect:toView:"]) {
      result = RectToJSON([view convertRect:JSONToRect(valueArg(0)) toView:optionalViewArg(1)]);
    } else if ([sel isEqualToString:@"convertRect:fromView:"]) {
      result = RectToJSON([view convertRect:JSONToRect(valueArg(0)) fromView:optionalViewArg(1)]);
    } else if ([sel isEqualToString:@"setNeedsLayout"]) {
      [view setNeedsLayout];
    } else if ([sel isEqualToString:@"layoutIfNeeded"]) {
      [view layoutIfNeeded];
    } else if ([sel isEqualToString:@"setNeedsDisplay"]) {
      [view setNeedsDisplay];
    } else if ([sel isEqualToString:@"sendActionsForControlEvents:"] &&
               [view isKindOfClass:UIControl.class]) {
      // The argument is a string array; several can be fired at once
      id given = valueArg(0);
      UIControlEvents mask = (UIControlEvents)0;
      if (![given isKindOfClass:NSArray.class]) {
        *error = [NSString stringWithFormat:
                      @"sendActionsForControlEvents needs an array of names; "
                      @"expected any of: %@", NamesForControlEvent()].UTF8String;
      } else {
        BOOL ok = YES;
        for (id name in (NSArray*)given) {
          UIControlEvents bit;
          if (!ControlEventFromName(name, &bit)) {
            *error = EnumError(@"sendActionsForControlEvents", name, NamesForControlEvent());
            ok = NO;
            break;
          }
          mask |= bit;
        }
        if (ok) [(UIControl*)view sendActionsForControlEvents:mask];
      }
    } else if ([sel isEqualToString:@"invalidateIntrinsicContentSize"]) {
      [view invalidateIntrinsicContentSize];
    } else if ([sel isEqualToString:@"addLayoutGuide:"]) {
      if (UILayoutGuide* guide = guideArg(0)) [view addLayoutGuide:guide];
    } else if ([sel isEqualToString:@"removeLayoutGuide:"]) {
      if (UILayoutGuide* guide = guideArg(0)) [view removeLayoutGuide:guide];
    } else if ([sel isEqualToString:@"exerciseAmbiguityInLayout"]) {
      [view exerciseAmbiguityInLayout];
    } else if ([sel isEqualToString:@"contentHuggingPriorityForAxis:"]) {
      UILayoutConstraintAxis axis;
      if (!LayoutConstraintAxisFromName(valueArg(0), &axis)) {
        *error = EnumError(@"axis", valueArg(0), NamesForLayoutConstraintAxis());
      } else {
        result = @([view contentHuggingPriorityForAxis:axis]);
      }
    } else if ([sel isEqualToString:@"contentCompressionResistancePriorityForAxis:"]) {
      UILayoutConstraintAxis axis;
      if (!LayoutConstraintAxisFromName(valueArg(0), &axis)) {
        *error = EnumError(@"axis", valueArg(0), NamesForLayoutConstraintAxis());
      } else {
        result = @([view contentCompressionResistancePriorityForAxis:axis]);
      }
    } else if ([sel isEqualToString:@"setContentHuggingPriority:forAxis:"]) {
      UILayoutPriority priority;
      UILayoutConstraintAxis axis;
      if (!LayoutPriorityFromValue(valueArg(0), &priority)) {
        *error = EnumError(@"priority", valueArg(0), NamesForLayoutPriority());
      } else if (!LayoutConstraintAxisFromName(valueArg(1), &axis)) {
        *error = EnumError(@"forAxis", valueArg(1), NamesForLayoutConstraintAxis());
      } else {
        [view setContentHuggingPriority:priority forAxis:axis];
      }
    } else if ([sel isEqualToString:@"setContentCompressionResistancePriority:forAxis:"]) {
      UILayoutPriority priority;
      UILayoutConstraintAxis axis;
      if (!LayoutPriorityFromValue(valueArg(0), &priority)) {
        *error = EnumError(@"priority", valueArg(0), NamesForLayoutPriority());
      } else if (!LayoutConstraintAxisFromName(valueArg(1), &axis)) {
        *error = EnumError(@"forAxis", valueArg(1), NamesForLayoutConstraintAxis());
      } else {
        [view setContentCompressionResistancePriority:priority forAxis:axis];
      }
    } else if ([sel isEqualToString:@"systemLayoutSizeFittingSize:"]) {
      result = SizeToJSON([view systemLayoutSizeFittingSize:JSONToSize(valueArg(0))]);
    } else if ([sel isEqualToString:@"systemLayoutSizeFittingSize:"
                                     "withHorizontalFittingPriority:"
                                     "verticalFittingPriority:"]) {
      UILayoutPriority h;
      UILayoutPriority v;
      if (!LayoutPriorityFromValue(valueArg(1), &h)) {
        *error = EnumError(@"withHorizontalFittingPriority", valueArg(1),
                           NamesForLayoutPriority());
      } else if (!LayoutPriorityFromValue(valueArg(2), &v)) {
        *error = EnumError(@"verticalFittingPriority", valueArg(2),
                           NamesForLayoutPriority());
      } else {
        result = SizeToJSON([view systemLayoutSizeFittingSize:JSONToSize(valueArg(0))
                               withHorizontalFittingPriority:h
                                     verticalFittingPriority:v]);
      }
    }
  }
  return EncodeJSON(result);
}

// Methods with arguments that return native objects
nacre::NativeObjectRef CallObjectMethod(id object, const std::string& name,
                                        const std::string& argsJSON,
                                        const std::vector<void*>& argPtrs,
                                        std::string* error) {
  {
    id domainDecoded = DecodeJSON(argsJSON);
    NSArray* domainArgs =
        [domainDecoded isKindOfClass:NSArray.class] ? domainDecoded : @[];
    nacre::NativeObjectRef domainResult;
    if (NacreDomainCallObject(object, @(name.c_str()), NacreArgs{domainArgs, &argPtrs},
                              &domainResult, error)) {
      return domainResult;
    }
  }
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  if ([object isKindOfClass:UIView.class]) {
    UIView* view = (UIView*)object;
    if ([sel isEqualToString:@"viewWithTag:"] && args.count > 0) {
      return {NacreKeep([view viewWithTag:NACRE_INT(args[0], sel)]), "UIView"};
    }
    if ([sel isEqualToString:@"hitTest:withEvent:"] && args.count > 0) {
      return {NacreKeep([view hitTest:JSONToPoint(args[0]) withEvent:nil]), "UIView"};
    }
  }
  // Per-state colors and images read from a UIButton
  if ([object isKindOfClass:UIButton.class]) {
    UIButton* button = (UIButton*)object;
    id given = args.count > 0 ? args[0] : nil;
    UIControlState state;
    id bad = nil;
    BOOL wants = [sel isEqualToString:@"titleColorForState:"] ||
                 [sel isEqualToString:@"imageForState:"] ||
                 [sel isEqualToString:@"backgroundImageForState:"];
    if (wants) {
      if (!ControlStateArgFromNames(given, &state, &bad)) {
        *error = bad != nil
                     ? EnumError(@"state", bad, NamesForControlStateArg())
                     : [NSString stringWithFormat:
                           @"state needs an array of state names; expected any of: %@",
                           NamesForControlStateArg()].UTF8String;
        return {};
      }
      if ([sel isEqualToString:@"titleColorForState:"]) {
        return {NacreKeep([button titleColorForState:state]), "UIColor"};
      }
      if ([sel isEqualToString:@"imageForState:"]) {
        return {NacreKeep([button imageForState:state]), "UIImage"};
      }
      return {NacreKeep([button backgroundImageForState:state]), "UIImage"};
    }
  }

  // Anchors. A constraint can only connect anchors of the same kind; connecting across kinds makes
  // native throw NSInvalidArgumentException, so check here first and turn "you asked wrong" into a
  // TypeError instead of a crash.
  if ([object isKindOfClass:NSLayoutAnchor.class]) {
    NSLayoutAnchor* anchor = (NSLayoutAnchor*)object;
    // The scalar arguments of this group of methods are all numbers (multiplier, constant). Object
    // arguments are null in the array and skipped; the rest are checked as a whole first, so they
    // can be taken directly below
    for (id given in args) {
      if (given != NSNull.null && !RequireNumber(given, sel, error)) return {};
    }
    auto num = [&](NSUInteger i) -> CGFloat {
      return i < args.count ? SafeNumber(args[i]) : 0;
    };
    id otherRaw = argPtrs.empty() ? nil : (__bridge id)argPtrs[0];
    NSLayoutConstraint* made = nil;

    // The "equal to a constant" family of dimension anchors needs no second anchor
    if ([anchor isKindOfClass:NSLayoutDimension.class]) {
      NSLayoutDimension* dim = (NSLayoutDimension*)anchor;
      if ([sel isEqualToString:@"constraintEqualToConstant:"]) {
        made = [dim constraintEqualToConstant:num(0)];
      } else if ([sel isEqualToString:@"constraintGreaterThanOrEqualToConstant:"]) {
        made = [dim constraintGreaterThanOrEqualToConstant:num(0)];
      } else if ([sel isEqualToString:@"constraintLessThanOrEqualToConstant:"]) {
        made = [dim constraintLessThanOrEqualToConstant:num(0)];
      }
      if (made != nil) return {NacreKeep(made), "NSLayoutConstraint"};
    }

    if (![otherRaw isKindOfClass:NSLayoutAnchor.class]) {
      *error = [NSString stringWithFormat:@"%@ needs an anchor as its argument", sel].UTF8String;
      return {};
    }
    NSLayoutAnchor* other = (NSLayoutAnchor*)otherRaw;
    if (strcmp(AnchorClassName(anchor), AnchorClassName(other)) != 0) {
      *error = [NSString stringWithFormat:@"%s cannot be constrained to %s: their units are not compatible",
                                          AnchorClassName(anchor),
                                          AnchorClassName(other)]
                   .UTF8String;
      return {};
    }

    if ([sel isEqualToString:@"constraintEqualToAnchor:"]) {
      made = [anchor constraintEqualToAnchor:other];
    } else if ([sel isEqualToString:@"constraintEqualToAnchor:constant:"]) {
      made = [anchor constraintEqualToAnchor:other constant:num(1)];
    } else if ([sel isEqualToString:@"constraintGreaterThanOrEqualToAnchor:"]) {
      made = [anchor constraintGreaterThanOrEqualToAnchor:other];
    } else if ([sel isEqualToString:@"constraintGreaterThanOrEqualToAnchor:constant:"]) {
      made = [anchor constraintGreaterThanOrEqualToAnchor:other constant:num(1)];
    } else if ([sel isEqualToString:@"constraintLessThanOrEqualToAnchor:"]) {
      made = [anchor constraintLessThanOrEqualToAnchor:other];
    } else if ([sel isEqualToString:@"constraintLessThanOrEqualToAnchor:constant:"]) {
      made = [anchor constraintLessThanOrEqualToAnchor:other constant:num(1)];
    }
    if (made != nil) return {NacreKeep(made), "NSLayoutConstraint"};

    if ([anchor isKindOfClass:NSLayoutDimension.class]) {
      NSLayoutDimension* dim = (NSLayoutDimension*)anchor;
      NSLayoutDimension* od = (NSLayoutDimension*)other;
      if ([sel isEqualToString:@"constraintEqualToAnchor:multiplier:"]) {
        made = [dim constraintEqualToAnchor:od multiplier:num(1)];
      } else if ([sel isEqualToString:@"constraintEqualToAnchor:multiplier:constant:"]) {
        made = [dim constraintEqualToAnchor:od multiplier:num(1) constant:num(2)];
      } else if ([sel isEqualToString:@"constraintGreaterThanOrEqualToAnchor:multiplier:"]) {
        made = [dim constraintGreaterThanOrEqualToAnchor:od multiplier:num(1)];
      } else if ([sel isEqualToString:
                          @"constraintGreaterThanOrEqualToAnchor:multiplier:constant:"]) {
        made = [dim constraintGreaterThanOrEqualToAnchor:od
                                              multiplier:num(1)
                                                constant:num(2)];
      } else if ([sel isEqualToString:@"constraintLessThanOrEqualToAnchor:multiplier:"]) {
        made = [dim constraintLessThanOrEqualToAnchor:od multiplier:num(1)];
      } else if ([sel isEqualToString:
                          @"constraintLessThanOrEqualToAnchor:multiplier:constant:"]) {
        made = [dim constraintLessThanOrEqualToAnchor:od
                                           multiplier:num(1)
                                             constant:num(2)];
      }
      if (made != nil) return {NacreKeep(made), "NSLayoutConstraint"};
    }

    // System standard spacing. How far apart two anchors are is decided by the system from context
    // (starting at 8pt, but it differs near screen edges and between different controls). This is
    // an iOS-only capability with no counterpart on the Web, so it is exposed as is.
    if ([anchor isKindOfClass:NSLayoutXAxisAnchor.class]) {
      NSLayoutXAxisAnchor* x = (NSLayoutXAxisAnchor*)anchor;
      NSLayoutXAxisAnchor* ox = (NSLayoutXAxisAnchor*)other;
      if ([sel isEqualToString:@"constraintEqualToSystemSpacingAfterAnchor:multiplier:"]) {
        made = [x constraintEqualToSystemSpacingAfterAnchor:ox multiplier:num(1)];
      } else if ([sel isEqualToString:
                          @"constraintGreaterThanOrEqualToSystemSpacingAfterAnchor:"
                          @"multiplier:"]) {
        made = [x constraintGreaterThanOrEqualToSystemSpacingAfterAnchor:ox
                                                              multiplier:num(1)];
      } else if ([sel isEqualToString:
                          @"constraintLessThanOrEqualToSystemSpacingAfterAnchor:"
                          @"multiplier:"]) {
        made = [x constraintLessThanOrEqualToSystemSpacingAfterAnchor:ox
                                                           multiplier:num(1)];
      } else if ([sel isEqualToString:@"anchorWithOffsetToAnchor:"]) {
        return {NacreKeep([x anchorWithOffsetToAnchor:ox]), "NSLayoutDimension"};
      }
    } else if ([anchor isKindOfClass:NSLayoutYAxisAnchor.class]) {
      NSLayoutYAxisAnchor* y = (NSLayoutYAxisAnchor*)anchor;
      NSLayoutYAxisAnchor* oy = (NSLayoutYAxisAnchor*)other;
      if ([sel isEqualToString:@"constraintEqualToSystemSpacingBelowAnchor:multiplier:"]) {
        made = [y constraintEqualToSystemSpacingBelowAnchor:oy multiplier:num(1)];
      } else if ([sel isEqualToString:
                          @"constraintGreaterThanOrEqualToSystemSpacingBelowAnchor:"
                          @"multiplier:"]) {
        made = [y constraintGreaterThanOrEqualToSystemSpacingBelowAnchor:oy
                                                              multiplier:num(1)];
      } else if ([sel isEqualToString:
                          @"constraintLessThanOrEqualToSystemSpacingBelowAnchor:"
                          @"multiplier:"]) {
        made = [y constraintLessThanOrEqualToSystemSpacingBelowAnchor:oy
                                                           multiplier:num(1)];
      } else if ([sel isEqualToString:@"anchorWithOffsetToAnchor:"]) {
        return {NacreKeep([y anchorWithOffsetToAnchor:oy]), "NSLayoutDimension"};
      }
    }
    if (made != nil) return {NacreKeep(made), "NSLayoutConstraint"};
  }

  return {};
}

// Methods that return arrays of native objects. Only the layout-debugging one for now: in our
// environment UIKit says nothing about constraint conflicts (measured: stdout / stderr / os_log all
// empty), and JS developers have no Xcode console to look at, so this is the only way to check.
std::vector<nacre::NativeObjectRef> CallObjectArrayMethod(
    id object, const std::string& name, const std::string& argsJSON,
    const std::vector<void*>& argPtrs, std::string* error) {
  {
    id domainDecoded = DecodeJSON(argsJSON);
    NSArray* domainArgs =
        [domainDecoded isKindOfClass:NSArray.class] ? domainDecoded : @[];
    std::vector<nacre::NativeObjectRef> domainResult;
    if (NacreDomainCallObjectArray(object, @(name.c_str()),
                                   NacreArgs{domainArgs, &argPtrs}, &domainResult, error)) {
      return domainResult;
    }
  }
  std::vector<nacre::NativeObjectRef> refs;
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  if ([object isKindOfClass:UIView.class] &&
      [sel isEqualToString:@"constraintsAffectingLayoutForAxis:"]) {
    UILayoutConstraintAxis axis;
    id given = args.count > 0 ? args[0] : nil;
    if (!LayoutConstraintAxisFromName(given, &axis)) {
      *error = EnumError(@"axis", given, NamesForLayoutConstraintAxis());
      return refs;
    }
    for (NSLayoutConstraint* c in
         [(UIView*)object constraintsAffectingLayoutForAxis:axis]) {
      refs.push_back({NacreKeep(c), "NSLayoutConstraint"});
    }
  }
  return refs;
}


// Class methods whose return value is not a native object. Only CATransaction uses this for now,
// but the channel is general: "return an object" and "return a value" are two different encodings
// on the bridge
std::string CallClassMethod(const std::string& className, const std::string& name,
                            const std::string& argsJSON,
                            const std::vector<void*>& argPtrs, std::string* error) {
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  std::string out;
  if (NacreDomainClassCall(className, sel, NacreArgs{args, &argPtrs}, &out, error)) {
    return out;
  }
  if (IntlCallClassMethod(className, sel, NacreArgs{args, &argPtrs}, &out, error)) {
    return out;
  }
  *error = [NSString stringWithFormat:@"%s has no class method %@",
                                      className.c_str(), sel].UTF8String;
  return "null";
}

}  // namespace nacre_bridge
