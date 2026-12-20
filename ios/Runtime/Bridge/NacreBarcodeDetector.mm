// One domain: recognizing barcodes in images. BarcodeDetector (an upper-layer class in JS, after
// the Web's Shape Detection API).
//
// iOS recognizes barcodes in still images with Vision's VNDetectBarcodesRequest. Its shape
// (request + handler + observation, coordinates as 0-to-1 fractions with a bottom-left origin) is
// too far from JS developers, and the Web already has a standard for it, so this is an upper-layer
// API shaped after the Web:
//   new BarcodeDetector({ formats })        which kinds to look for, with Web names
//   BarcodeDetector.getSupportedFormats()   which kinds this device recognizes
//   detect(image)                           a UIImage, or a Blob holding image bytes
//
// Recognition runs on a global concurrent queue and settles when done. Coordinates are converted to
// the Web's here: image pixels, origin at the top left.
//
// Format names and Vision's symbologies don't correspond one to one: Vision splits Code 39 into four
// (with or without checksum, full ASCII or not), and ITF into ITF-14 and Interleaved 2 of 5. When
// searching, a Web name expands to all its counterparts; when reporting, they merge back into one
// name. Symbologies Vision knows but the Web has no name for (GS1 DataBar, MSI Plessey, Micro QR,
// Micro PDF417) aren't searched for, so names the Web lacks never appear in results.
// UPC-A has no separate symbology in Vision (it is treated as an EAN-13 with a leading 0), so
// upc_a can be written, but this device doesn't recognize it and getSupportedFormats() doesn't list
// it.
#import "NacreBridge.h"

#import <ImageIO/ImageIO.h>
#import <UIKit/UIKit.h>
#import <Vision/Vision.h>

namespace {

// Web name -> Vision symbologies (one name may map to several)
NSDictionary<NSString*, NSArray<VNBarcodeSymbology>*>* FormatTable(void) {
  static NSDictionary<NSString*, NSArray<VNBarcodeSymbology>*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"aztec": @[VNBarcodeSymbologyAztec],
      @"code_128": @[VNBarcodeSymbologyCode128],
      @"code_39": @[VNBarcodeSymbologyCode39, VNBarcodeSymbologyCode39Checksum,
                    VNBarcodeSymbologyCode39FullASCII, VNBarcodeSymbologyCode39FullASCIIChecksum],
      @"code_93": @[VNBarcodeSymbologyCode93, VNBarcodeSymbologyCode93i],
      @"codabar": @[VNBarcodeSymbologyCodabar],
      @"data_matrix": @[VNBarcodeSymbologyDataMatrix],
      @"ean_13": @[VNBarcodeSymbologyEAN13],
      @"ean_8": @[VNBarcodeSymbologyEAN8],
      @"itf": @[VNBarcodeSymbologyITF14, VNBarcodeSymbologyI2of5, VNBarcodeSymbologyI2of5Checksum],
      @"pdf417": @[VNBarcodeSymbologyPDF417],
      @"qr_code": @[VNBarcodeSymbologyQR],
      @"upc_a": @[],
      @"upc_e": @[VNBarcodeSymbologyUPCE],
    };
  });
  return table;
}

// Reverse lookup: Vision symbology -> Web name
NSString* FormatForSymbology(VNBarcodeSymbology symbology) {
  NSDictionary<NSString*, NSArray<VNBarcodeSymbology>*>* table = FormatTable();
  for (NSString* name in table) {
    if ([table[name] containsObject:symbology]) return name;
  }
  return nil;
}

// The symbologies Vision recognizes on this device. Asked only once
NSSet<VNBarcodeSymbology>* SupportedSymbologies(void) {
  static NSSet<VNBarcodeSymbology>* supported;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    NSArray<VNBarcodeSymbology>* list =
        [[VNDetectBarcodesRequest new] supportedSymbologiesAndReturnError:nil];
    supported = [NSSet setWithArray:list ?: @[]];
  });
  return supported;
}

NacreAsyncResult* TypeErrorResult(NSString* message) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = @"TypeError";
  r.errorMessage = message;
  return r;
}

