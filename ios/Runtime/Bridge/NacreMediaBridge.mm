// Handwritten C++ native extensions for the media domain (UIImage, UIImageView):
//   - UIImage static loaders (imageNamed, systemImageNamed, imageWithContentsOfFile, imageWithData)
//   - UIImage animation metadata (duration, images, frameDurations, loopCount)
//   - UIImage synchronous instance methods (resizableImage, imageWithRenderingMode, pngData, jpegData)
//   - UIImageView image / highlightedImage (keeping animated frame playback synced)
#import "NacreBridge.h"

#include <cmath>
#include <limits>
#include <string>
#include <vector>

namespace nacre_bridge {

static void* RequireMediaSelf(nacre::NativeCall& call, const char* what) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
        ? std::string(what) + ": this object is not connected to a scene yet"
        : std::string(what) + ": Illegal invocation");
    return nullptr;
  }
  return raw;
}

static bool ReadMaxPixelSizePositive(nacre::NativeCall& call, int index, const char* what,
                                     bool allowScale, bool* outHasScale, CGFloat* outScale,
                                     CGFloat* outMaxPixelSize) {
  *outHasScale = false;
  *outScale = 1.0;
  *outMaxPixelSize = 0.0;
  if (index >= call.ArgCount() || call.IsNullOrUndefined(index)) return true;

  nacre::JsValue opts = call.Arg(index);
  if (!call.IsObjectValue(opts) || call.DescribeValue(opts) == "an array") {
    call.ThrowTypeError(std::string(what) + " options must be an object");
    return false;
  }
  if (allowScale && call.HasField(index, "scale")) {
    nacre::JsValue sv = call.Field(opts, "scale");
    if (call.DescribeValue(sv) != "undefined") {
      double scale = 1.0;
      if (!call.AsDoubleValue(sv, "scale", &scale)) return false;
      *outHasScale = true;
      *outScale = (CGFloat)scale;
    }
  }
  if (call.HasField(index, "maxPixelSize")) {
    nacre::JsValue mv = call.Field(opts, "maxPixelSize");
    std::string desc = call.DescribeValue(mv);
    if (desc != "undefined") {
      if (!call.IsNumberValue(mv)) {
        call.ThrowTypeError("maxPixelSize must be a number");
        return false;
      }
      if (desc == "NaN" || desc == "Infinity" || desc == "-Infinity") {
        call.ThrowError("RangeError", "maxPixelSize must be a positive finite number");
        return false;
      }
      double maxPixelSize = 0.0;
      if (!call.AsDoubleValue(mv, "maxPixelSize", &maxPixelSize)) return false;
      if (maxPixelSize <= 0.0) {
        call.ThrowError("RangeError", "maxPixelSize must be a positive finite number");
        return false;
      }
      *outMaxPixelSize = (CGFloat)maxPixelSize;
    }
  }
  return true;
}

// ---- UIImage static methods ----

static void Image_Static_imageNamed(nacre::NativeCall& call, void*) {
  std::u16string name_u16;
  if (!call.AsUtf16(0, &name_u16)) return;
  NSString* name = NSStringFromUtf16(name_u16);
  UIImage* image = [UIImage imageNamed:name];
  image = NacreAttachFrames(image, NacreDataForNamedImage(name, image));
  if (image == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(image), "UIImage"});
}

static void Image_Static_systemImageNamed(nacre::NativeCall& call, void*) {
  std::u16string name_u16;
  if (!call.AsUtf16(0, &name_u16)) return;
  NSString* name = NSStringFromUtf16(name_u16);
  UIImage* image = [UIImage systemImageNamed:name];
  if (image == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(image), "UIImage"});
}

static void Image_Static_imageWithContentsOfFile(nacre::NativeCall& call, void*) {
  std::u16string path_u16;
  if (!call.AsUtf16(0, &path_u16)) return;
  bool unusedHasScale = false;
  CGFloat unusedScale = 1.0;
  CGFloat maxPixelSize = 0.0;
  if (!ReadMaxPixelSizePositive(call, 1, "imageWithContentsOfFile", false,
                                &unusedHasScale, &unusedScale, &maxPixelSize)) {
    return;
  }
  NSString* path = NSStringFromUtf16(path_u16);
  UIImage* image = NacreImageFromFile(path, maxPixelSize);
  if (image == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(image), "UIImage"});
}

static void Image_Static_imageWithData(nacre::NativeCall& call, void*) {
  void* blob_ptr = nullptr;
  if (!call.AsNative(0, "Blob", false, "imageWithData", &blob_ptr)) return;
  bool hasScale = false;
  CGFloat scale = 1.0;
  CGFloat maxPixelSize = 0.0;
  if (!ReadMaxPixelSizePositive(call, 1, "imageWithData", true,
                                &hasScale, &scale, &maxPixelSize)) {
    return;
  }
  NacreBlob* blob = (__bridge NacreBlob*)blob_ptr;
  UIImage* image = NacreImageFromData(blob.data, scale, maxPixelSize);
  if (image == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(image), "UIImage"});
}

