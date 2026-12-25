// Native WebKit handwritten bridge on top of NacreWebGen.mm:
//   - WKUserScript custom constructor
//   - WKUserContentController (userScripts, addUserScript, script message handlers, 'scriptmessage')
//   - WKWebView custom constructor, URL, loadRequest/loadFileURL/loadHTMLString, history/reload,
//     navigation/UI delegates, title KVO, and evaluateJavaScript
#import "NacreBridge.h"
#import <WebKit/WebKit.h>

#import <objc/runtime.h>

namespace nacre_bridge {
NACRE_ENUM_MAP(WebNavigationType, NSInteger,
               @"linkActivated": @(WKNavigationTypeLinkActivated),
               @"formSubmitted": @(WKNavigationTypeFormSubmitted),
               @"backForward": @(WKNavigationTypeBackForward),
               @"reload": @(WKNavigationTypeReload),
               @"formResubmitted": @(WKNavigationTypeFormResubmitted),
               @"other": @(WKNavigationTypeOther))

static bool WebWKUserScriptInjectionTimeFromStr(const std::string& name,
                                                WKUserScriptInjectionTime* out) {
  if (name == "atDocumentStart") { *out = WKUserScriptInjectionTimeAtDocumentStart; return true; }
  if (name == "atDocumentEnd") { *out = WKUserScriptInjectionTimeAtDocumentEnd; return true; }
  return false;
}
}  // namespace nacre_bridge

static const void* kNacreWebProxyKey = &kNacreWebProxyKey;
static const void* kNacreWebScriptRelayKey = &kNacreWebScriptRelayKey;
static const void* kNacreWebHandlerNamesKey = &kNacreWebHandlerNamesKey;
static void* kNacreWebTitleKVO = &kNacreWebTitleKVO;

// Parcel store for handing WKWebView* across @scriptmessage events.
static NSMutableDictionary<NSNumber*, WKWebView*>* ScriptWebViewParcels(void) {
  static NSMutableDictionary<NSNumber*, WKWebView*>* parcels;
  static dispatch_once_t once;
  dispatch_once(&once, ^{ parcels = [NSMutableDictionary dictionary]; });
  return parcels;
}

static NSInteger DepositScriptWebView(WKWebView* _Nullable webView) {
  if (webView == nil) return 0;
  static NSInteger nextId = 0;
  nextId += 1;
  ScriptWebViewParcels()[@(nextId)] = webView;
  return nextId;
}

static WKWebView* _Nullable TakeScriptWebView(NSInteger token) {
  if (token <= 0) return nil;
  NSNumber* key = @(token);
  WKWebView* wv = ScriptWebViewParcels()[key];
  if (wv != nil) [ScriptWebViewParcels() removeObjectForKey:key];
  return wv;
}

// Weak relay held by WKUserContentController; breaks retain cycle between controller and handlers.
@interface NacreWebScriptMessageRelay : NSObject <WKScriptMessageHandler>
@property(nonatomic, weak) WKUserContentController* controller;
@property(nonatomic) BOOL subscribed;
@end

@implementation NacreWebScriptMessageRelay

- (void)userContentController:(WKUserContentController*)userContentController
      didReceiveScriptMessage:(WKScriptMessage*)message {
  WKUserContentController* target = self.controller ?: userContentController;
  if (!self.subscribed || target == nil) return;
  id safeBody = nacre_bridge::SanitizeForJSON(message.body) ?: NSNull.null;
  NSInteger token = DepositScriptWebView(message.webView);
  NSDictionary* payload = @{
    @"token": @(token),
    @"name": message.name ?: @"",
    @"body": safeBody,
    @"isMainFrame": @(message.frameInfo != nil ? message.frameInfo.isMainFrame : YES),
  };
  nacre_bridge::NacreEmitEventWithJSON(target, "WKUserContentController", @"@scriptmessage",
                                       @(nacre_bridge::EncodeJSON(payload).c_str()), nullptr);
}

@end

// Navigation, UI, and title-KVO proxy attached to each WKWebView.
@interface NacreWebNavigationProxy : NSObject <WKNavigationDelegate, WKUIDelegate>
@property(nonatomic, weak) WKWebView* webView;
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@property(nonatomic) NSInteger responseCode;
@property(nonatomic) BOOL observingTitle;
@end