CGImagePropertyOrientation OrientationOf(UIImageOrientation o) {
  switch (o) {
    case UIImageOrientationUp: return kCGImagePropertyOrientationUp;
    case UIImageOrientationDown: return kCGImagePropertyOrientationDown;
    case UIImageOrientationLeft: return kCGImagePropertyOrientationLeft;
    case UIImageOrientationRight: return kCGImagePropertyOrientationRight;
    case UIImageOrientationUpMirrored: return kCGImagePropertyOrientationUpMirrored;
    case UIImageOrientationDownMirrored: return kCGImagePropertyOrientationDownMirrored;
    case UIImageOrientationLeftMirrored: return kCGImagePropertyOrientationLeftMirrored;
    case UIImageOrientationRightMirrored: return kCGImagePropertyOrientationRightMirrored;
  }
  return kCGImagePropertyOrientationUp;
}

// Orientations rotated by 90 degrees: width and height swap once upright
bool Rotated(CGImagePropertyOrientation o) {
  return o == kCGImagePropertyOrientationLeft || o == kCGImagePropertyOrientationRight ||
         o == kCGImagePropertyOrientationLeftMirrored ||
         o == kCGImagePropertyOrientationRightMirrored;
}

NSDictionary* Point(CGPoint p, CGFloat width, CGFloat height) {
  // Vision's points are fractions with a bottom-left origin; convert to pixels with a top-left origin
  return @{@"x": @(p.x * width), @"y": @((1 - p.y) * height)};
}

// Recognizes an image that is width × height pixels once upright. Called in the background
NacreAsyncResult* Detect(CGImageRef image, CGImagePropertyOrientation orientation,
                         NSArray<VNBarcodeSymbology>* symbologies) {
  const bool rotated = Rotated(orientation);
  const CGFloat width = rotated ? CGImageGetHeight(image) : CGImageGetWidth(image);
  const CGFloat height = rotated ? CGImageGetWidth(image) : CGImageGetHeight(image);
  VNDetectBarcodesRequest* request = [VNDetectBarcodesRequest new];
  request.symbologies = symbologies;
  VNImageRequestHandler* handler = [[VNImageRequestHandler alloc] initWithCGImage:image
                                                                      orientation:orientation
                                                                          options:@{}];
  NSError* error = nil;
  NacreAsyncResult* result = [NacreAsyncResult new];
  if (![handler performRequests:@[request] error:&error]) {
    result.isError = YES;
    result.errorName = @"Error";
    result.errorMessage = error.localizedDescription ?: @"barcode detection failed";
    result.errorCode = error.code;
    result.errorDomain = error.domain ?: @"";
    return result;
  }
  NSMutableArray* codes = [NSMutableArray array];
  for (VNBarcodeObservation* o in request.results ?: @[]) {
    NSString* format = FormatForSymbology(o.symbology);
    if (format == nil) continue;
    const CGRect box = o.boundingBox;
    [codes addObject:@{
      @"rawValue": o.payloadStringValue ?: @"",
      @"format": format,
      @"boundingBox": @{
        @"x": @(box.origin.x * width),
        @"y": @((1 - box.origin.y - box.size.height) * height),
        @"width": @(box.size.width * width),
        @"height": @(box.size.height * height),
      },
      // The Web's order: starting at the top left, clockwise
      @"cornerPoints": @[
        Point(o.topLeft, width, height), Point(o.topRight, width, height),
        Point(o.bottomRight, width, height), Point(o.bottomLeft, width, height),
      ],
    }];
  }
  result.json = codes;
  return result;
}

}  // namespace

// The native half of a BarcodeDetector: it only remembers which symbologies to look for
@interface NacreBarcodeDetector : NSObject
@property(nonatomic, copy) NSArray<VNBarcodeSymbology>* symbologies;
@end
@implementation NacreBarcodeDetector
@end

namespace nacre_bridge {

static void BarcodeDetector_Ctor(nacre::NativeCall& call, void*) {
  NSMutableOrderedSet<VNBarcodeSymbology>* wanted = [NSMutableOrderedSet orderedSet];
  NSArray<NSString*>* names = nil;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    names = FormatTable().allKeys;
  } else {
    std::vector<std::string> requested;
    if (!call.AsStringArray(0, "BarcodeDetector formats", &requested)) return;
    NSMutableArray<NSString*>* arr = [NSMutableArray arrayWithCapacity:requested.size()];
    for (const auto& s : requested) [arr addObject:@(s.c_str())];
    names = arr;
  }
  for (NSString* name in names) {
    NSArray<VNBarcodeSymbology>* list = FormatTable()[name];
    if (list == nil) {
      call.ThrowTypeError(EnumError(
          @"BarcodeDetector formats", name,
          [[FormatTable().allKeys sortedArrayUsingSelector:@selector(compare:)]
              componentsJoinedByString:@", "]));
      return;
    }
    for (VNBarcodeSymbology s in list) {
      if ([SupportedSymbologies() containsObject:s]) [wanted addObject:s];
    }
  }
  NacreBarcodeDetector* detector = [NacreBarcodeDetector new];
  detector.symbologies = wanted.array;
  call.BindSelf({NacreKeep(detector), "BarcodeDetector"});
}

