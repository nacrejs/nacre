// Native WebKit data storage and cookies:
//   - NSHTTPCookie (constructor + expiresDate / sameSitePolicy on top of NacreWebGen.mm)
//   - WKWebsiteDataStore (defaultDataStore, nonPersistentDataStore, dataStoreForIdentifier,
//     allWebsiteDataTypes, identifier, removeDataOfTypes)
//   - WKHTTPCookieStore (getAllCookies, setCookie, deleteCookie + 'change' observer)
#import "NacreBridge.h"
#import <WebKit/WebKit.h>

#import <cmath>
#import <objc/runtime.h>

static const void* kNacreCookieObserverKey = &kNacreCookieObserverKey;

@interface NacreWebCookieObserver : NSObject <WKHTTPCookieStoreObserver>
@property(nonatomic, weak) WKHTTPCookieStore* store;
@property(nonatomic) BOOL subscribed;
@end

@implementation NacreWebCookieObserver

- (void)cookiesDidChangeInCookieStore:(WKHTTPCookieStore*)cookieStore {
  WKHTTPCookieStore* target = self.store ?: cookieStore;
  if (!self.subscribed || target == nil) return;
  nacre_bridge::NacreEmitEvent(target, "WKHTTPCookieStore", @"change");
}

- (void)dealloc {
  WKHTTPCookieStore* s = self.store;
  if (self.subscribed && s != nil) {
    [s removeObserver:self];
  }
}

@end

// One-shot parcel store for returning NSArray<NSHTTPCookie*> from async getAllCookies.
static NSMutableDictionary<NSNumber*, NSArray<NSHTTPCookie*>*>* CookieParcels(void) {
  static NSMutableDictionary<NSNumber*, NSArray<NSHTTPCookie*>*>* parcels;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ parcels = [NSMutableDictionary dictionary]; });
  return parcels;
}

static NSInteger DepositCookieParcel(NSArray<NSHTTPCookie*>* cookies) {
  static NSInteger nextId = 0;
  nextId += 1;
  CookieParcels()[@(nextId)] = cookies ?: @[];
  return nextId;
}

static NSArray<NSHTTPCookie*>* TakeCookieParcel(NSInteger token) {
  NSNumber* key = @(token);
  NSArray<NSHTTPCookie*>* items = CookieParcels()[key];
  if (items != nil) [CookieParcels() removeObjectForKey:key];
  return items ?: @[];
}

namespace nacre_bridge {

void NacreWeb_NSHTTPCookie_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1 || !call.IsObjectValue(call.Arg(0))) {
    call.ThrowTypeError("NSHTTPCookie: properties must be an object");
    return;
  }
  nacre::JsValue obj = call.Arg(0);
  std::string name;
  if (!call.ReadStringField(obj, "name", &name)) return;
  std::string value;
  if (!call.ReadStringField(obj, "value", &value)) return;

  NSMutableDictionary<NSHTTPCookiePropertyKey, id>* props = [NSMutableDictionary dictionary];
  props[NSHTTPCookieName] = [NSString stringWithUTF8String:name.c_str()] ?: @"";
  props[NSHTTPCookieValue] = [NSString stringWithUTF8String:value.c_str()] ?: @"";

  nacre::JsValue domainVal = call.Field(obj, "domain");
  if (!call.IsNullOrUndefined(0) && call.IsStringValue(domainVal)) {
    std::string domain;
    if (!call.ReadStringField(obj, "domain", &domain)) return;
    props[NSHTTPCookieDomain] = [NSString stringWithUTF8String:domain.c_str()] ?: @"";
  }

  nacre::JsValue pathVal = call.Field(obj, "path");
  if (call.IsStringValue(pathVal)) {
    std::string path;
    if (!call.ReadStringField(obj, "path", &path)) return;
    props[NSHTTPCookiePath] = [NSString stringWithUTF8String:path.c_str()] ?: @"/";
  } else {
    props[NSHTTPCookiePath] = @"/";
  }

  nacre::JsValue originVal = call.Field(obj, "originURL");
  if (call.IsStringValue(originVal)) {
    std::u16string u16;
    if (!call.AsUtf16Value(originVal, &u16)) return;
    NSString* originStr = NSStringFromUtf16(u16);
    NSURL* u = [NSURL URLWithString:originStr encodingInvalidCharacters:NO];
    if (u == nil) {
      call.ThrowTypeError("NSHTTPCookie: originURL is not a valid URL");
      return;
    }
    props[NSHTTPCookieOriginURL] = u;
  }

  nacre::JsValue secureVal = call.Field(obj, "secure");
  if (call.IsBoolValue(secureVal)) {
    bool sec = false;
    if (!call.ReadBoolField(obj, "secure", false, &sec)) return;
    if (sec) props[NSHTTPCookieSecure] = @"TRUE";
  }

  // Converted to ms timestamp by the 14-web.js wrapper when Date was provided.
  nacre::JsValue expiresMsVal = call.Field(obj, "__expiresMs");
  if (call.IsNumberValue(expiresMsVal)) {
    double ms = 0.0;
    if (!call.ReadDoubleField(obj, "__expiresMs", "expiresDate", &ms)) return;
    if (!std::isfinite(ms)) {
      call.ThrowTypeError("NSHTTPCookie: expiresDate must be a valid Date");
      return;
    }
    props[NSHTTPCookieExpires] = [NSDate dateWithTimeIntervalSince1970:ms / 1000.0];
  }

  nacre::JsValue sameSiteVal = call.Field(obj, "sameSitePolicy");
  if (call.IsStringValue(sameSiteVal)) {
    std::string policy;
    if (!call.ReadStringField(obj, "sameSitePolicy", &policy)) return;
    if (policy == "strict") {
      props[NSHTTPCookieSameSitePolicy] = NSHTTPCookieSameSiteStrict;
    } else if (policy == "lax") {
      props[NSHTTPCookieSameSitePolicy] = NSHTTPCookieSameSiteLax;
    } else {
      call.ThrowTypeError("NSHTTPCookie: sameSitePolicy must be 'strict' or 'lax'");
      return;
    }
  }

  NSHTTPCookie* cookie = [NSHTTPCookie cookieWithProperties:props];
  if (cookie == nil) {
    call.ThrowTypeError("NSHTTPCookie: invalid cookie properties");
    return;
  }
  call.BindSelf({NacreKeep(cookie), "NSHTTPCookie"});
}