@implementation NacreWebNavigationProxy

- (instancetype)initWithWebView:(WKWebView*)webView {
  if ((self = [super init])) {
    _webView = webView;
    _types = [NSMutableSet set];
    _responseCode = -1;
  }
  return self;
}

- (void)dealloc {
  WKWebView* wv = _webView;
  if (_observingTitle && wv != nil) {
    @try {
      [wv removeObserver:self forKeyPath:@"title" context:kNacreWebTitleKVO];
    } @catch (NSException*) {
    }
  }
}

- (void)updateTitleObservation {
  WKWebView* wv = self.webView;
  if (wv == nil) return;
  BOOL want = [self.types containsObject:@"titlechange"];
  if (want && !self.observingTitle) {
    self.observingTitle = YES;
    [wv addObserver:self
         forKeyPath:@"title"
            options:NSKeyValueObservingOptionNew
            context:kNacreWebTitleKVO];
  } else if (!want && self.observingTitle) {
    self.observingTitle = NO;
    [wv removeObserver:self forKeyPath:@"title" context:kNacreWebTitleKVO];
  }
}

- (void)observeValueForKeyPath:(NSString*)keyPath
                      ofObject:(id)object
                        change:(NSDictionary<NSKeyValueChangeKey, id>*)change
                       context:(void*)context {
  if (context == kNacreWebTitleKVO && [keyPath isEqualToString:@"title"]) {
    WKWebView* wv = self.webView;
    if (wv != nil && [self.types containsObject:@"titlechange"]) {
      nacre_bridge::NacreEmitEvent(wv, "WKWebView", @"titlechange");
    }
    return;
  }
  [super observeValueForKeyPath:keyPath ofObject:object change:change context:context];
}

// ---- WKNavigationDelegate ----

- (void)webView:(WKWebView*)webView
    decidePolicyForNavigationAction:(WKNavigationAction*)action
                    decisionHandler:(void (^)(WKNavigationActionPolicy))decisionHandler {
  if (![self.types containsObject:@"beforenavigate"]) {
    decisionHandler(WKNavigationActionPolicyAllow);
    return;
  }
  BOOL isMain = action.targetFrame != nil ? action.targetFrame.isMainFrame : YES;
  if (!isMain) {
    decisionHandler(WKNavigationActionPolicyAllow);
    return;
  }
  NSString* url = action.request.URL.absoluteString ?: @"";
  NSString* navType = nacre_bridge::NameForWebNavigationType(action.navigationType) ?: @"other";
  NSString* json = @(nacre_bridge::EncodeJSON(@{
    @"url": url,
    @"isMainFrame": @YES,
    @"navigationType": navType,
  }).c_str());
  BOOL prevented = nacre_bridge::NacreEmitEventSync(
      webView, "WKWebView", @"beforenavigate", json, "WKNavigationActionEvent");
  decisionHandler(prevented ? WKNavigationActionPolicyCancel : WKNavigationActionPolicyAllow);
}

- (void)webView:(WKWebView*)webView
    decidePolicyForNavigationResponse:(WKNavigationResponse*)navigationResponse
                      decisionHandler:(void (^)(WKNavigationResponsePolicy))decisionHandler {
  (void)webView;
  if (navigationResponse.forMainFrame) {
    if ([navigationResponse.response isKindOfClass:NSHTTPURLResponse.class]) {
      self.responseCode = [(NSHTTPURLResponse*)navigationResponse.response statusCode];
    } else {
      self.responseCode = -1;
    }
  }
  decisionHandler(navigationResponse.canShowMIMEType ? WKNavigationResponsePolicyAllow
                                                     : WKNavigationResponsePolicyCancel);
}

- (void)webView:(WKWebView*)webView
    didStartProvisionalNavigation:(WKNavigation*)navigation {
  (void)navigation;
  self.responseCode = -1;
  if ([self.types containsObject:@"start"]) {
    nacre_bridge::NacreEmitEvent(webView, "WKWebView", @"start");
  }
}