static void BarcodeDetector_Static_supportedFormats(nacre::NativeCall& call, void*) {
  NSMutableArray<NSString*>* formats = [NSMutableArray array];
  NSDictionary<NSString*, NSArray<VNBarcodeSymbology>*>* table = FormatTable();
  for (NSString* name in [table.allKeys sortedArrayUsingSelector:@selector(compare:)]) {
    for (VNBarcodeSymbology s in table[name]) {
      if ([SupportedSymbologies() containsObject:s]) {
        [formats addObject:name];
        break;
      }
    }
  }
  call.ReturnJson(EncodeJSON(formats));
}

// detect(image): image is a UIImage or a Blob (the bytes of an image file)
// The image is used only for this recognition and released afterwards, with no ownership created
static bool BarcodeDetectorCallAsync(id object, const std::string& name, const std::string& argsJSON,
                                     const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:NacreBarcodeDetector.class]) return false;
  if (name != "detect") return false;
  NSArray<VNBarcodeSymbology>* symbologies = ((NacreBarcodeDetector*)object).symbologies;
  id image = argPtrs.empty() || argPtrs[0] == nullptr ? nil : (__bridge id)argPtrs[0];
  // This device recognizes none of the formats requested (only upc_a was given): don't ask Vision,
  // since giving it an empty symbology list means "look for everything"
  if (symbologies.count == 0 &&
      ([image isKindOfClass:UIImage.class] || [image isKindOfClass:NacreBlob.class])) {
    NacreAsyncResult* r = [NacreAsyncResult new];
    r.json = @[];
    done(r);
    return true;
  }
  if ([image isKindOfClass:UIImage.class]) {
    UIImage* picture = image;
    CGImageRef cg = picture.CGImage;
    if (cg == NULL) {
      done(TypeErrorResult(@"detect needs a UIImage backed by a bitmap"));
      return true;
    }
    CGImageRetain(cg);
    const CGImagePropertyOrientation orientation = OrientationOf(picture.imageOrientation);
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
      NacreAsyncResult* r = Detect(cg, orientation, symbologies);
      CGImageRelease(cg);
      done(r);
    });
    return true;
  }
  if ([image isKindOfClass:NacreBlob.class]) {
    NSData* data = ((NacreBlob*)image).data;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
      CGImageSourceRef source = CGImageSourceCreateWithData((__bridge CFDataRef)data, NULL);
      CGImageRef cg = source != NULL ? CGImageSourceCreateImageAtIndex(source, 0, NULL) : NULL;
      CGImagePropertyOrientation orientation = kCGImagePropertyOrientationUp;
      if (cg != NULL) {
        NSDictionary* props =
            CFBridgingRelease(CGImageSourceCopyPropertiesAtIndex(source, 0, NULL));
        NSNumber* value = props[(NSString*)kCGImagePropertyOrientation];
        if ([value isKindOfClass:NSNumber.class] && value.intValue >= 1 && value.intValue <= 8) {
          orientation = (CGImagePropertyOrientation)value.intValue;
        }
      }
      if (source != NULL) CFRelease(source);
      if (cg == NULL) {
        done(TypeErrorResult(@"detect could not decode the Blob as an image"));
        return;
      }
      NacreAsyncResult* r = Detect(cg, orientation, symbologies);
      CGImageRelease(cg);
      done(r);
    });
    return true;
  }
  done(TypeErrorResult(@"detect needs a UIImage or a Blob"));
  return true;
}

}  // namespace nacre_bridge

@interface NacreBarcodeDetectorDomain : NSObject
@end
@implementation NacreBarcodeDetectorDomain
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "BarcodeDetector";
  def.super_name = nullptr;
  def.constructable = true;
  def.ctor = BarcodeDetector_Ctor;
  def.static_methods = {
      {"__supportedFormats", BarcodeDetector_Static_supportedFormats, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));

  NacreDomain d;
  d.name = "barcode-detector";
  d.classes = {NacreBarcodeDetector.class};
  d.callAsync = BarcodeDetectorCallAsync;
  NacreRegisterDomain(d);
}
@end
