// Creating objects: class methods and constructors.
//
// Kept apart from NacreMethods.mm because these are two capability domains: "make a thing" and "do
// something to an existing thing". The unit of change differs too: adding a new class touches this
// file, adding methods to an existing class does not.
#import "NacreBridge.h"

namespace nacre_bridge {

nacre::NativeObjectRef CallClassObjectMethod(const std::string& className,
                                             const std::string& name,
                                             const std::string& argsJSON,
                                             const std::vector<void*>& argPtrs,
                                             std::string* error) {
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  auto arg = [&](NSUInteger i) -> id { return i < args.count ? args[i] : nil; };
  // If the weight is not found, fill in the error and bail out. Keep this apart from "return nil":
  // fontWithName not finding a font is a valid answer (JS gets null), while a wrong weight is the
  // caller's mistake.
  // The index is passed explicitly instead of hard-coding 1: with another selector the weight is
  // not necessarily in the same position.
  auto weight = [&](NSUInteger i, UIFontWeight* out) {
    if (FontWeightFromName(arg(i), out)) return true;
    *error = EnumError(@"weight", arg(i), NamesForFontWeight());
    return false;
  };

  // Registered domains are asked first (NacreRegisterDomain)
  {
    nacre::NativeObjectRef made;
    if (NacreDomainClassCallObject(className, sel, NacreArgs{args, &argPtrs}, &made,
                                   error)) {
      return made;
    }
  }
  // Build a color from a spec. The spec has already been normalized by the JS-side parser
  if (className == "UIColor" && [sel isEqualToString:@"nacreFromSpec"]) {
    UIColor* color = ColorFromSpec(arg(0));
    if (color == nil) {
      *error = "cannot build a color from this specification";
      return {};
    }
    return {(void*)CFAutorelease(CFBridgingRetain(color)), "UIColor"};
  }

  // Batch activation/deactivation. Constraints arrive as "one object per argument" (argPtrs is a
  // flat array of handles anyway), so no separate channel is needed for array arguments.
  // Batching beats setting isActive = true one by one because the intermediate state never becomes
  // briefly unsatisfiable.
  if (className == "NSLayoutConstraint") {
    BOOL activate = [sel isEqualToString:@"activateConstraints:"];
    if (activate || [sel isEqualToString:@"deactivateConstraints:"]) {
      NSMutableArray<NSLayoutConstraint*>* list = [NSMutableArray array];
      // Every item in the array must be a constraint. Silently filtering out the ones that are not
      // would make activateConstraints([1, 2, 3]) do nothing and report nothing
      for (void* ptr : argPtrs) {
        id c = (__bridge id)ptr;
        if (![c isKindOfClass:NSLayoutConstraint.class]) {
          ObjectTypeError(activate ? "activateConstraints" : "deactivateConstraints",
                          "list of NSLayoutConstraint", false, error);
          return {};
        }
        [list addObject:c];
      }
      @try {
        if (activate) {
          [NSLayoutConstraint activateConstraints:list];
        } else {
          [NSLayoutConstraint deactivateConstraints:list];
        }
      } @catch (NSException* e) {
        *error = [NSString stringWithFormat:@"failed to activate constraint: %@", e.reason].UTF8String;
      }
      return {};
    }
  }

  if (className == "UIButton" && [sel isEqualToString:@"buttonWithType:"]) {
    UIButtonType type;
    if (!ButtonTypeFromName(arg(0), &type)) {
      *error = EnumError(@"buttonType", arg(0), NamesForButtonType());
      return {};
    }
    return {NacreKeep([UIButton buttonWithType:type]), "UIButton"};
  }

  if (className == "UIFont") {
    UIFont* font = nil;
    if ([sel isEqualToString:@"systemFontOfSize:"]) {
      font = [UIFont systemFontOfSize:NACRE_NUM(arg(0), sel)];
    } else if ([sel isEqualToString:@"boldSystemFontOfSize:"]) {
      font = [UIFont boldSystemFontOfSize:NACRE_NUM(arg(0), sel)];
    } else if ([sel isEqualToString:@"italicSystemFontOfSize:"]) {
      font = [UIFont italicSystemFontOfSize:NACRE_NUM(arg(0), sel)];
    } else if ([sel isEqualToString:@"systemFontOfSize:weight:"]) {
      UIFontWeight w;
      if (!weight(1, &w)) return {};
      font = [UIFont systemFontOfSize:NACRE_NUM(arg(0), sel) weight:w];
    } else if ([sel isEqualToString:@"monospacedSystemFontOfSize:weight:"]) {
      UIFontWeight w;
      if (!weight(1, &w)) return {};
      font = [UIFont monospacedSystemFontOfSize:NACRE_NUM(arg(0), sel) weight:w];
    } else if ([sel isEqualToString:@"monospacedDigitSystemFontOfSize:weight:"]) {
      UIFontWeight w;
      if (!weight(1, &w)) return {};
      font = [UIFont monospacedDigitSystemFontOfSize:NACRE_NUM(arg(0), sel) weight:w];
    } else if ([sel isEqualToString:@"fontWithName:size:"]) {
      NSString* fontName = [arg(0) isKindOfClass:NSString.class] ? arg(0) : nil;
      if (fontName == nil) return {};
      font = [UIFont fontWithName:fontName size:NACRE_NUM(arg(1), sel)];
    } else if ([sel isEqualToString:@"preferredFontForTextStyle:"]) {
      UIFontTextStyle style = TextStyleFromName(arg(0));
      if (style == nil) {
        *error = EnumError(@"textStyle", arg(0), NamesForTextStyle());
        return {};
      }
      font = [UIFont preferredFontForTextStyle:style];
    }
    if (font == nil) return {};
    return {NacreKeep(font), "UIFont"};
  }

  return {};
}

// Construction initiated by JS.
// ARC releases local variables when this function returns, but the caller only retains after the
// return; in that instant the object would be gone. CFAutorelease hands it to the autorelease pool
// of the current run loop turn, keeping it alive until the caller retains it.
nacre::NativeObjectRef ConstructNative(const std::string& className,
                                       const std::string& argsJSON,
                                       const std::vector<void*>& args,
                                       std::string* error) {
  // Scalar arguments are in argsJSON and objects in args at the same index, the same rule as the
  // method channel.
  // Only a few classes use it for now (see where scalar is taken below); the rest ignore it
  id decodedArgs = DecodeJSON(argsJSON);
  NSArray* values = [decodedArgs isKindOfClass:NSArray.class] ? decodedArgs : @[];
  auto scalar = [&](NSUInteger i) -> id { return i < values.count ? values[i] : nil; };
  // Registered domains are asked first (NacreRegisterDomain). Newly bound classes all go that way;
  // the chain below predates the registration mechanism
  {
    nacre::NativeObjectRef made;
    if (NacreDomainConstruct(className, NacreArgs{values, &args}, &made, error)) {
      return made;
    }
  }
  id object = nil;
  if (className == "UIWindow") {
    id scene = args.empty() ? nil : (__bridge id)args[0];
    if (![scene isKindOfClass:UIWindowScene.class]) return {};
    object = [[UIWindow alloc] initWithWindowScene:(UIWindowScene*)scene];
  } else if (className == "UIViewController") {
    object = [[UIViewController alloc] init];
  } else if (className == "UIView") {
    object = [[UIView alloc] init];
  } else if (className == "UILabel") {
    object = [[UILabel alloc] init];
  } else if (className == "UIButton") {
    object = [[UIButton alloc] init];
  } else if (className == "UIControl") {
    object = [[UIControl alloc] init];
  } else if (className == "UILayoutGuide") {
    object = [[UILayoutGuide alloc] init];
  } else if (className == "CALayer") {
    object = [CALayer layer];
  } else if (className == "WebSocket") {
    // The first class to use argsJSON: url is a string, options is a dictionary
    return WebSocketConstruct(scalar(0), scalar(1));
  }
  if (object == nil) return {};
  return {(void*)CFAutorelease(CFBridgingRetain(object)), className};
}

}  // namespace nacre_bridge
