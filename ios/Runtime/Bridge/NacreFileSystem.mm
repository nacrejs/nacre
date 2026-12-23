// File reading and writing.
//
// Everything is a Promise and the heavy work goes to a background queue. **The deciding reason is
// that JS runs on the main thread**: reading a file synchronously would freeze the UI. UserDefaults
// (local storage) can be synchronous because it is an in-memory cache; files are not.
//
// This file does not know NacreRuntime: when finished it calls a done block, and the caller decides
// what to settle with. So it can be tested on its own, and it does not need to include the
// runtime's private header just to get at settle.
#import "NacreBridge.h"

#import <Foundation/Foundation.h>

@implementation NacreAsyncResult
@end

namespace nacre_bridge {

namespace {

// Background queue. Files are independent of one another, so it is a concurrent queue; QOS is
// utility, since this work should not compete with the UI for priority
dispatch_queue_t FileQueue() {
  static dispatch_queue_t queue;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    queue = dispatch_queue_create("com.nacre.filesystem",
                                  dispatch_queue_attr_make_with_qos_class(
                                      DISPATCH_QUEUE_CONCURRENT, QOS_CLASS_UTILITY, 0));
  });
  return queue;
}

// Cocoa file error codes -> standard DOMException names. Web names are borrowed because JS
// developers know them, and the Web's File System Access API uses this same set.
// Anything the mapping does not cover becomes OperationError; code / domain are still handed over,
// and JS builds them into an NSError on cause.
NSString* FileErrorName(NSError* error) {
  if (![error.domain isEqualToString:NSCocoaErrorDomain]) return @"OperationError";
  switch (error.code) {
    case NSFileNoSuchFileError:
    case NSFileReadNoSuchFileError:
      return @"NotFoundError";
    case NSFileReadNoPermissionError:
    case NSFileWriteNoPermissionError:
      return @"NotAllowedError";
    case NSFileWriteFileExistsError:
      return @"InvalidModificationError";
    case NSFileWriteOutOfSpaceError:
      return @"QuotaExceededError";
    case NSFileWriteVolumeReadOnlyError:
      return @"NoModificationAllowedError";
    case NSFileReadInvalidFileNameError:
      return @"TypeMismatchError";
    default:
      return @"OperationError";
  }
}

NacreAsyncResult* Failure(NSError* error, NSString* fallback) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = error ? FileErrorName(error) : @"OperationError";
  r.errorMessage = error.localizedDescription ?: fallback;
  r.errorCode = error ? error.code : 0;
  r.errorDomain = error.domain ?: @"";
  return r;
}

NacreAsyncResult* Done(BOOL value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.boolValue = value;
  return r;
}

NacreAsyncResult* DoneJSON(id value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.json = value ?: NSNull.null;
  return r;
}

NSString* SearchPath(NSSearchPathDirectory directory) {
  NSArray<NSString*>* paths =
      NSSearchPathForDirectoriesInDomains(directory, NSUserDomainMask, YES);
  return paths.firstObject ?: @"";
}

}  // namespace

// Where the project's assets/ lives in the app bundle: assets/ under the script directory the host
// gives. Recorded once at startup
static NSString* gAssetsPath = @"";
void NacreSetScriptsDirectory(NSURL* directory) {
  gAssetsPath = [directory.path stringByAppendingPathComponent:@"assets"] ?: @"";
}

static void FileSystem_documents_Get(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("documents: Illegal invocation"); return; }
  call.ReturnUtf16(Utf16FromNSString(SearchPath(NSDocumentDirectory)));
}

static void FileSystem_caches_Get(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("caches: Illegal invocation"); return; }
  call.ReturnUtf16(Utf16FromNSString(SearchPath(NSCachesDirectory)));
}

static void FileSystem_applicationSupport_Get(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("applicationSupport: Illegal invocation"); return; }
  call.ReturnUtf16(Utf16FromNSString(SearchPath(NSApplicationSupportDirectory)));
}

static void FileSystem_temporary_Get(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("temporary: Illegal invocation"); return; }
  NSString* path = NSTemporaryDirectory();
  NSString* trimmed = path.length > 1 && [path hasSuffix:@"/"]
                          ? [path substringToIndex:path.length - 1]
                          : path;
  call.ReturnUtf16(Utf16FromNSString(trimmed ?: @""));
}

static void FileSystem_assets_Get(nacre::NativeCall& call, void*) {
  if (!call.SelfPtr()) { call.ThrowTypeError("assets: Illegal invocation"); return; }
  call.ReturnUtf16(Utf16FromNSString(gAssetsPath ?: @""));
}

static void FileSystem_Static_default_Get(nacre::NativeCall& call, void*) {
  call.ReturnOwnedNative("default", {NacreKeep(NSFileManager.defaultManager), "FileSystem"});
}