- (void)webView:(WKWebView*)webView didCommitNavigation:(WKNavigation*)navigation {
  (void)navigation;
  NSInteger code = self.responseCode;
  self.responseCode = -1;
  if ([self.types containsObject:@"commit"]) {
    NSString* json = @(nacre_bridge::EncodeJSON(@{@"statusCode": @(code)}).c_str());
    nacre_bridge::NacreEmitEventWithJSON(webView, "WKWebView", @"commit", json,
                                         "WKNavigationCommitEvent");
  }
}

- (void)webView:(WKWebView*)webView didFinishNavigation:(WKNavigation*)navigation {
  (void)navigation;
  if ([self.types containsObject:@"finish"]) {
    nacre_bridge::NacreEmitEvent(webView, "WKWebView", @"finish");
  }
}

- (void)emitFail:(WKWebView*)webView error:(NSError*)error {
  if (![self.types containsObject:@"fail"]) return;
  NSString* failing = error.userInfo[NSURLErrorFailingURLStringErrorKey];
  if (![failing isKindOfClass:NSString.class]) {
    NSURL* u = error.userInfo[NSURLErrorFailingURLErrorKey];
    failing = [u isKindOfClass:NSURL.class] ? (u.absoluteString ?: @"") : @"";
  }
  NSDictionary* payload = @{
    @"errorCode": @(error.code),
    @"errorDescription": error.localizedDescription ?: @"",
    @"url": failing ?: @"",
  };
  nacre_bridge::NacreEmitEventWithJSON(webView, "WKWebView", @"fail",
                                       @(nacre_bridge::EncodeJSON(payload).c_str()),
                                       "WKNavigationFailEvent");
}

- (void)webView:(WKWebView*)webView
    didFailProvisionalNavigation:(WKNavigation*)navigation
                       withError:(NSError*)error {
  (void)navigation;
  [self emitFail:webView error:error];
}

- (void)webView:(WKWebView*)webView
    didFailNavigation:(WKNavigation*)navigation
            withError:(NSError*)error {
  (void)navigation;
  [self emitFail:webView error:error];
}

- (void)webViewWebContentProcessDidTerminate:(WKWebView*)webView {
  if ([self.types containsObject:@"terminate"]) {
    nacre_bridge::NacreEmitEvent(webView, "WKWebView", @"terminate");
  }
}

// ---- WKUIDelegate ----

- (nullable WKWebView*)webView:(WKWebView*)webView
    createWebViewWithConfiguration:(WKWebViewConfiguration*)configuration
               forNavigationAction:(WKNavigationAction*)navigationAction
                    windowFeatures:(WKWindowFeatures*)windowFeatures {
  (void)configuration;
  (void)windowFeatures;
  if ([self.types containsObject:@"createwebview"]) {
    NSString* url = navigationAction.request.URL.absoluteString ?: @"";
    BOOL isMain = navigationAction.sourceFrame != nil ? navigationAction.sourceFrame.isMainFrame : YES;
    NSString* navType =
        nacre_bridge::NameForWebNavigationType(navigationAction.navigationType) ?: @"other";
    NSString* json = @(nacre_bridge::EncodeJSON(@{
      @"url": url,
      @"isMainFrame": @(isMain),
      @"navigationType": navType,
    }).c_str());
    nacre_bridge::NacreEmitEventWithJSON(webView, "WKWebView", @"createwebview", json,
                                         "WKNavigationActionEvent");
  }
  return nil;
}

@end

