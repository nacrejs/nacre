// Blob properties and slice method domain.

#import "NacreBridge.h"

namespace nacre_bridge {

static id BlobRead(id object, NSString* key) {
  if (![object isKindOfClass:NacreBlob.class]) return nil;
  NacreBlob* blob = (NacreBlob*)object;
  if ([key isEqualToString:@"size"]) return @(blob.data.length);
  if ([key isEqualToString:@"type"]) return blob.type ?: @"";
  return nil;
}

static bool BlobWrite(id object, NSString* key, id value, std::string* error) {
  if (![object isKindOfClass:NacreBlob.class] || ![key isEqualToString:@"type"]) return false;
  if (![value isKindOfClass:NSString.class]) {
    *error = "Blob type must be a string";
    return true;
  }
  ((NacreBlob*)object).type = value;
  return true;
}

static bool BlobCallObject(id object, NSString* sel, const NacreArgs& args,
                           nacre::NativeObjectRef* out, std::string* error) {
  if (![object isKindOfClass:NacreBlob.class] || ![sel isEqualToString:@"slice"]) return false;
  NacreBlob* blob = (NacreBlob*)object;
  const NSInteger start = NACRE_INT(args.value(0), @"start");
  const NSInteger end = NACRE_INT(args.value(1), @"end");
  id type = args.value(2);
  const NSUInteger length = blob.data.length;
  if (start < 0 || end < start || (NSUInteger)end > length) {
    *error = "slice: the range " + std::to_string(start) + ".." + std::to_string(end) +
             " is not inside a Blob of " + std::to_string(length) + " bytes";
    return true;
  }
  if (![type isKindOfClass:NSString.class]) {
    *error = "slice: the type must be a string";
    return true;
  }
  NSData* bytes = nil;
  @try {
    bytes = [blob.data subdataWithRange:NSMakeRange((NSUInteger)start, (NSUInteger)(end - start))];
  } @catch (NSException* exception) {
    (void)exception;
    *error = NacreNamedError(@"RangeError",
                             [NSString stringWithFormat:@"out of memory: could not allocate %ld bytes",
                                                        (long)(end - start)]);
    return true;
  }
  NacreBlob* sliced = [NacreBlob new];
  sliced.data = bytes ?: [NSData data];
  sliced.type = type;
  *out = {NacreKeep(sliced), "Blob"};
  return true;
}

}  // namespace nacre_bridge

@interface NacreBlobDomain : NSObject
@end
@implementation NacreBlobDomain
+ (void)load {
  nacre_bridge::NacreDomain d;
  d.name = "blob";
  d.classes = {NacreBlob.class};
  d.read = nacre_bridge::BlobRead;
  d.write = nacre_bridge::BlobWrite;
  d.callObject = nacre_bridge::BlobCallObject;
  nacre_bridge::NacreRegisterDomain(d);
}
@end