// ---- UIImage animated properties & instance methods ----

static void Image_duration_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "duration");
  if (!raw) return;
  UIImage* image = (__bridge UIImage*)raw;
  NacreImageFrames* frames = NacreFramesOfImage(image);
  call.ReturnNumber(frames != nil ? frames.duration : image.duration);
}

static void Image_images_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "images");
  if (!raw) return;
  UIImage* image = (__bridge UIImage*)raw;
  NSArray<UIImage*>* frames = NacreFramesOfImage(image).images;
  if (frames == nil || frames.count == 0) {
    call.ReturnNull();
    return;
  }
  std::vector<nacre::JsValue> wrapped;
  std::vector<nacre::NativeObjectRef> refs;
  wrapped.reserve(frames.count);
  refs.reserve(frames.count);
  for (UIImage* frame in frames) {
    nacre::NativeObjectRef ref{NacreKeep(frame), "UIImage"};
    wrapped.push_back(call.WrapObject(ref));
    refs.push_back(ref);
  }
  call.OwnAll("images", wrapped);
  call.ReturnNativeArray(refs);
}

static void Image_frameDurations_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "frameDurations");
  if (!raw) return;
  UIImage* image = (__bridge UIImage*)raw;
  NacreImageFrames* frames = NacreFramesOfImage(image);
  if (frames == nil || frames.durations == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<double> out;
  out.reserve(frames.durations.count);
  for (NSNumber* d in frames.durations) out.push_back([d doubleValue]);
  call.ReturnDoubleArray(out);
}

static void Image_loopCount_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "loopCount");
  if (!raw) return;
  UIImage* image = (__bridge UIImage*)raw;
  NacreImageFrames* frames = NacreFramesOfImage(image);
  if (frames == nil) {
    call.ReturnNull();
    return;
  }
  if (frames.loopCount == 0) {
    call.ReturnNumber(std::numeric_limits<double>::infinity());
  } else {
    call.ReturnInt((int64_t)frames.loopCount);
  }
}

static void Image_resizableImage(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "resizableImage");
  if (!raw) return;
  UIImage* image = (__bridge UIImage*)raw;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0) ||
      !call.IsObjectValue(call.Arg(0)) || !call.HasField(0, "withCapInsets")) {
    call.ThrowTypeError("resizableImage needs { withCapInsets }");
    return;
  }
  nacre::JsValue opts = call.Arg(0);
  nacre::JsValue insets_val = call.Field(opts, "withCapInsets");
  double top = 0.0, left = 0.0, bottom = 0.0, right = 0.0;
  if (!call.ReadDoubleField(insets_val, "top", "withCapInsets.top", &top)) return;
  if (!call.ReadDoubleField(insets_val, "left", "withCapInsets.left", &left)) return;
  if (!call.ReadDoubleField(insets_val, "bottom", "withCapInsets.bottom", &bottom)) return;
  if (!call.ReadDoubleField(insets_val, "right", "withCapInsets.right", &right)) return;
  UIEdgeInsets insets = UIEdgeInsetsMake(top, left, bottom, right);

  UIImage* out = nil;
  if (call.HasField(0, "resizingMode") &&
      call.DescribeValue(call.Field(opts, "resizingMode")) != "undefined") {
    std::string mode_str;
    if (!call.ReadStringField(opts, "resizingMode", &mode_str)) return;
    NSString* mode_ns = @(mode_str.c_str());
    UIImageResizingMode mode = UIImageResizingModeTile;
    if (!ImageResizingModeFromName(mode_ns, &mode)) {
      call.ThrowTypeError(EnumError(@"resizingMode", mode_ns, NamesForImageResizingMode()));
      return;
    }
    out = [image resizableImageWithCapInsets:insets resizingMode:mode];
  } else {
    out = [image resizableImageWithCapInsets:insets];
  }
  call.ReturnNative({NacreKeep(out), "UIImage"});
}

static void Image_imageWithRenderingMode(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "imageWithRenderingMode");
  if (!raw) return;
  UIImage* image = (__bridge UIImage*)raw;
  std::string mode_str;
  if (!call.AsString(0, &mode_str)) return;
  NSString* mode_ns = @(mode_str.c_str());
  UIImageRenderingMode mode = UIImageRenderingModeAutomatic;
  if (!ImageRenderingModeFromName(mode_ns, &mode)) {
    call.ThrowTypeError(EnumError(@"renderingMode", mode_ns, NamesForImageRenderingMode()));
    return;
  }
  call.ReturnNative({NacreKeep([image imageWithRenderingMode:mode]), "UIImage"});
}

static void Image_pngData(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "pngData");
  if (!raw) return;
  UIImage* image = (__bridge UIImage*)raw;
  NSData* data = UIImagePNGRepresentation(image);
  if (data == nil) {
    call.ReturnNull();
    return;
  }
  NacreBlob* blob = [NacreBlob new];
  blob.data = data;
  blob.type = @"image/png";
  call.ReturnNative({NacreKeep(blob), "Blob"});
}

