// Handwritten static extensions for NSEvent on macOS.
#import "NacreBridge.h"

namespace nacre_bridge {

static std::vector<std::string> ModifierFlagsToNames(NSEventModifierFlags flags) {
  std::vector<std::string> out;
  if (flags & NSEventModifierFlagCapsLock) out.push_back("capsLock");
  if (flags & NSEventModifierFlagShift) out.push_back("shift");
  if (flags & NSEventModifierFlagControl) out.push_back("control");
  if (flags & NSEventModifierFlagOption) out.push_back("option");
  if (flags & NSEventModifierFlagCommand) out.push_back("command");
  if (flags & NSEventModifierFlagNumericPad) out.push_back("numericPad");
  if (flags & NSEventModifierFlagHelp) out.push_back("help");
  if (flags & NSEventModifierFlagFunction) out.push_back("function");
  return out;
}

static void Event_Static_modifierFlags_Get(nacre::NativeCall& call, void*) {
  call.ReturnStringArray(ModifierFlagsToNames(NSEvent.modifierFlags));
}

}  // namespace nacre_bridge

@interface NacreEventBridgeRegistration : NSObject
@end
@implementation NacreEventBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSEvent",
      {},
      {},
      {
          {"modifierFlags", Event_Static_modifierFlags_Get, nullptr, nullptr},
      },
      {});
}
@end