static void WebNSHTTPCookie_expiresDate_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "expiresDate");
  if (!raw) return;
  NSDate* d = ((__bridge NSHTTPCookie*)raw).expiresDate;
  if (d == nil) call.ReturnNull();
  else call.ReturnDateMs(d.timeIntervalSince1970 * 1000.0);
}

static void WebNSHTTPCookie_sameSitePolicy_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "sameSitePolicy");
  if (!raw) return;
  NSHTTPCookieStringPolicy policy = ((__bridge NSHTTPCookie*)raw).sameSitePolicy;
  if ([policy isEqualToString:NSHTTPCookieSameSiteStrict]) {
    call.ReturnString("strict");
  } else if ([policy isEqualToString:NSHTTPCookieSameSiteLax]) {
    call.ReturnString("lax");
  } else {
    call.ReturnNull();
  }
}

static void WebWKWebsiteDataStore_defaultDataStore_Get(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep(WKWebsiteDataStore.defaultDataStore), "WKWebsiteDataStore"});
}

static void WebWKWebsiteDataStore_nonPersistentDataStore(nacre::NativeCall& call, void*) {
  call.ReturnNative({NacreKeep([WKWebsiteDataStore nonPersistentDataStore]), "WKWebsiteDataStore"});
}

static void WebWKWebsiteDataStore_dataStoreForIdentifier(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* s = NSStringFromUtf16(u16);
  NSUUID* uuid = s.length > 0 ? [[NSUUID alloc] initWithUUIDString:s] : nil;
  if (uuid == nil) {
    call.ThrowTypeError("dataStoreForIdentifier: identifier must be a valid UUID string");
    return;
  }
  WKWebsiteDataStore* store = [WKWebsiteDataStore dataStoreForIdentifier:uuid];
  call.ReturnNative({NacreKeep(store), "WKWebsiteDataStore"});
}

static void WebWKWebsiteDataStore_allWebsiteDataTypes(nacre::NativeCall& call, void*) {
  NSSet<NSString*>* all = [WKWebsiteDataStore allWebsiteDataTypes];
  std::vector<std::string> out;
  out.reserve(all.count);
  for (NSString* t in all) out.push_back(NacreUTF8(t));
  call.ReturnStringArray(out);
}

static void WebWKWebsiteDataStore_identifier_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "identifier");
  if (!raw) return;
  NSUUID* uuid = ((__bridge WKWebsiteDataStore*)raw).identifier;
  if (uuid == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(uuid.UUIDString));
}

static void WebWKHTTPCookieStore_takeCookies(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__takeCookies");
  if (!raw) return;
  int64_t token = 0;
  if (!call.AsInt64(0, "__takeCookies", &token)) return;
  NSArray<NSHTTPCookie*>* cookies = TakeCookieParcel(static_cast<NSInteger>(token));
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(cookies.count);
  for (NSHTTPCookie* c in cookies) refs.push_back({NacreKeep(c), "NSHTTPCookie"});
  call.ReturnNativeArray(refs);
}

