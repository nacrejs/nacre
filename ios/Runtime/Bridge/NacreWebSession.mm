// Session: which store a web page's data lives in, and operations on that store: cookies, clearing
// data.
//
// Shaped after Electron's session: one Session object per partition, session.cookies reads and
// writes cookies, session.clearStorageData clears data. Underneath are WKWebsiteDataStore and its
// WKHTTPCookieStore; those two classes are not exposed.
//
// The "partition name -> data store" mapping is also in this file: WebView needs it when creating a
// page, and so does Session; both must get the same one.
//
// This file **does not know NacreRuntime**; events go out through the emit block plugged in at
// startup.
#import "NacreBridge.h"
#import <CommonCrypto/CommonDigest.h>
#import <WebKit/WebKit.h>

static NacreWebContentsEmit g_sessionEmit = nil;

// One per partition. This is what the JS Session wraps
@interface NacreWebSession : NSObject <WKHTTPCookieStoreObserver>
@property(nonatomic, copy) NSString* partition;
@property(nonatomic, strong) WKWebsiteDataStore* store;
// Whether cookie changes are being observed. Observation starts only when cookies gets its first
// listener on the JS side
@property(nonatomic) BOOL observing;
@end

@implementation NacreWebSession

// The system only says "something changed", not which cookie or whether it was added or removed
// (Electron's changed event carries those). Passed on as is: a notification with no data, and JS
// reads again itself
- (void)cookiesDidChangeInCookieStore:(WKHTTPCookieStore*)cookieStore {
  if (g_sessionEmit != nil) g_sessionEmit(self, @"@cookies-changed", nil, nullptr);
}

@end

// Names that may be written in clearStorageData's storages (following Electron) -> system data
// types.
// The name-to-system-constant mapping stays in the native layer. check-api.sh checks this table
// against SessionStorageType in the d.ts.
//   localstorage   includes sessionStorage (they are one kind in Electron too)
//   shadercache    iOS has nothing corresponding. The name is accepted and nothing
//                  is cleared: code carried over from Electron that mentions it
//                  should not get an error
static NSDictionary<NSString*, NSArray<NSString*>*>* SessionStorageTable(void) {
  static NSDictionary<NSString*, NSArray<NSString*>*>* table;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    table = @{
      @"cookies": @[ WKWebsiteDataTypeCookies ],
      @"localstorage": @[ WKWebsiteDataTypeLocalStorage, WKWebsiteDataTypeSessionStorage ],
      @"indexdb": @[ WKWebsiteDataTypeIndexedDBDatabases ],
      @"serviceworkers": @[ WKWebsiteDataTypeServiceWorkerRegistrations ],
      @"cachestorage": @[ WKWebsiteDataTypeFetchCache ],
      @"filesystem": @[ WKWebsiteDataTypeFileSystem ],
      @"shadercache": @[],
    };
  });
  return table;
}

// ---- Partitions ----
//
// The three ways to write partition follow Electron:
//   omitted / empty string   the default store, on disk
//   'persist:name'           on disk, shared by pages with the same name
//   'name'                   in memory only, shared by pages with the same name,
//                            gone when the process exits
//
// On-disk partitions use dataStoreForIdentifier:, which takes a UUID rather than a name. So a fixed
// UUID is **computed** from the name: the same name must give the same UUID on every launch for the
// data to carry over. It cannot be generated randomly and saved, since that would add a mapping
// table to manage ourselves
static NSUUID* UUIDForPartitionName(NSString* name) {
  NSData* data = [[@"nacre.partition:" stringByAppendingString:name]
      dataUsingEncoding:NSUTF8StringEncoding];
  unsigned char digest[CC_SHA256_DIGEST_LENGTH];
  CC_SHA256(data.bytes, (CC_LONG)data.length, digest);
  // The UUID's version and variant bits. Marked as version 5 (name-based)
  digest[6] = (digest[6] & 0x0F) | 0x50;
  digest[8] = (digest[8] & 0x3F) | 0x80;
  return [[NSUUID alloc] initWithUUIDBytes:digest];
}

