// Keychain: secure storage for tokens and passwords.
//
// The difference from storage and the file system: **security semantics are part of the API**.
// When stored items can be read and whether they survive a move to a new device is decided by
// accessible, and this attribute can't be changed once stored.
//
// All Promises. Keychain reads and writes go over XPC to securityd, interprocess communication
// rather than memory access, and they block while the device is locked, while JS is on the main
// thread.
// Uses only the header meant for capability packages and doesn't touch the core's internal header
// NacreBridge.h: this file isn't in the core; it is compiled into a different framework.
#import <Nacre/NacreExtension.h>

#import <Foundation/Foundation.h>
#import <Security/Security.h>

// The carrier for Keychain. iOS has no such thing as a "keychain object"; SecItem* is a set of C
// functions, so we provide a singleton as the native pointer in the wrapper table.
//
// This interface is declared here rather than in the shared NacreBridge.h: only this file uses
// it, and the core shouldn't know about Keychain, or this capability could never be split out.
@interface NacreKeychain : NSObject
@property(class, readonly) NacreKeychain* shared;
@end

@implementation NacreKeychain
+ (NacreKeychain*)shared {
  static NacreKeychain* shared;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ shared = [NacreKeychain new]; });
  return shared;
}
@end

namespace nacre_bridge {

// Keychain access levels. The order is the values in NACRE_ENUM_MAP below; don't reorder.
typedef NS_ENUM(NSInteger, NacreKeychainAccessible) {
  NacreKeychainAccessibleWhenUnlocked = 0,
  NacreKeychainAccessibleWhenUnlockedThisDeviceOnly,
  NacreKeychainAccessibleAfterFirstUnlock,
  NacreKeychainAccessibleAfterFirstUnlockThisDeviceOnly,
  NacreKeychainAccessibleWhenPasscodeSetThisDeviceOnly,
};

// On the native side the five are CFStringRef constants, while NACRE_ENUM_MAP values must be
// numbers, so they are mapped to ordinals here, and AccessibleConstant below turns the ordinal
// back into the constant.
//
// kSecAttrAccessibleAlways and AlwaysThisDeviceOnly are **not exposed**: API_DEPRECATED since
// iOS 12, and the header says "Use an accessibility level that provides
// some user protection".
//
// This table lives here rather than in NacreEnumsScene.mm (alongside modal and navigation)
// because only this file uses it. Enums have no "registration": NACRE_ENUM_MAP defines the three
// functions directly, and defining them before use in the same file is enough, with no separate
// NACRE_ENUM_DECL needed.
NACRE_ENUM_MAP(KeychainAccessible, NacreKeychainAccessible,
               @"whenUnlocked": @(NacreKeychainAccessibleWhenUnlocked),
               @"whenUnlockedThisDeviceOnly":
                   @(NacreKeychainAccessibleWhenUnlockedThisDeviceOnly),
               @"afterFirstUnlock": @(NacreKeychainAccessibleAfterFirstUnlock),
               @"afterFirstUnlockThisDeviceOnly":
                   @(NacreKeychainAccessibleAfterFirstUnlockThisDeviceOnly),
               @"whenPasscodeSetThisDeviceOnly":
                   @(NacreKeychainAccessibleWhenPasscodeSetThisDeviceOnly))

namespace {

dispatch_queue_t KeychainQueue() {
  static dispatch_queue_t queue;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    queue = dispatch_queue_create("com.nacre.keychain",
                                  dispatch_queue_attr_make_with_qos_class(
                                      DISPATCH_QUEUE_SERIAL, QOS_CLASS_USER_INITIATED, 0));
  });
  return queue;
}

// ordinal -> CFStringRef. The order corresponds one to one with NacreKeychainAccessible
CFStringRef AccessibleConstant(NacreKeychainAccessible value) {
  switch (value) {
    case NacreKeychainAccessibleWhenUnlocked:
      return kSecAttrAccessibleWhenUnlocked;
    case NacreKeychainAccessibleWhenUnlockedThisDeviceOnly:
      return kSecAttrAccessibleWhenUnlockedThisDeviceOnly;
    case NacreKeychainAccessibleAfterFirstUnlock:
      return kSecAttrAccessibleAfterFirstUnlock;
    case NacreKeychainAccessibleAfterFirstUnlockThisDeviceOnly:
      return kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly;
    case NacreKeychainAccessibleWhenPasscodeSetThisDeviceOnly:
      return kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly;
  }
  return kSecAttrAccessibleWhenUnlockedThisDeviceOnly;
}

// Items are grouped by bundle id, isolated from other apps
NSString* ServiceName() {
  NSString* bundleId = NSBundle.mainBundle.bundleIdentifier;
  return bundleId.length ? bundleId : @"com.nacre.app";
}

// OSStatus -> a set of names. Borrows the DOMException style, consistent with file I/O:
// the upper layer gets a usable category, and the lower layer passes the code through as an
// escape hatch.
NSString* KeychainErrorName(OSStatus status) {
  switch (status) {
    case errSecInteractionNotAllowed:   // Device is locked
    case errSecAuthFailed:
      return @"NotAllowedError";
    case errSecMissingEntitlement:
      return @"SecurityError";
    case errSecParam:   // Bad arguments: TypeError, per the rule
      return @"TypeError";
    case errSecDuplicateItem:
      return @"InvalidModificationError";
    default:
      return @"OperationError";
  }
}

