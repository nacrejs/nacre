// Handwritten bridges for NSImage and NSImageView on macOS.
#import "NacreBridge.h"

namespace nacre_bridge {

void NacreImageView_Ctor(nacre::NativeCall& call, void*) {
  NSImageView* view = nil;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    view = [[NSImageView alloc] initWithFrame:NSZeroRect];
  } else {
    nacre::JsValue v = call.Arg(0);
    if (!call.IsObjectValue(v)) {
      call.ThrowTypeError("NSImageView frame must be a CGRect");
      return;
    }
    double x = 0, y = 0, w = 0, h = 0;
    if (!call.ReadDoubleField(v, "x", "frame.x", &x)) return;
    if (!call.ReadDoubleField(v, "y", "frame.y", &y)) return;
    if (!call.ReadDoubleField(v, "width", "frame.width", &w)) return;
    if (!call.ReadDoubleField(v, "height", "frame.height", &h)) return;
    view = [[NSImageView alloc] initWithFrame:CGRectMake(x, y, w, h)];
  }
  call.BindSelf({NacreKeep(view), "NSImageView"});
}

static void Image_isTemplate_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "isTemplate");
  if (!raw) return;
  call.ReturnBool([(__bridge NSImage*)raw isTemplate] == YES);
}

static void Image_isTemplate_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "isTemplate");
  if (!raw) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  [(__bridge NSImage*)raw setTemplate:val ? YES : NO];
}

static void Image_TIFFRepresentation_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "TIFFRepresentation");
  if (!raw) return;
  NSImage* img = (__bridge NSImage*)raw;
  NSData* data = img.TIFFRepresentation;
  if (data == nil) {
    call.ReturnNull();
    return;
  }
  NacreBlob* blob = [NacreBlob new];
  blob.data = data;
  blob.type = @"image/tiff";
  call.ReturnNative({NacreKeep(blob), "Blob"});
}

static void Image_Static_imageNamed(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSImage* img = [NSImage imageNamed:NSStringFromUtf16(u16)];
  if (img == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(img), "NSImage"});
}

static void Image_Static_imageWithSystemSymbolName(nacre::NativeCall& call, void*) {
  std::u16string nameU16;
  if (!call.AsUtf16(0, &nameU16)) return;
  NSString* desc = nil;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    nacre::JsValue opts = call.Arg(1);
    if (!call.IsObjectValue(opts)) {
      call.ThrowTypeError("imageWithSystemSymbolName options must be an object");
      return;
    }
    if (call.HasField(1, "accessibilityDescription")) {
      nacre::JsValue dv = call.Field(opts, "accessibilityDescription");
      if (!call.IsNullOrUndefined(1) && call.DescribeValue(dv) != "null" &&
          call.DescribeValue(dv) != "undefined") {
        std::u16string dU16;
        if (!call.AsUtf16Value(dv, &dU16)) return;
        desc = NSStringFromUtf16(dU16);
      }
    }
  }
  NSImage* img = [NSImage imageWithSystemSymbolName:NSStringFromUtf16(nameU16)
                           accessibilityDescription:desc];
  if (img == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(img), "NSImage"});
}

static void Image_Static_imageWithContentsOfFile(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSImage* img = [[NSImage alloc] initWithContentsOfFile:NSStringFromUtf16(u16)];
  if (img == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(img), "NSImage"});
}

static void Image_Static_imageWithData(nacre::NativeCall& call, void*) {
  void* blobPtr = nullptr;
  if (!call.AsNative(0, "Blob", false, "imageWithData", &blobPtr)) return;
  NacreBlob* blob = (__bridge NacreBlob*)blobPtr;
  if (blob.data == nil || blob.data.length == 0) {
    call.ReturnNull();
    return;
  }
  NSImage* img = [[NSImage alloc] initWithData:blob.data];
  if (img == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(img), "NSImage"});
}

}  // namespace nacre_bridge

@interface NacreMediaBridgeRegistration : NSObject
@end
@implementation NacreMediaBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSImage",
      {
          {"isTemplate", Image_isTemplate_Get, Image_isTemplate_Set, nullptr},
          {"TIFFRepresentation", Image_TIFFRepresentation_Get, nullptr, nullptr},
      },
      {}, {},
      {
          {"imageNamed", Image_Static_imageNamed, nullptr},
          {"imageWithSystemSymbolName", Image_Static_imageWithSystemSymbolName, nullptr},
          {"imageWithContentsOfFile", Image_Static_imageWithContentsOfFile, nullptr},
          {"imageWithData", Image_Static_imageWithData, nullptr},
      });
}
@end
