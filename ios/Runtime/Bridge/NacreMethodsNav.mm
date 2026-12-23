// The navigation domain's method branches on **every channel**.
//
// One domain per file, holding its branches on every channel: the real unit of change is "add a
// method to navigation", which often touches several channels at once, and splitting by domain
// keeps that within one file.
//
// Every entry point returns whether it claims the call rather than "falling through within one
// function", so splitting later is a pure move with no new return convention.
#import "NacreBridge.h"

namespace nacre_bridge {

bool NavCallVoidMethod(id object, const std::string& name) {
  if (![object isKindOfClass:UIWindow.class]) return false;
  UIWindow* window = (UIWindow*)object;
  if (name == "makeKeyAndVisible") {
    [window makeKeyAndVisible];
    return true;
  }
  if (name == "makeKeyWindow") {
    [window makeKeyWindow];
    return true;
  }
  return false;
}

// ---- Parent and child controllers ----
//
// Take a page argument that may be null. If it is neither a page nor null, fill in an error rather
// than swallowing it as nil
static bool optionalControllerArg(const NacreArgs& args, size_t i, const char* what,
                                  UIViewController* __strong* out, std::string* error) {
  id given = args.object(i);
  id raw = args.value(i);
  if ([given isKindOfClass:UIViewController.class]) {
    *out = (UIViewController*)given;
    return true;
  }
  if (given == nil && (raw == nil || raw == NSNull.null)) {
    *out = nil;
    return true;
  }
  ObjectTypeError(what, "UIViewController", true, error);
  return false;
}

bool ContainerCallMethod(id object, NSString* sel, const NacreArgs& args,
                         std::string* out, std::string* error) {
  if (![object isKindOfClass:UIViewController.class]) return false;
  UIViewController* vc = (UIViewController*)object;

  if ([sel isEqualToString:@"addChildViewController:"]) {
    id child = args.object(0);
    if (![child isKindOfClass:UIViewController.class]) {
      ObjectTypeError("addChildViewController", "UIViewController", false, error);
      *out = "null";
      return true;
    }
    // The parent/child relation must not form a cycle: neither the controller itself nor any of its
    // ancestors may be added as its child. UIKit does not check this and adds it anyway, after
    // which any call that walks up the parent chain (reading navigationController, for example)
    // recurses forever; measured, it crashes with a stack overflow rather than a catchable ObjC
    // exception. So it is stopped here
    for (UIViewController* up = vc; up != nil; up = up.parentViewController) {
      if (up == child) {
        *error = "addChildViewController: a view controller cannot be added as a child "
                 "of itself or of one of its own descendants";
        *out = "null";
        return true;
      }
    }
    [vc addChildViewController:(UIViewController*)child];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"removeFromParentViewController"]) {
    [vc removeFromParentViewController];
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"willMoveToParentViewController:"]) {
    UIViewController* parent = nil;
    if (optionalControllerArg(args, 0, "willMoveToParentViewController", &parent, error)) {
      [vc willMoveToParentViewController:parent];
    }
    *out = "null";
    return true;
  }
  if ([sel isEqualToString:@"didMoveToParentViewController:"]) {
    UIViewController* parent = nil;
    if (optionalControllerArg(args, 0, "didMoveToParentViewController", &parent, error)) {
      [vc didMoveToParentViewController:parent];
    }
    *out = "null";
    return true;
  }
  return false;
}

}  // namespace nacre_bridge