// What a cookie looks like to JS. Field names follow Electron's Cookie.
//   hostOnly         domain does not start with a dot: sent only to this host, not to subdomains
//   expirationDate   seconds. Cookies without an expiry (session is true) omit this field
//   sameSite         the system only distinguishes three kinds. A cookie with no SameSite
//                    reads the same as None, so Electron's 'unspecified' never appears here
static NSDictionary* CookieForJS(NSHTTPCookie* cookie) {
  NSMutableDictionary* out = [NSMutableDictionary dictionary];
  NSString* domain = cookie.domain ?: @"";
  out[@"name"] = cookie.name ?: @"";
  out[@"value"] = cookie.value ?: @"";
  out[@"domain"] = domain;
  out[@"hostOnly"] = @(![domain hasPrefix:@"."]);
  out[@"path"] = cookie.path ?: @"/";
  out[@"secure"] = @(cookie.isSecure);
  out[@"httpOnly"] = @(cookie.isHTTPOnly);
  out[@"session"] = @(cookie.isSessionOnly || cookie.expiresDate == nil);
  if (!cookie.isSessionOnly && cookie.expiresDate != nil) {
    out[@"expirationDate"] = @(cookie.expiresDate.timeIntervalSince1970);
  }
  NSHTTPCookieStringPolicy policy = cookie.sameSitePolicy;
  out[@"sameSite"] = [policy isEqualToString:NSHTTPCookieSameSiteLax]      ? @"lax"
                     : [policy isEqualToString:NSHTTPCookieSameSiteStrict] ? @"strict"
                                                                           : @"no_restriction";
  return out;
}

static void Settle(NacreAsyncDone done, id json) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  if (json != nil) {
    r.json = json;
  } else {
    r.boolValue = YES;
  }
  done(r);
}

static void Refuse(NacreAsyncDone done, NSString* message) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = @"TypeError";
  r.errorMessage = message;
  done(r);
}

// The cookie JS gave -> NSHTTPCookie. The values were already type-converted and given defaults on
// the JS side; only validation happens here. Returns nil if one cannot be built
static NSHTTPCookie* CookieFromJS(NSDictionary* details) {
  id name = details[@"name"], value = details[@"value"], url = details[@"url"];
  id domain = details[@"domain"], path = details[@"path"];
  if (![name isKindOfClass:NSString.class] || ![value isKindOfClass:NSString.class] ||
      ![url isKindOfClass:NSString.class] || ![path isKindOfClass:NSString.class]) {
    return nil;
  }
  NSURL* origin = [NSURL URLWithString:url];
  if (origin.host.length == 0) return nil;
  NSMutableDictionary* props = [NSMutableDictionary dictionary];
  props[NSHTTPCookieName] = name;
  props[NSHTTPCookieValue] = value;
  props[NSHTTPCookiePath] = path;
  // If domain is given, use it (the JS side has already added the leading dot: it applies to
  // subdomains too); otherwise it belongs only to url's host
  if ([domain isKindOfClass:NSString.class] && [domain length] > 0) {
    props[NSHTTPCookieDomain] = domain;
  } else {
    props[NSHTTPCookieOriginURL] = origin;
  }
  if ([details[@"secure"] isEqual:@YES]) props[NSHTTPCookieSecure] = @"TRUE";
  // Foundation has no constant for this key; the name is the word used in the header
  if ([details[@"httpOnly"] isEqual:@YES]) props[@"HttpOnly"] = @"TRUE";
  id expires = details[@"expirationDate"];
  if ([expires isKindOfClass:NSNumber.class]) {
    NSNumber* seconds = (NSNumber*)expires;
    props[NSHTTPCookieExpires] = [NSDate dateWithTimeIntervalSince1970:seconds.doubleValue];
  }
  id sameSite = details[@"sameSite"];
  if ([sameSite isEqual:@"lax"]) props[NSHTTPCookieSameSitePolicy] = NSHTTPCookieSameSiteLax;
  if ([sameSite isEqual:@"strict"]) props[NSHTTPCookieSameSitePolicy] = NSHTTPCookieSameSiteStrict;
  return [NSHTTPCookie cookieWithProperties:props];
}