NacreAsyncResult* Failure(OSStatus status, NSString* what) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = KeychainErrorName(status);
  NSString* detail = (__bridge_transfer NSString*)SecCopyErrorMessageString(status, NULL);
  r.errorMessage = detail.length
                       ? [NSString stringWithFormat:@"%@: %@", what, detail]
                       : [NSString stringWithFormat:@"%@ failed (OSStatus %d)", what,
                                                    (int)status];
  r.errorCode = status;
  r.errorDomain = @"NSOSStatusErrorDomain";
  return r;
}

NacreAsyncResult* DoneBool(BOOL value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.boolValue = value;
  return r;
}

NacreAsyncResult* DoneJSON(id value) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.json = value ?: NSNull.null;
  return r;
}

NSMutableDictionary* BaseQuery(NSString* account) {
  NSMutableDictionary* query = [@{
    (__bridge id)kSecClass: (__bridge id)kSecClassGenericPassword,
    (__bridge id)kSecAttrService: ServiceName(),
  } mutableCopy];
  if (account) query[(__bridge id)kSecAttrAccount] = account;
  return query;
}

// Write: try update first, add if missing. errSecDuplicateItem is invisible to the caller.
// Writing an existing key also changes its access level to this write's (the default if not
// given): the update includes the access level, not only the content, so the old one doesn't stay
NacreAsyncResult* WriteItem(NSString* account, NSData* data,
                            NacreKeychainAccessible accessible) {
  NSMutableDictionary* query = BaseQuery(account);
  NSDictionary* changes = @{
    (__bridge id)kSecValueData: data,
    (__bridge id)kSecAttrAccessible: (__bridge id)AccessibleConstant(accessible),
  };
  OSStatus status = SecItemUpdate((__bridge CFDictionaryRef)query,
                                  (__bridge CFDictionaryRef)changes);
  if (status == errSecItemNotFound) {
    query[(__bridge id)kSecValueData] = data;
    query[(__bridge id)kSecAttrAccessible] = (__bridge id)AccessibleConstant(accessible);
    status = SecItemAdd((__bridge CFDictionaryRef)query, NULL);
  }
  return status == errSecSuccess ? DoneBool(YES) : Failure(status, @"set");
}

// Read. A missing item isn't an error: null, consistent with storage.get
NSData* ReadItem(NSString* account, OSStatus* statusOut) {
  NSMutableDictionary* query = BaseQuery(account);
  query[(__bridge id)kSecReturnData] = @YES;
  query[(__bridge id)kSecMatchLimit] = (__bridge id)kSecMatchLimitOne;
  CFTypeRef found = NULL;
  *statusOut = SecItemCopyMatching((__bridge CFDictionaryRef)query, &found);
  return *statusOut == errSecSuccess ? (__bridge_transfer NSData*)found : nil;
}

}  // namespace

static void Keychain_Static_default_Get(nacre::NativeCall& call, void*) {
  call.ReturnOwnedNative("default", {NacreKeep(NacreKeychain.shared), "Keychain"});
}