static bool WebSessionCallAsync(id object, const std::string& name, const std::string& argsJSON,
                                const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if ([object isKindOfClass:WKHTTPCookieStore.class]) {
    WKHTTPCookieStore* store = (WKHTTPCookieStore*)object;
    if (name == "getAllCookies") {
      [store getAllCookies:^(NSArray<NSHTTPCookie*>* cookies) {
        NacreAsyncResult* r = [NacreAsyncResult new];
        r.json = @(DepositCookieParcel(cookies));
        done(r);
      }];
      return true;
    }
    if (name == "setCookie") {
      id cookieObj = !argPtrs.empty() ? (__bridge id)argPtrs[0] : nil;
      if (![cookieObj isKindOfClass:NSHTTPCookie.class]) {
        NacreAsyncResult* r = [NacreAsyncResult new];
        r.isError = YES;
        r.errorName = @"TypeError";
        r.errorMessage = @"setCookie: cookie must be an NSHTTPCookie";
        done(r);
        return true;
      }
      [store setCookie:(NSHTTPCookie*)cookieObj
          completionHandler:^{
            NacreAsyncResult* r = [NacreAsyncResult new];
            r.boolValue = YES;
            done(r);
          }];
      return true;
    }
    if (name == "deleteCookie") {
      id cookieObj = !argPtrs.empty() ? (__bridge id)argPtrs[0] : nil;
      if (![cookieObj isKindOfClass:NSHTTPCookie.class]) {
        NacreAsyncResult* r = [NacreAsyncResult new];
        r.isError = YES;
        r.errorName = @"TypeError";
        r.errorMessage = @"deleteCookie: cookie must be an NSHTTPCookie";
        done(r);
        return true;
      }
      [store deleteCookie:(NSHTTPCookie*)cookieObj
          completionHandler:^{
            NacreAsyncResult* r = [NacreAsyncResult new];
            r.boolValue = YES;
            done(r);
          }];
      return true;
    }
    return false;
  }

  if ([object isKindOfClass:WKWebsiteDataStore.class]) {
    WKWebsiteDataStore* store = (WKWebsiteDataStore*)object;
    if (name == "removeDataOfTypes") {
      NSArray* args = DecodeJSON(argsJSON);
      id typesArg = [args isKindOfClass:NSArray.class] && args.count > 0 ? args[0] : nil;
      id msArg = [args isKindOfClass:NSArray.class] && args.count > 1 ? args[1] : nil;
      if (![typesArg isKindOfClass:NSArray.class]) {
        NacreAsyncResult* r = [NacreAsyncResult new];
        r.isError = YES;
        r.errorName = @"TypeError";
        r.errorMessage = @"removeDataOfTypes: dataTypes must be an array of strings";
        done(r);
        return true;
      }
      NSMutableSet<NSString*>* types = [NSMutableSet set];
      for (id item in (NSArray*)typesArg) {
        if ([item isKindOfClass:NSString.class]) [types addObject:item];
      }
      NSDate* since = [msArg isKindOfClass:NSNumber.class]
                          ? [NSDate dateWithTimeIntervalSince1970:[msArg doubleValue] / 1000.0]
                          : [NSDate dateWithTimeIntervalSince1970:0];
      [store removeDataOfTypes:types
                 modifiedSince:since
             completionHandler:^{
               NacreAsyncResult* r = [NacreAsyncResult new];
               r.boolValue = YES;
               done(r);
             }];
      return true;
    }
    return false;
  }

  return false;
}

static NacreSubscribed WebSessionSubscribe(id object, NSString* type, BOOL on,
                                           std::string* error) {
  (void)error;
  if (![object isKindOfClass:WKHTTPCookieStore.class]) return false;
  if (![type isEqualToString:@"change"]) return NacreSubscribed::UnknownEvent;
  WKHTTPCookieStore* store = (WKHTTPCookieStore*)object;
  NacreWebCookieObserver* observer = objc_getAssociatedObject(store, kNacreCookieObserverKey);
  if (on) {
    if (observer == nil) {
      observer = [NacreWebCookieObserver new];
      observer.store = store;
      objc_setAssociatedObject(store, kNacreCookieObserverKey, observer,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    if (!observer.subscribed) {
      observer.subscribed = YES;
      [store addObserver:observer];
    }
  } else if (observer != nil && observer.subscribed) {
    observer.subscribed = NO;
    [store removeObserver:observer];
  }
  return true;
}

}  // namespace nacre_bridge

@interface NacreWebSessionRegistration : NSObject
@end
@implementation NacreWebSessionRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSHTTPCookie",
      {
          {"expiresDate", WebNSHTTPCookie_expiresDate_Get, nullptr, nullptr},
          {"sameSitePolicy", WebNSHTTPCookie_sameSitePolicy_Get, nullptr, nullptr},
      },
      {});
  NacreExtendNativeClass(
      "WKWebsiteDataStore",
      {
          {"identifier", WebWKWebsiteDataStore_identifier_Get, nullptr, nullptr},
      },
      {},
      {
          {"defaultDataStore", WebWKWebsiteDataStore_defaultDataStore_Get, nullptr, nullptr},
      },
      {
          {"nonPersistentDataStore", WebWKWebsiteDataStore_nonPersistentDataStore, nullptr},
          {"dataStoreForIdentifier", WebWKWebsiteDataStore_dataStoreForIdentifier, nullptr},
          {"allWebsiteDataTypes", WebWKWebsiteDataStore_allWebsiteDataTypes, nullptr},
      });
  NacreExtendNativeClass(
      "WKHTTPCookieStore",
      {},
      {
          {"__takeCookies", WebWKHTTPCookieStore_takeCookies, nullptr},
      });

  NacreDomain d;
  d.name = "web_session";
  d.classes = {WKHTTPCookieStore.class, WKWebsiteDataStore.class};
  d.callAsync = WebSessionCallAsync;
  d.subscribe = WebSessionSubscribe;
  NacreRegisterDomain(d);
}
@end