// Whether a data record belongs to this host. The system records by domain (regardless of scheme
// and port), and names sometimes carry a leading dot (that is how a cookie's domain is recorded)
static BOOL RecordBelongsToHost(WKWebsiteDataRecord* record, NSString* host) {
  NSString* name = record.displayName ?: @"";
  if ([name hasPrefix:@"."]) name = [name substringFromIndex:1];
  if (name.length == 0) return NO;
  return [host isEqualToString:name] || [host hasSuffix:[@"." stringByAppendingString:name]];
}

namespace nacre_bridge {

void WebSessionSetEmitter(NacreWebContentsEmit emit) { g_sessionEmit = [emit copy]; }

WKWebsiteDataStore* WebStoreForPartition(NSString* partition) {
  if (partition.length == 0) return WKWebsiteDataStore.defaultDataStore;
  if ([partition hasPrefix:@"persist:"]) {
    NSString* name = [partition substringFromIndex:8];
    if (name.length == 0) return WKWebsiteDataStore.defaultDataStore;
    return [WKWebsiteDataStore dataStoreForIdentifier:UUIDForPartitionName(name)];
  }
  // In-memory partitions: the system gives a new one each time, so "shared by name" has to be
  // tracked ourselves. Tracked until the process ends, as long as Electron's in-memory sessions
  // live
  static NSMutableDictionary<NSString*, WKWebsiteDataStore*>* memory;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ memory = [NSMutableDictionary dictionary]; });
  WKWebsiteDataStore* store = memory[partition];
  if (store == nil) {
    store = WKWebsiteDataStore.nonPersistentDataStore;
    memory[partition] = store;
  }
  return store;
}

static void Session_Static_fromPartition(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* partition = NSStringFromUtf16(u16);
  static NSMutableDictionary<NSString*, NacreWebSession*>* sessions;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ sessions = [NSMutableDictionary dictionary]; });
  NacreWebSession* session = sessions[partition];
  if (session == nil) {
    session = [NacreWebSession new];
    session.partition = partition;
    session.store = WebStoreForPartition(partition);
    sessions[partition] = session;
  }
  call.ReturnNative({NacreKeep(session), "Session"});
}

static void Session_isPersistent(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("isPersistent: Illegal invocation"); return; }
  NacreWebSession* session = (__bridge NacreWebSession*)raw;
  call.ReturnBool(session.store.isPersistent);
}

static void Session_observeCookies(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("observeCookies: Illegal invocation"); return; }
  NacreWebSession* session = (__bridge NacreWebSession*)raw;
  bool on = false;
  if (!call.AsBool(0, &on)) return;
  if (on != session.observing) {
    session.observing = on;
    if (on) {
      [session.store.httpCookieStore addObserver:session];
    } else {
      [session.store.httpCookieStore removeObserver:session];
    }
  }
  call.ReturnUndefined();
}

