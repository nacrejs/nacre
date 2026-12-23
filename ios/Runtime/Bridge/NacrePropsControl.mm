// Controls. UIControl and UIButton; UIButton's branch must come before UIControl's, since it is a
// subclass.
//
// Property dispatch is split by capability domain; this file holds only this domain. The calling
// order is in NacreProperties.mm.

#import "NacreBridge.h"

namespace nacre_bridge {

id ReadControlProperty(id object, NSString* key) {
  id value = nil;
  // UIButton comes before UIControl: it is a subclass of UIControl
  if (value == nil && [object isKindOfClass:UIButton.class]) {
    UIButton* button = (UIButton*)object;
    if ([key isEqualToString:@"buttonType"]) {
      value = NameForButtonType(button.buttonType);
    } else if ([key isEqualToString:@"role"]) {
      value = NameForButtonRole(button.role);
    } else if ([key isEqualToString:@"currentTitle"]) {
      value = button.currentTitle;
    }
  }

  // UIControl comes after UIView: it is a subclass of UIView, and the names do not overlap
  if (value == nil && [object isKindOfClass:UIControl.class]) {
    UIControl* control = (UIControl*)object;
    if ([key isEqualToString:@"isEnabled"]) {
      value = @(control.isEnabled);
    } else if ([key isEqualToString:@"isSelected"]) {
      value = @(control.isSelected);
    } else if ([key isEqualToString:@"isHighlighted"]) {
      value = @(control.isHighlighted);
    } else if ([key isEqualToString:@"isTracking"]) {
      value = @(control.isTracking);
    } else if ([key isEqualToString:@"isTouchInside"]) {
      value = @(control.isTouchInside);
    } else if ([key isEqualToString:@"state"]) {
      // normal is 0 and cannot be split out of a mask, so it is given separately
      NSArray<NSString*>* names = NamesInControlState(control.state);
      value = names.count > 0 ? names : @[ @"normal" ];
    } else if ([key isEqualToString:@"contentHorizontalAlignment"]) {
      value = NameForControlHorizontalAlignment(control.contentHorizontalAlignment);
    } else if ([key isEqualToString:@"contentVerticalAlignment"]) {
      value = NameForControlVerticalAlignment(control.contentVerticalAlignment);
    }
  }
  return value;
}

BOOL WriteControlProperty(id object, NSString* key, id value,
                      std::string* error) {
  if ([object isKindOfClass:UIButton.class]) {
    if ([key isEqualToString:@"role"]) {
      UIButtonRole role;
      if (!ButtonRoleFromName(value, &role)) {
        *error = EnumError(@"role", value, NamesForButtonRole());
        return YES;
      }
      ((UIButton*)object).role = role;
      return YES;
    }
  }

  if ([object isKindOfClass:UIControl.class]) {
    UIControl* control = (UIControl*)object;
    if ([key isEqualToString:@"isEnabled"]) { control.enabled = NACRE_BOOL(value, key); return YES; }
    if ([key isEqualToString:@"isSelected"]) { control.selected = NACRE_BOOL(value, key); return YES; }
    if ([key isEqualToString:@"isHighlighted"]) {
      control.highlighted = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"contentHorizontalAlignment"]) {
      UIControlContentHorizontalAlignment a;
      if (!ControlHorizontalAlignmentFromName(value, &a)) {
        *error = EnumError(@"contentHorizontalAlignment", value,
                           NamesForControlHorizontalAlignment());
        return YES;
      }
      control.contentHorizontalAlignment = a;
      return YES;
    }
    if ([key isEqualToString:@"contentVerticalAlignment"]) {
      UIControlContentVerticalAlignment a;
      if (!ControlVerticalAlignmentFromName(value, &a)) {
        *error = EnumError(@"contentVerticalAlignment", value,
                           NamesForControlVerticalAlignment());
        return YES;
      }
      control.contentVerticalAlignment = a;
      return YES;
    }
  }
  return NO;
}

nacre::NativeObjectRef ReadControlObjectProperty(id object,
                                            const std::string& name) {
  if ([object isKindOfClass:UIButton.class]) {
    UIButton* button = (UIButton*)object;
    if (name == "titleLabel") return {NacreKeep(button.titleLabel), "UILabel"};
    if (name == "imageView") return {NacreKeep(button.imageView), "UIImageView"};
    if (name == "currentTitleColor") {
      return {NacreKeep(button.currentTitleColor), "UIColor"};
    }
    if (name == "currentImage") return {NacreKeep(button.currentImage), "UIImage"};
    if (name == "currentBackgroundImage") {
      return {NacreKeep(button.currentBackgroundImage), "UIImage"};
    }
  }
  return {};
}

void WriteControlObjectProperty(id object, const std::string& name, id value,
                                std::string* error) {
  (void)object;
  (void)name;
  (void)value;
  (void)error;
}

}  // namespace nacre_bridge