static void Image_jpegData(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "jpegData");
  if (!raw) return;
  UIImage* image = (__bridge UIImage*)raw;
  double quality = 1.0;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    nacre::JsValue opts = call.Arg(0);
    if (call.HasField(0, "compressionQuality")) {
      nacre::JsValue qv = call.Field(opts, "compressionQuality");
      std::string desc = call.DescribeValue(qv);
      if (desc != "undefined") {
        if (!call.IsNumberValue(qv)) {
          call.ThrowTypeError("compressionQuality must be a number");
          return;
        }
        if (desc == "NaN" || desc == "Infinity" || desc == "-Infinity") {
          call.ThrowError("RangeError", "compressionQuality must be between 0 and 1");
          return;
        }
        if (!call.AsDoubleValue(qv, "compressionQuality", &quality)) return;
        if (quality < 0.0 || quality > 1.0) {
          call.ThrowError("RangeError", "compressionQuality must be between 0 and 1");
          return;
        }
      }
    }
  }
  NSData* data = UIImageJPEGRepresentation(image, (CGFloat)quality);
  if (data == nil) {
    call.ReturnNull();
    return;
  }
  NacreBlob* blob = [NacreBlob new];
  blob.data = data;
  blob.type = @"image/jpeg";
  call.ReturnNative({NacreKeep(blob), "Blob"});
}

// ---- UIImageView ----

static void ImageView_image_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "image");
  if (!raw) return;
  UIImageView* iv = (__bridge UIImageView*)raw;
  UIImage* image = iv.image;
  if (image == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(image), "UIImage"});
}

static void ImageView_image_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "image");
  if (!raw) return;
  UIImageView* iv = (__bridge UIImageView*)raw;
  void* img_ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIImage", true, "image", &img_ptr)) return;
  iv.image = (__bridge UIImage*)img_ptr;
  NacreSyncFrameAnimation(iv);
  call.Own("image", call.Arg(0));
}

static void ImageView_highlightedImage_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "highlightedImage");
  if (!raw) return;
  UIImageView* iv = (__bridge UIImageView*)raw;
  UIImage* image = iv.highlightedImage;
  if (image == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnNative({NacreKeep(image), "UIImage"});
}

static void ImageView_highlightedImage_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "highlightedImage");
  if (!raw) return;
  UIImageView* iv = (__bridge UIImageView*)raw;
  void* img_ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIImage", true, "highlightedImage", &img_ptr)) return;
  iv.highlightedImage = (__bridge UIImage*)img_ptr;
  NacreSyncFrameAnimation(iv);
  call.Own("highlightedImage", call.Arg(0));
}

static void ImageView_isHighlighted_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "isHighlighted");
  if (!raw) return;
  call.ReturnBool(((__bridge UIImageView*)raw).isHighlighted);
}

static void ImageView_isHighlighted_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireMediaSelf(call, "isHighlighted");
  if (!raw) return;
  bool val = false;
  if (!call.AsBool(0, &val)) return;
  UIImageView* iv = (__bridge UIImageView*)raw;
  iv.highlighted = val;
  NacreSyncFrameAnimation(iv);
}

}  // namespace nacre_bridge

@interface NacreMediaBridgeRegistration : NSObject
@end
@implementation NacreMediaBridgeRegistration
+ (void)load {
  nacre_bridge::NacreExtendNativeClass(
      "UIImage",
      {
          {"duration", nacre_bridge::Image_duration_Get, nullptr, nullptr},
          {"images", nacre_bridge::Image_images_Get, nullptr, nullptr},
          {"frameDurations", nacre_bridge::Image_frameDurations_Get, nullptr, nullptr},
          {"loopCount", nacre_bridge::Image_loopCount_Get, nullptr, nullptr},
      },
      {
          {"resizableImage", nacre_bridge::Image_resizableImage, nullptr},
          {"imageWithRenderingMode", nacre_bridge::Image_imageWithRenderingMode, nullptr},
          {"pngData", nacre_bridge::Image_pngData, nullptr},
          {"jpegData", nacre_bridge::Image_jpegData, nullptr},
      },
      {},
      {
          {"imageNamed", nacre_bridge::Image_Static_imageNamed, nullptr},
          {"systemImageNamed", nacre_bridge::Image_Static_systemImageNamed, nullptr},
          {"imageWithContentsOfFile", nacre_bridge::Image_Static_imageWithContentsOfFile, nullptr},
          {"imageWithData", nacre_bridge::Image_Static_imageWithData, nullptr},
      });
  nacre_bridge::NacreExtendNativeClass(
      "UIImageView",
      {
          {"image", nacre_bridge::ImageView_image_Get, nacre_bridge::ImageView_image_Set, nullptr},
          {"highlightedImage", nacre_bridge::ImageView_highlightedImage_Get,
           nacre_bridge::ImageView_highlightedImage_Set, nullptr},
          {"isHighlighted", nacre_bridge::ImageView_isHighlighted_Get,
           nacre_bridge::ImageView_isHighlighted_Set, nullptr},
      },
      {},
      {},
      {});
}
@end