bool WebSessionCallAsync(id object, const std::string& name, const std::string& argsJSON,
                         const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:NacreWebSession.class]) return false;
  NacreWebSession* session = (NacreWebSession*)object;
  WKWebsiteDataStore* store = session.store;
  WKHTTPCookieStore* jar = store.httpCookieStore;
  id decoded = DecodeJSON(argsJSON);
  NSArray* values = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  id first = values.count > 0 ? values[0] : nil;

  // Read them all. The system has only this way of reading; filtering by url / name and the like is
  // JS's job
  if (name == "cookiesGet") {
    [jar getAllCookies:^(NSArray<NSHTTPCookie*>* cookies) {
      NSMutableArray* out = [NSMutableArray arrayWithCapacity:cookies.count];
      for (NSHTTPCookie* cookie in cookies) [out addObject:CookieForJS(cookie)];
      Settle(done, out);
    }];
    return true;
  }

  if (name == "cookiesSet") {
    NSHTTPCookie* cookie =
        [first isKindOfClass:NSDictionary.class] ? CookieFromJS(first) : nil;
    if (cookie == nil) {
      Refuse(done, @"cookies.set: these details do not make a valid cookie");
      return true;
    }
    [jar setCookie:cookie completionHandler:^{ Settle(done, nil); }];
    return true;
  }

  // Delete. The argument is a list of { name, domain, path }; only cookies matching all three are
  // deleted, since that is a cookie's identity
  if (name == "cookiesDelete") {
    NSArray* targets = [first isKindOfClass:NSArray.class] ? first : @[];
    [jar getAllCookies:^(NSArray<NSHTTPCookie*>* cookies) {
      dispatch_group_t group = dispatch_group_create();
      for (NSHTTPCookie* cookie in cookies) {
        for (id target in targets) {
          if (![target isKindOfClass:NSDictionary.class]) continue;
          if ([cookie.name isEqual:target[@"name"]] && [cookie.domain isEqual:target[@"domain"]] &&
              [cookie.path isEqual:target[@"path"]]) {
            dispatch_group_enter(group);
            [jar deleteCookie:cookie completionHandler:^{ dispatch_group_leave(group); }];
            break;
          }
        }
      }
      dispatch_group_notify(group, dispatch_get_main_queue(), ^{ Settle(done, nil); });
    }];
    return true;
  }

  // clearStorageData(storages, host). Both may be null:
  //   storages null   all types, including the HTTP cache
  //   host null       the whole partition; if given, only records belonging to this
  //                   host are cleared
  if (name == "clearData") {
    NSSet<NSString*>* types = nil;
    if ([first isKindOfClass:NSArray.class]) {
      NSMutableSet<NSString*>* chosen = [NSMutableSet set];
      for (id storage in (NSArray*)first) {
        NSArray<NSString*>* mapped =
            [storage isKindOfClass:NSString.class] ? SessionStorageTable()[storage] : nil;
        if (mapped == nil) {
          NSArray* names =
              [SessionStorageTable().allKeys sortedArrayUsingSelector:@selector(compare:)];
          Refuse(done, @(EnumError(@"clearStorageData storages", storage,
                                   [names componentsJoinedByString:@" / "])
                             .c_str()));
          return true;
        }
        [chosen addObjectsFromArray:mapped];
      }
      types = chosen;
    } else {
      types = WKWebsiteDataStore.allWebsiteDataTypes;
    }
    if (types.count == 0) {   // only names with no counterpart, like shadercache, were given
      Settle(done, nil);
      return true;
    }
    id host = values.count > 1 ? values[1] : nil;
    if (![host isKindOfClass:NSString.class]) {
      [store removeDataOfTypes:types
                 modifiedSince:NSDate.distantPast
             completionHandler:^{ Settle(done, nil); }];
      return true;
    }
    [store fetchDataRecordsOfTypes:types
                 completionHandler:^(NSArray<WKWebsiteDataRecord*>* records) {
                   NSMutableArray<WKWebsiteDataRecord*>* matching = [NSMutableArray array];
                   for (WKWebsiteDataRecord* record in records) {
                     if (RecordBelongsToHost(record, host)) [matching addObject:record];
                   }
                   [store removeDataOfTypes:types
                             forDataRecords:matching
                          completionHandler:^{ Settle(done, nil); }];
                 }];
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

@interface NacreWebSessionDomain : NSObject
@end
@implementation NacreWebSessionDomain
+ (void)load {
  using namespace nacre_bridge;
  nacre::NativeClassDef def;
  def.name = "Session";
  def.super_name = nullptr;
  def.constructable = false;
  def.unconstructable_hint = "is created by the runtime, not by new";
  def.methods = {
      {"isPersistent", Session_isPersistent, nullptr},
      {"__observeCookies", Session_observeCookies, nullptr},
  };
  def.static_methods = {
      {"__fromPartition", Session_Static_fromPartition, nullptr},
  };
  NacreRegisterNativeClass(std::move(def));

  NacreDomain d;
  d.name = "web-session";
  d.classes = {NacreWebSession.class};
  d.callAsync = WebSessionCallAsync;
  NacreRegisterDomain(d);
}
@end