bool KeychainCallAsync(id object, const std::string& name, const std::string& argsJSON,
                       const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:NacreKeychain.class]) return false;
  NSString* sel = @(name.c_str());
  id decoded = DecodeJSON(argsJSON);
  NSArray* args = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  NSString* key = args.count > 0 && [args[0] isKindOfClass:NSString.class]
                      ? (NSString*)args[0] : nil;
  NSString* text = args.count > 1 && [args[1] isKindOfClass:NSString.class]
                       ? (NSString*)args[1] : nil;
  NSString* accessibleName = args.count > 2 && [args[2] isKindOfClass:NSString.class]
                                 ? (NSString*)args[2] : nil;
  id blobArg = argPtrs.size() > 1 ? (__bridge id)argPtrs[1] : nil;
  NSData* blobData = [blobArg isKindOfClass:NacreBlob.class] ? ((NacreBlob*)blobArg).data : nil;

  // Validate the enum before going to the background queue: an unrecognized value fills the error
  // on the spot, consistent with elsewhere
  NacreKeychainAccessible accessible = NacreKeychainAccessibleWhenUnlockedThisDeviceOnly;
  if (accessibleName != nil && !KeychainAccessibleFromName(accessibleName, &accessible)) {
    NacreAsyncResult* r = [NacreAsyncResult new];
    r.isError = YES;
    r.errorName = @"TypeError";   // Wrong options are a TypeError, per the rule
    // EnumError gives a std::string; an NSString is needed here
    r.errorMessage = @(EnumError(@"accessible", accessibleName,
                                 NamesForKeychainAccessible()).c_str());
    r.errorCode = 0;
    r.errorDomain = @"";
    done(r);
    return true;
  }

  dispatch_async(KeychainQueue(), ^{
    NacreAsyncResult* result = nil;
    OSStatus status = errSecSuccess;

    if ([sel isEqualToString:@"get"]) {
      NSData* data = ReadItem(key, &status);
      if (data) {
        // Stored as UTF-8 bytes. Decoding UTF-8, the system strips one leading U+FEFF, so count the
        // leading ones ourselves and add them back after decoding, so what is read matches what was stored
        NSUInteger marks = 0;
        const uint8_t* bytes = (const uint8_t*)data.bytes;
        while (data.length >= (marks + 1) * 3 && bytes[marks * 3] == 0xEF &&
               bytes[marks * 3 + 1] == 0xBB && bytes[marks * 3 + 2] == 0xBF) {
          marks++;
        }
        NSData* rest = marks == 0 ? data : [data subdataWithRange:NSMakeRange(marks * 3, data.length - marks * 3)];
        NSString* value = [[NSString alloc] initWithData:rest encoding:NSUTF8StringEncoding];
        for (NSUInteger i = 0; i < marks && value != nil; i++) {
          value = [@"\uFEFF" stringByAppendingString:value];
        }
        result = DoneJSON(value ?: NSNull.null);
      } else {
        result = status == errSecItemNotFound ? DoneJSON(NSNull.null)
                                              : Failure(status, @"get");
      }
    } else if ([sel isEqualToString:@"getBytes"]) {
      NSData* data = ReadItem(key, &status);
      if (data) {
        result = [NacreAsyncResult new];
        result.bytes = data;
      } else if (status == errSecItemNotFound) {
        result = DoneJSON(NSNull.null);   // The JS side turns null into null
      } else {
        result = Failure(status, @"getBytes");
      }
    } else if ([sel isEqualToString:@"set"]) {
      NSData* data = [(text ?: @"") dataUsingEncoding:NSUTF8StringEncoding];
      result = WriteItem(key, data, accessible);
    } else if ([sel isEqualToString:@"setBytes"]) {
      result = blobData ? WriteItem(key, blobData, accessible)
                        : Failure(errSecParam, @"setBytes");
    } else if ([sel isEqualToString:@"remove"]) {
      status = SecItemDelete((__bridge CFDictionaryRef)BaseQuery(key));
      // Succeeds even if it didn't exist, consistent with storage.remove
      result = (status == errSecSuccess || status == errSecItemNotFound)
                   ? DoneBool(YES) : Failure(status, @"remove");
    } else if ([sel isEqualToString:@"has"]) {
      NSMutableDictionary* query = BaseQuery(key);
      query[(__bridge id)kSecMatchLimit] = (__bridge id)kSecMatchLimitOne;
      status = SecItemCopyMatching((__bridge CFDictionaryRef)query, NULL);
      result = status == errSecSuccess    ? DoneBool(YES)
               : status == errSecItemNotFound ? DoneBool(NO)
                                              : Failure(status, @"has");
    } else if ([sel isEqualToString:@"keys"]) {
      NSMutableDictionary* query = BaseQuery(nil);
      query[(__bridge id)kSecMatchLimit] = (__bridge id)kSecMatchLimitAll;
      query[(__bridge id)kSecReturnAttributes] = @YES;
      CFTypeRef found = NULL;
      status = SecItemCopyMatching((__bridge CFDictionaryRef)query, &found);
      if (status == errSecItemNotFound) {
        result = DoneJSON(@[]);
      } else if (status == errSecSuccess) {
        NSArray* items = (__bridge_transfer NSArray*)found;
        NSMutableArray<NSString*>* names = [NSMutableArray array];
        for (NSDictionary* item in items) {
          id account = item[(__bridge id)kSecAttrAccount];
          if ([account isKindOfClass:NSString.class]) [names addObject:account];
        }
        result = DoneJSON(names);
      } else {
        result = Failure(status, @"keys");
      }
    } else if ([sel isEqualToString:@"clear"]) {
      status = SecItemDelete((__bridge CFDictionaryRef)BaseQuery(nil));
      result = (status == errSecSuccess || status == errSecItemNotFound)
                   ? DoneBool(YES) : Failure(status, @"clear");
    } else {
      result = Failure(errSecParam, @"unknown keychain method");
    }

    done(result);
  });
  return true;
}

}  // namespace nacre_bridge

// Registers these two channels with the core.
//
// +load is called automatically when the class is loaded: it is always reached once the framework
// is embedded, with no code needed in the host. This follows the delivery model: the host shell
// is designed never to need changes.
//
// It sits at the end of the file because +load takes the addresses of these two functions, which
// must be defined first. Every split-out capability has this same shape.
@interface NacreKeychainRegistration : NSObject
@end

@implementation NacreKeychainRegistration
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "Keychain";
  def.super_name = nullptr;
  def.constructable = false;
  def.unconstructable_hint = "is created by the runtime, not by new";
  def.static_properties = {
      {"__default", Keychain_Static_default_Get, nullptr, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));

  NacreRegisterAsyncMethodHandler(KeychainCallAsync);
  NacreRegisterBuiltinParts(self);
}
@end