namespace nacre_bridge {

static NSMutableSet<NSString*>* HandlerNamesFor(WKUserContentController* ucc, BOOL create) {
  NSMutableSet<NSString*>* set = objc_getAssociatedObject(ucc, kNacreWebHandlerNamesKey);
  if (set == nil && create) {
    set = [NSMutableSet set];
    objc_setAssociatedObject(ucc, kNacreWebHandlerNamesKey, set, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return set;
}

static NacreWebScriptMessageRelay* RelayFor(WKUserContentController* ucc) {
  NacreWebScriptMessageRelay* relay = objc_getAssociatedObject(ucc, kNacreWebScriptRelayKey);
  if (relay == nil) {
    relay = [NacreWebScriptMessageRelay new];
    relay.controller = ucc;
    objc_setAssociatedObject(ucc, kNacreWebScriptRelayKey, relay,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return relay;
}

// ---- WKUserScript ----

void NacreWeb_WKUserScript_Ctor(nacre::NativeCall& call, void*) {
  std::u16string src16;
  if (!call.AsUtf16(0, &src16)) return;
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1))) {
    call.ThrowTypeError("WKUserScript: options must be an object");
    return;
  }
  nacre::JsValue opts = call.Arg(1);
  std::string timeStr;
  if (!call.ReadStringField(opts, "injectionTime", &timeStr)) return;
  WKUserScriptInjectionTime injTime = WKUserScriptInjectionTimeAtDocumentStart;
  if (!WebWKUserScriptInjectionTimeFromStr(timeStr, &injTime)) {
    call.ThrowTypeError(
        "WKUserScript: injectionTime must be 'atDocumentStart' or 'atDocumentEnd'");
    return;
  }
  nacre::JsValue mainVal = call.Field(opts, "forMainFrameOnly");
  if (!call.IsBoolValue(mainVal)) {
    call.ThrowTypeError("WKUserScript: forMainFrameOnly must be a boolean");
    return;
  }
  bool forMain = true;
  if (!call.ReadBoolField(opts, "forMainFrameOnly", true, &forMain)) return;
  WKUserScript* script = [[WKUserScript alloc] initWithSource:NSStringFromUtf16(src16)
                                                injectionTime:injTime
                                             forMainFrameOnly:forMain ? YES : NO];
  call.BindSelf({NacreKeep(script), "WKUserScript"});
}

// ---- WKUserContentController ----

static void WebUCC_userScripts_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "userScripts");
  if (!raw) return;
  NSArray<WKUserScript*>* scripts = ((__bridge WKUserContentController*)raw).userScripts;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(scripts.count);
  for (WKUserScript* s in scripts) refs.push_back({NacreKeep(s), "WKUserScript"});
  call.ReturnNativeArray(refs);
}

static void WebUCC_addUserScript(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addUserScript");
  if (!raw) return;
  void* sPtr = nullptr;
  if (!call.AsNative(0, "WKUserScript", false, "userScript", &sPtr)) return;
  WKUserContentController* ucc = (__bridge WKUserContentController*)raw;
  [ucc addUserScript:(__bridge WKUserScript*)sPtr];
  call.OwnOne("userScripts", call.Arg(0));
  call.ReturnUndefined();
}

static void WebUCC_addScriptMessageHandler(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addScriptMessageHandler");
  if (!raw) return;
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* name = NSStringFromUtf16(u16);
  if (name.length == 0) {
    call.ThrowTypeError("addScriptMessageHandler: name must not be empty");
    return;
  }
  WKUserContentController* ucc = (__bridge WKUserContentController*)raw;
  NSMutableSet<NSString*>* names = HandlerNamesFor(ucc, YES);
  if ([names containsObject:name]) {
    call.ThrowError("Error",
                    [NSString stringWithFormat:@"addScriptMessageHandler: handler '%@' is already registered",
                                               name]
                        .UTF8String);
    return;
  }
  [names addObject:name];
  [ucc addScriptMessageHandler:RelayFor(ucc) name:name];
  call.ReturnUndefined();
}

static void WebUCC_removeScriptMessageHandlerForName(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "removeScriptMessageHandlerForName");
  if (!raw) return;
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* name = NSStringFromUtf16(u16);
  WKUserContentController* ucc = (__bridge WKUserContentController*)raw;
  [HandlerNamesFor(ucc, NO) removeObject:name];
  [ucc removeScriptMessageHandlerForName:name];
  call.ReturnUndefined();
}

static void WebUCC_removeAllScriptMessageHandlers(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "removeAllScriptMessageHandlers");
  if (!raw) return;
  WKUserContentController* ucc = (__bridge WKUserContentController*)raw;
  [HandlerNamesFor(ucc, NO) removeAllObjects];
  [ucc removeAllScriptMessageHandlers];
  call.ReturnUndefined();
}

