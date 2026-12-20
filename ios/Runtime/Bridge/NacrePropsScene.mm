// Scenes and windows. UIScene, UIWindowScene, UISceneSession, UIWindow, UIViewController.
//
// Property dispatch is split by capability domain; this file holds only this domain. The calling
// order is in NacreProperties.mm.

#import "NacreBridge.h"

namespace nacre_bridge {

// Which class a page should be wrapped as on the JS side. Not needed when a wrapper already exists
// (it is found by pointer); only decides the type the first time a wrapper is built
static const char* ControllerClassName(UIViewController* vc) {
  if ([vc isKindOfClass:UINavigationController.class]) return "UINavigationController";
  if ([vc isKindOfClass:UITabBarController.class]) return "UITabBarController";
  return "UIViewController";
}

id ReadSceneProperty(id object, NSString* key) {
  id value = nil;
  if (value == nil && [object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    if ([key isEqualToString:@"title"]) {
      value = vc.title;
    } else if ([key isEqualToString:@"modalPresentationStyle"]) {
      value = NameForModalPresentationStyle(vc.modalPresentationStyle);
    } else if ([key isEqualToString:@"modalTransitionStyle"]) {
      value = NameForModalTransitionStyle(vc.modalTransitionStyle);
    } else if ([key isEqualToString:@"isModalInPresentation"]) {
      value = @(vc.isModalInPresentation);
    } else if ([key isEqualToString:@"additionalSafeAreaInsets"]) {
      value = InsetsToJSON(vc.additionalSafeAreaInsets);
    }
  }
  if ([object isKindOfClass:UIScene.class]) {
    UIScene* scene = (UIScene*)object;
    if ([key isEqualToString:@"activationState"]) {
      value = SceneActivationName(scene.activationState);
    } else if ([key isEqualToString:@"title"]) {
      value = scene.title;
    } else if ([key isEqualToString:@"subtitle"]) {
      value = scene.subtitle;
    } else if ([key isEqualToString:@"isFullScreen"] &&
               [scene isKindOfClass:UIWindowScene.class]) {
      value = @(((UIWindowScene*)scene).isFullScreen);
    }
  } else if ([object isKindOfClass:UIWindow.class]) {
    UIWindow* window = (UIWindow*)object;
    if ([key isEqualToString:@"windowLevel"]) {
      value = @(window.windowLevel);
    } else if ([key isEqualToString:@"isKeyWindow"]) {
      value = @(window.isKeyWindow);
    } else if ([key isEqualToString:@"canBecomeKeyWindow"]) {
      value = @(window.canBecomeKeyWindow);
    }
  } else if ([object isKindOfClass:UISceneSession.class]) {
    UISceneSession* session = (UISceneSession*)object;
    if ([key isEqualToString:@"role"]) {
      value = session.role;
    } else if ([key isEqualToString:@"persistentIdentifier"]) {
      value = session.persistentIdentifier;
    } else if ([key isEqualToString:@"userInfo"]) {
      value = session.userInfo;
    }
  }
  return value;
}

BOOL WriteSceneProperty(id object, NSString* key, id value,
                      std::string* error) {
  if ([object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    if ([key isEqualToString:@"additionalSafeAreaInsets"]) {
      vc.additionalSafeAreaInsets = JSONToInsets(value);
      return YES;
    }
    if ([key isEqualToString:@"modalPresentationStyle"]) {
      UIModalPresentationStyle style;
      if (!ModalPresentationStyleFromName(value, &style)) {
        *error = EnumError(@"modalPresentationStyle", value,
                           NamesForModalPresentationStyle());
        return YES;
      }
      vc.modalPresentationStyle = style;
      return YES;
    }
    if ([key isEqualToString:@"modalTransitionStyle"]) {
      UIModalTransitionStyle style;
      if (!ModalTransitionStyleFromName(value, &style)) {
        *error = EnumError(@"modalTransitionStyle", value,
                           NamesForModalTransitionStyle());
        return YES;
      }
      vc.modalTransitionStyle = style;
      return YES;
    }
    if ([key isEqualToString:@"isModalInPresentation"]) {
      vc.modalInPresentation = NACRE_BOOL(value, key);
      return YES;
    }
    if ([key isEqualToString:@"title"]) {
      // The back button's title defaults to the previous page's title, so this one property is
      // enough to make "back" work
      ((UIViewController*)object).title =
          [value isKindOfClass:NSString.class] ? value : nil;
      return YES;
    }
  }
  // Each branch returns as soon as it is done; "no such property" is filled in once at the end.
  if ([object isKindOfClass:UIScene.class]) {
    UIScene* scene = (UIScene*)object;
    if ([key isEqualToString:@"title"]) {
      scene.title = [value isKindOfClass:NSString.class] ? value : nil;
      return YES;
    }
    if ([key isEqualToString:@"subtitle"]) {
      scene.subtitle = [value isKindOfClass:NSString.class] ? value : @"";
      return YES;
    }
  }

  if ([object isKindOfClass:UIWindow.class]) {
    if ([key isEqualToString:@"windowLevel"]) {
      ((UIWindow*)object).windowLevel = NACRE_NUM(value, key);
      return YES;
    }
  }

  if ([object isKindOfClass:UISceneSession.class]) {
    if ([key isEqualToString:@"userInfo"]) {
      ((UISceneSession*)object).userInfo =
          [value isKindOfClass:NSDictionary.class] ? value : nil;
      return YES;
    }
  }
  return NO;
}

nacre::NativeObjectRef ReadSceneObjectProperty(id object,
                                            const std::string& name) {
  if ([object isKindOfClass:UITabBarController.class]) {
    UITabBarController* tabs = (UITabBarController*)object;
    if (name == "selectedViewController") {
      UIViewController* selected = tabs.selectedViewController;
      return {NacreKeep(selected), ControllerClassName(selected)};
    }
    if (name == "tabBar") return {NacreKeep(tabs.tabBar), "UITabBar"};
  }
  if ([object isKindOfClass:UITabBar.class]) {
    UITabBar* bar = (UITabBar*)object;
    if (name == "tintColor") return {NacreKeep(bar.tintColor), "UIColor"};
    if (name == "unselectedItemTintColor") {
      return {NacreKeep(bar.unselectedItemTintColor), "UIColor"};
    }
  }
  if ([object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    if (name == "tabBarItem") return {NacreKeep(vc.tabBarItem), "UITabBarItem"};
    if (name == "tabBarController") {
      return {NacreKeep(vc.tabBarController), "UITabBarController"};
    }
  }
  // Both are weak back edges on the ObjC side, which the JS side has to turn into strong ones
  if ([object isKindOfClass:UIViewController.class]) {
    UIViewController* vc = (UIViewController*)object;
    if (name == "navigationController") {
      return {NacreKeep(vc.navigationController), "UINavigationController"};
    }
    if (name == "parentViewController") {
      UIViewController* parent = vc.parentViewController;
      return {NacreKeep(parent), ControllerClassName(parent)};
    }
    if (name == "presentedViewController") {
      return {NacreKeep(vc.presentedViewController), "UIViewController"};
    }
    if (name == "presentingViewController") {
      return {NacreKeep(vc.presentingViewController), "UIViewController"};
    }
  }
  if ([object isKindOfClass:UIScene.class] && name == "session") {
    return {NacreKeep(((UIScene*)object).session), "UISceneSession"};
  }

  if ([object isKindOfClass:UIWindow.class]) {
    UIWindow* window = (UIWindow*)object;
    if (name == "windowScene") return {NacreKeep(window.windowScene), "UIWindowScene"};
    if (name == "rootViewController") {
      return {NacreKeep(window.rootViewController), "UIViewController"};
    }
  }

  if ([object isKindOfClass:UIViewController.class] && name == "view") {
    return {NacreKeep(((UIViewController*)object).view), "UIView"};
  }
  return {};
}

void WriteSceneObjectProperty(id object, const std::string& name, id value,
                              std::string* error) {
  (void)error;
  if ([object isKindOfClass:UIWindow.class]) {
    UIWindow* window = (UIWindow*)object;
    if (name == "rootViewController") {
      window.rootViewController = NACRE_OBJECT_OR_NIL(value, UIViewController, name);
    } else if (name == "windowScene") {
      window.windowScene = NACRE_OBJECT_OR_NIL(value, UIWindowScene, name);
    }
  }
}

void ReadSceneObjectArray(id object, const std::string& name,
                          std::vector<nacre::NativeObjectRef>& refs) {
  if ([object isKindOfClass:UIViewController.class] && name == "childViewControllers") {
    for (UIViewController* vc in ((UIViewController*)object).childViewControllers) {
      refs.push_back({NacreKeep(vc), ControllerClassName(vc)});
    }
  }
}

BOOL WriteSceneObjectArray(id object, const std::string& name,
                           const std::vector<void*>& values, std::string* error) {
  (void)object;
  (void)name;
  (void)values;
  (void)error;
  return NO;
}

}  // namespace nacre_bridge