bool FileSystemCallAsync(id object, const std::string& name, const std::string& argsJSON,
                         const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:NSFileManager.class]) return false;
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  NSString* path = args.count > 0 && [args[0] isKindOfClass:NSString.class]
                       ? (NSString*)args[0] : nil;
  NSString* second = args.count > 1 && [args[1] isKindOfClass:NSString.class]
                         ? (NSString*)args[1] : nil;
  id blobArg = argPtrs.size() > 1 ? (__bridge id)argPtrs[1] : nil;
  NSData* blobData = [blobArg isKindOfClass:NacreBlob.class] ? ((NacreBlob*)blobArg).data : nil;

  if (path == nil) {
    done([NacreAsyncResult new]);   // unreachable: the JS side validates first
    return true;
  }

  dispatch_async(FileQueue(), ^{
    NSFileManager* fm = NSFileManager.defaultManager;
    NSError* error = nil;
    NacreAsyncResult* result = nil;

    if ([sel isEqualToString:@"readText"]) {
      NSString* text = [NSString stringWithContentsOfFile:path
                                                 encoding:NSUTF8StringEncoding
                                                    error:&error];
      result = text ? DoneJSON(text) : Failure(error, @"read failed");
    } else if ([sel isEqualToString:@"readBytes"]) {
      NSData* data = [NSData dataWithContentsOfFile:path
                                            options:0
                                              error:&error];
      if (data) {
        result = [NacreAsyncResult new];
        result.bytes = data;
      } else {
        result = Failure(error, @"read failed");
      }
    } else if ([sel isEqualToString:@"writeText"]) {
      NSString* text = second ?: @"";
      BOOL ok = [text writeToFile:path
                       atomically:YES
                         encoding:NSUTF8StringEncoding
                            error:&error];
      result = ok ? Done(YES) : Failure(error, @"write failed");
    } else if ([sel isEqualToString:@"writeBytes"]) {
      if (blobData == nil) {
        result = Failure(nil, @"writeBytes: second argument must be a Blob");
      } else {
        BOOL ok = [blobData writeToFile:path
                                options:NSDataWritingAtomic
                                  error:&error];
        result = ok ? Done(YES) : Failure(error, @"write failed");
      }
    } else if ([sel isEqualToString:@"exists"]) {
      result = Done([fm fileExistsAtPath:path]);
    } else if ([sel isEqualToString:@"remove"]) {
      BOOL ok = [fm removeItemAtPath:path error:&error];
      result = ok ? Done(YES) : Failure(error, @"remove failed");
    } else if ([sel isEqualToString:@"makeDirectory"]) {
      BOOL ok = [fm createDirectoryAtPath:path
              withIntermediateDirectories:YES
                               attributes:nil
                                    error:&error];
      result = ok ? Done(YES) : Failure(error, @"makeDirectory failed");
    } else if ([sel isEqualToString:@"readDirectory"]) {
      NSArray<NSString*>* names = [fm contentsOfDirectoryAtPath:path error:&error];
      result = names ? DoneJSON(names) : Failure(error, @"readDirectory failed");
    } else if ([sel isEqualToString:@"stat"]) {
      NSDictionary* attrs = [fm attributesOfItemAtPath:path error:&error];
      if (attrs) {
        NSDate* modified = attrs[NSFileModificationDate];
        BOOL isDirectory = [attrs[NSFileType] isEqual:NSFileTypeDirectory];
        result = DoneJSON(@{
          @"size": attrs[NSFileSize] ?: @0,
          @"isDirectory": @(isDirectory),
          // Timestamp in milliseconds, usable as new Date(n) on the JS side. No NSDate: that class
          // is not exposed yet and belongs together with NSDateFormatter
          @"modified": @(modified ? llround(modified.timeIntervalSince1970 * 1000) : 0),
        });
      } else {
        result = Failure(error, @"stat failed");
      }
    } else if ([sel isEqualToString:@"move"] || [sel isEqualToString:@"copy"]) {
      if (second == nil) {
        result = Failure(nil, @"the destination path must be a string");
      } else {
        BOOL ok = [sel isEqualToString:@"move"]
                      ? [fm moveItemAtPath:path toPath:second error:&error]
                      : [fm copyItemAtPath:path toPath:second error:&error];
        result = ok ? Done(YES) : Failure(error, @"failed");
      }
    } else {
      result = Failure(nil, @"unknown file system method");
    }

    done(result);
  });
  return true;
}

}  // namespace nacre_bridge

@interface NacreFileSystemRegistration : NSObject
@end
@implementation NacreFileSystemRegistration
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "FileSystem";
  def.super_name = nullptr;
  def.constructable = false;
  def.unconstructable_hint = "is created by the runtime, not by new";
  def.properties = {
      {"documents", FileSystem_documents_Get, nullptr, nullptr},
      {"caches", FileSystem_caches_Get, nullptr, nullptr},
      {"applicationSupport", FileSystem_applicationSupport_Get, nullptr, nullptr},
      {"temporary", FileSystem_temporary_Get, nullptr, nullptr},
      {"assets", FileSystem_assets_Get, nullptr, nullptr},
  };
  def.static_properties = {
      {"__default", FileSystem_Static_default_Get, nullptr, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));
}
@end