static void WebUCC_takeScriptWebView(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__takeScriptWebView");
  if (!raw) return;
  int64_t token = 0;
  if (!call.AsInt64(0, "__takeScriptWebView", &token)) return;
  WKWebView* wv = TakeScriptWebView(static_cast<NSInteger>(token));
  if (wv == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(wv), "WKWebView"});
}

// ---- WKWebView ----

void NacreWeb_WKWebView_Ctor(nacre::NativeCall& call, void*) {
  WKWebViewConfiguration* config = nil;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    void* cfgPtr = nullptr;
    if (!call.AsNative(0, "WKWebViewConfiguration", false, "configuration", &cfgPtr)) return;
    config = (__bridge WKWebViewConfiguration*)cfgPtr;
  }
  WKWebView* webView = config != nil
      ? [[WKWebView alloc] initWithFrame:CGRectZero configuration:config]
      : [[WKWebView alloc] initWithFrame:CGRectZero];
  NacreWebNavigationProxy* proxy = [[NacreWebNavigationProxy alloc] initWithWebView:webView];
  objc_setAssociatedObject(webView, kNacreWebProxyKey, proxy, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  webView.navigationDelegate = proxy;
  webView.UIDelegate = proxy;
  call.BindSelf({NacreKeep(webView), "WKWebView"});
}

static void WebWKWebView_URL_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "URL");
  if (!raw) return;
  NSURL* url = ((__bridge WKWebView*)raw).URL;
  if (url == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(url.absoluteString ?: @""));
}

static NSURL* ParseRequiredURLArg(nacre::NativeCall& call, int index, const char* what) {
  std::u16string u16;
  if (!call.AsUtf16(index, &u16)) return nil;
  NSString* s = NSStringFromUtf16(u16);
  NSURL* u = s.length > 0 ? [NSURL URLWithString:s encodingInvalidCharacters:NO] : nil;
  if (u == nil || u.scheme.length == 0) {
    call.ThrowTypeError([NSString stringWithFormat:@"%s: invalid URL", what].UTF8String);
    return nil;
  }
  return u;
}

static void WebWKWebView_loadRequestRaw(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "loadRequest");
  if (!raw) return;
  NSURL* url = ParseRequiredURLArg(call, 0, "loadRequest");
  if (url == nil) return;
  NSMutableURLRequest* req = [NSMutableURLRequest requestWithURL:url];
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    std::string method;
    if (!call.AsString(1, &method)) return;
    if (!method.empty()) req.HTTPMethod = [NSString stringWithUTF8String:method.c_str()];
  }
  if (call.ArgCount() > 2 && !call.IsNullOrUndefined(2)) {
    std::string hdrsJson;
    if (!call.AsJson(2, &hdrsJson)) return;
    id parsed = DecodeJSON(hdrsJson);
    if ([parsed isKindOfClass:NSArray.class]) {
      for (id pair in (NSArray*)parsed) {
        if ([pair isKindOfClass:NSArray.class] && [pair count] == 2 &&
            [pair[0] isKindOfClass:NSString.class] && [pair[1] isKindOfClass:NSString.class]) {
          [req setValue:pair[1] forHTTPHeaderField:pair[0]];
        }
      }
    }
  }
  [(__bridge WKWebView*)raw loadRequest:req];
  call.ReturnUndefined();
}

static void WebWKWebView_loadFileURLRaw(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "loadFileURL");
  if (!raw) return;
  NSURL* url = ParseRequiredURLArg(call, 0, "loadFileURL");
  if (url == nil) return;
  NSURL* access = ParseRequiredURLArg(call, 1, "loadFileURL");
  if (access == nil) return;
  [(__bridge WKWebView*)raw loadFileURL:url allowingReadAccessToURL:access];
  call.ReturnUndefined();
}

static void WebWKWebView_loadHTMLStringRaw(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "loadHTMLString");
  if (!raw) return;
  std::u16string html16;
  if (!call.AsUtf16(0, &html16)) return;
  NSURL* base = nil;
  if (call.ArgCount() > 1 && !call.IsNullOrUndefined(1)) {
    base = ParseRequiredURLArg(call, 1, "loadHTMLString");
    if (base == nil) return;
  }
  [(__bridge WKWebView*)raw loadHTMLString:NSStringFromUtf16(html16) baseURL:base];
  call.ReturnUndefined();
}

static void WebWKWebView_goBack(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "goBack");
  if (!raw) return;
  [(__bridge WKWebView*)raw goBack];
  call.ReturnUndefined();
}

static void WebWKWebView_goForward(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "goForward");
  if (!raw) return;
  [(__bridge WKWebView*)raw goForward];
  call.ReturnUndefined();
}

static void WebWKWebView_reload(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "reload");
  if (!raw) return;
  [(__bridge WKWebView*)raw reload];
  call.ReturnUndefined();
}

static bool WebCallAsync(id object, const std::string& name, const std::string& argsJSON,
                         const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  (void)argPtrs;
  if (![object isKindOfClass:WKWebView.class]) return false;
  if (name == "evaluateJavaScript") {
    NSArray* args = DecodeJSON(argsJSON);
    id code = [args isKindOfClass:NSArray.class] && args.count > 0 ? args[0] : nil;
    if (![code isKindOfClass:NSString.class]) {
      NacreAsyncResult* r = [NacreAsyncResult new];
      r.isError = YES;
      r.errorName = @"TypeError";
      r.errorMessage = @"evaluateJavaScript: javaScriptString must be a string";
      done(r);
      return true;
    }
    WebEvaluateJavaScript((WKWebView*)object, (NSString*)code, done);
    return true;
  }
  return false;
}

static NacreSubscribed WebSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if ([object isKindOfClass:WKWebView.class]) {
    static NSSet<NSString*>* known;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
      known = [NSSet setWithObjects:@"beforenavigate", @"start", @"commit", @"finish", @"fail",
                                    @"terminate", @"createwebview", @"titlechange", nil];
    });
    if (![known containsObject:type]) return NacreSubscribed::UnknownEvent;
    NacreWebNavigationProxy* proxy = objc_getAssociatedObject(object, kNacreWebProxyKey);
    if (proxy != nil) {
      if (on) [proxy.types addObject:type];
      else [proxy.types removeObject:type];
      if ([type isEqualToString:@"titlechange"]) [proxy updateTitleObservation];
    }
    return true;
  }
  if ([object isKindOfClass:WKUserContentController.class]) {
    if (![type isEqualToString:@"scriptmessage"]) return NacreSubscribed::UnknownEvent;
    RelayFor((WKUserContentController*)object).subscribed = on;
    return true;
  }
  return false;
}

}  // namespace nacre_bridge

@interface NacreWebRegistration : NSObject
@end
@implementation NacreWebRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "WKUserContentController",
      {
          {"userScripts", WebUCC_userScripts_Get, nullptr, nullptr},
      },
      {
          {"addUserScript", WebUCC_addUserScript, nullptr},
          {"addScriptMessageHandler", WebUCC_addScriptMessageHandler, nullptr},
          {"removeScriptMessageHandlerForName", WebUCC_removeScriptMessageHandlerForName, nullptr},
          {"removeAllScriptMessageHandlers", WebUCC_removeAllScriptMessageHandlers, nullptr},
          {"__takeScriptWebView", WebUCC_takeScriptWebView, nullptr},
      });
  NacreExtendNativeClass(
      "WKWebView",
      {
          {"URL", WebWKWebView_URL_Get, nullptr, nullptr},
      },
      {
          {"__loadRequestRaw", WebWKWebView_loadRequestRaw, nullptr},
          {"__loadFileURLRaw", WebWKWebView_loadFileURLRaw, nullptr},
          {"__loadHTMLStringRaw", WebWKWebView_loadHTMLStringRaw, nullptr},
          {"goBack", WebWKWebView_goBack, nullptr},
          {"goForward", WebWKWebView_goForward, nullptr},
          {"reload", WebWKWebView_reload, nullptr},
      });

  NacreDomain d;
  d.name = "web";
  d.classes = {WKWebView.class, WKUserContentController.class};
  d.callAsync = WebCallAsync;
  d.subscribe = WebSubscribe;
  NacreRegisterDomain(d);
}
@end
