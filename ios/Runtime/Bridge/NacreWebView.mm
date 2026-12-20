// WebView: putting web pages into the UI.
//
// An upper-layer standard, shaped after Electron's BrowserWindow / WebContentsView:
//
//   WebView       a view; placement, size and visibility use the view's own APIs
//   webContents   the web page inside it: loading, navigation, events
//
// Underneath is WKWebView, but that class is not exposed, the same split as fetch over
// NSURLSession.
//
// Two native objects, matching the two JS classes:
//
//   NacreWebView      a UIView subclass acting as a shell: it holds only one WKWebView filling it
//   NacreWebContents  holds the WKWebView, acts as its delegate, tracks loading state
//
// Why a shell, rather than having the JS WebView face the WKWebView directly: **destruction**.
// Every web page is backed by a separate process (measured on the simulator: 62-68 MB each), and
// the public API offers only one way to end that process: releasing the WKWebView itself. The JS
// wrapper holds the shell, so close() can release the WKWebView inside while the shell remains a
// usable (empty) view.
//
// This file **does not know NacreRuntime**: events go out through the emit block plugged in at
// startup, the same approach as NacreWebSocket.mm.
#import "NacreBridge.h"
#import <WebKit/WebKit.h>

static NacreWebContentsEmit g_webContentsEmit = nil;
static NacreWebContentsAsk g_webContentsAsk = nil;

// The navigationType carried by will-navigate. Electron has no such field; iOS has the fact, so it
// is given. Enum rules as usual: prefix removed, first letter lowercased
namespace nacre_bridge {
NACRE_ENUM_MAP(WebNavigationType, NSInteger,
               @"linkActivated": @(WKNavigationTypeLinkActivated),
               @"formSubmitted": @(WKNavigationTypeFormSubmitted),
               @"backForward": @(WKNavigationTypeBackForward),
               @"reload": @(WKNavigationTypeReload),
               @"formResubmitted": @(WKNavigationTypeFormResubmitted),
               @"other": @(WKNavigationTypeOther))

}  // namespace nacre_bridge


// Event names copied from Electron's webContents. check-api.sh checks this table against
// WebContentsEventType in the d.ts
static NSArray<NSString*>* WebContentsEventNamesList(void) {
  static NSArray<NSString*>* names;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    names = @[
      @"will-navigate", @"did-start-loading", @"did-stop-loading", @"did-finish-load",
      @"did-fail-load", @"did-navigate", @"page-title-updated", @"ipc-message",
      @"preload-error", @"console-message", @"new-window", @"render-process-gone", @"destroyed"
    ];
  });
  return names;
}

static void* kNacreWebContentsKVO = &kNacreWebContentsKVO;

// ---- Settling loadURL's Promise ----
static void ResolveLoad(NacreAsyncDone done) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.boolValue = YES;
  done(r);
}

static void RejectLoad(NacreAsyncDone done, NSString* name, NSString* message,
                       NSInteger code, NSString* domain) {
  NacreAsyncResult* r = [NacreAsyncResult new];
  r.isError = YES;
  r.errorName = name;
  r.errorMessage = message;
  r.errorCode = code;
  r.errorDomain = domain;
  done(r);
}

// How system errors are classified: stopped or superseded loads are AbortError (the same name as
// fetch's cancellation), network-level ones are NetworkError, the rest are not classified. The
// facts (code / domain) are carried along as is
static void RejectLoadWithError(NacreAsyncDone done, NSError* error) {
  BOOL network = [error.domain isEqualToString:NSURLErrorDomain];
  NSString* name = (network && error.code == NSURLErrorCancelled) ? @"AbortError"
                   : network                                      ? @"NetworkError"
                                                                  : @"OperationError";
  RejectLoad(done, name, error.localizedDescription ?: @"the page failed to load",
             error.code, error.domain);
}

// The name of the message channel between page and app inside the page:
// window.webkit.messageHandlers.nacreIPC. Registered only when a preload script is configured
static NSString* const kNacreIPCName = @"nacreIPC";
// The channel that forwards the page's console to the app:
// window.webkit.messageHandlers.nacreConsole. Every page has it; one-way, no replies
static NSString* const kNacreConsoleName = @"nacreConsole";

// The system's userContentController holds its message handlers **strongly**, and is itself held by
// the WKWebView's configuration. Making NacreWebContents the handler directly would form a cycle,
// so a small object holding only a weak reference sits in between
@class NacreWebContents;
@interface NacreWebMessageRelay : NSObject <WKScriptMessageHandlerWithReply>
@property(nonatomic, weak) NacreWebContents* contents;
@end

// The handler for the console channel. Like the one above, it holds the page only weakly to avoid a
// cycle
@interface NacreWebConsoleRelay : NSObject <WKScriptMessageHandler>
@property(nonatomic, weak) NacreWebContents* contents;
@end

@interface NacreWebContents : NSObject <WKNavigationDelegate, WKUIDelegate>
// nil after close(). Every other method checks it first
@property(nonatomic, strong, nullable) WKWebView* webView;
@property(nonatomic, copy) NSString* partition;
// The page's process is gone. Cleared when the next navigation starts
@property(nonatomic) BOOL crashed;
// The HTTP status code the main document got in this navigation. -1 if not HTTP
@property(nonatomic) NSInteger responseCode;
// The app side has just called loadRequest / reload / goBack / goForward, and the system has not
// yet asked "allow it?". Used to recognize "this question is about a navigation we started
// ourselves"
@property(nonatomic) BOOL apiNavigationPending;
// A main-document navigation has started and not yet committed. If the system asks about the same
// address again during this time, it is a server redirect
@property(nonatomic) BOOL provisional;
// Navigations started by loadURL with no result yet -> the block that settles each. Matched by the
// navigation object's **identity**, not by "the next finish event": one page can start several
// loads in a row, a later one supersedes the earlier, and their results must not get mixed up
@property(nonatomic, strong) NSMapTable<WKNavigation*, NacreAsyncDone>* pending;
// A navigation started by loadURL that only changes the #: a jump within the same document, for
// which the system reports neither start nor finish (no didStartProvisional, no didFinish); only
// "is loading" flips to yes and back to no once (measured on iOS 27.2). It is settled when that
// flips back to no. If the system does start a navigation as usual, it is not this kind: clear it
// and wait for didFinish
@property(nonatomic, strong, nullable) WKNavigation* sameDocumentLoad;
// Requests sent by ipcRenderer.invoke and not yet answered: id -> the reply callback the system
// gave
@property(nonatomic, strong) NSMutableDictionary<NSNumber*, void (^)(id, NSString*)>* replies;
@property(nonatomic) NSInteger nextReplyId;
- (instancetype)initWithWebView:(WKWebView*)webView;
- (void)close;
- (void)installPreloadScript:(NSString*)script;
- (void)installConsoleScript:(NSString*)script;
- (void)receiveConsole:(WKScriptMessage*)message;
- (void)receiveMessage:(WKScriptMessage*)message reply:(void (^)(id, NSString*))reply;
- (void)answerInvoke:(NSInteger)replyId ok:(BOOL)ok payload:(id)payload;
@end

@implementation NacreWebMessageRelay
- (void)userContentController:(WKUserContentController*)controller
      didReceiveScriptMessage:(WKScriptMessage*)message
                 replyHandler:(void (^)(id, NSString*))replyHandler {
  NacreWebContents* contents = self.contents;
  if (contents == nil) {
    replyHandler(nil, @"the WebContents is gone");
    return;
  }
  [contents receiveMessage:message reply:replyHandler];
}
@end

@implementation NacreWebConsoleRelay
- (void)userContentController:(WKUserContentController*)controller
      didReceiveScriptMessage:(WKScriptMessage*)message {
  [self.contents receiveConsole:message];
}
@end

@implementation NacreWebContents

- (instancetype)initWithWebView:(WKWebView*)webView {
  if ((self = [super init])) {
    _webView = webView;
    _partition = @"";
    _responseCode = -1;
    _replies = [NSMutableDictionary dictionary];
    _pending = [NSMapTable
        mapTableWithKeyOptions:NSPointerFunctionsStrongMemory |
                               NSPointerFunctionsObjectPointerPersonality
                  valueOptions:NSPointerFunctionsStrongMemory];
    webView.navigationDelegate = self;
    webView.UIDelegate = self;
    // "Is loading" and the title have no delegate callbacks; KVO is the only way
    [webView addObserver:self
              forKeyPath:@"loading"
                 options:NSKeyValueObservingOptionNew
                 context:kNacreWebContentsKVO];
    [webView addObserver:self
              forKeyPath:@"title"
                 options:NSKeyValueObservingOptionNew
                 context:kNacreWebContentsKVO];
  }
  return self;
}

- (void)stopObserving:(WKWebView*)webView {
  [webView removeObserver:self forKeyPath:@"loading" context:kNacreWebContentsKVO];
  [webView removeObserver:self forKeyPath:@"title" context:kNacreWebContentsKVO];
  webView.navigationDelegate = nil;
  webView.UIDelegate = nil;
}

- (void)dealloc {
  if (_webView != nil) [self stopObserving:_webView];
}

- (void)emit:(NSString*)type payload:(id)payload {
  [self emit:type payload:payload eventClass:nullptr];
}

// Events with fields get an eventClass: which JS class the event object is built with
- (void)emit:(NSString*)type payload:(id)payload eventClass:(const char*)eventClass {
  if (g_webContentsEmit == nil) return;
  NSString* json =
      payload == nil ? nil : @(nacre_bridge::EncodeJSON(payload).c_str());
  g_webContentsEmit(self, type, json, eventClass);
}

// Reject every pending load except keep (nil means all)
- (void)rejectPendingExcept:(WKNavigation*)keep
                       name:(NSString*)name
                    message:(NSString*)message {
  NSMutableArray<NacreAsyncDone>* dropped = [NSMutableArray array];
  // In ObjC++ the two branches of a ternary cannot be nil on one side and a block on the other, so
  // it is two statements
  NacreAsyncDone kept = nil;
  if (keep != nil) kept = [self.pending objectForKey:keep];
  for (WKNavigation* navigation in self.pending) {
    if (navigation != keep) [dropped addObject:[self.pending objectForKey:navigation]];
  }
  [self.pending removeAllObjects];
  if (kept != nil) [self.pending setObject:kept forKey:keep];
  if (self.sameDocumentLoad != keep) self.sameDocumentLoad = nil;
  for (NacreAsyncDone done in dropped) {
    RejectLoad(done, name, message, NSURLErrorCancelled, NSURLErrorDomain);
  }
}

// Destruction: release the WKWebView inside, and its process exits with it. The shell remains, as
// an empty view
- (void)close {
  WKWebView* webView = self.webView;
  if (webView == nil) return;
  [self stopObserving:webView];
  [webView stopLoading];
  [webView removeFromSuperview];
  [webView.configuration.userContentController removeAllScriptMessageHandlers];
  self.webView = nil;
  [self rejectPendingExcept:nil name:@"AbortError" message:@"the WebContents was closed"];
  [self failAllInvokes:@"the WebContents was closed"];
  [self emit:@"destroyed" payload:nil];
}

// ---- Preload scripts and messages ----

// script is one whole piece assembled on the JS side: the two ends of the channel (ipcRenderer,
// contextBridge) plus the preload script wrapped in a function. Injected at document start, main
// document only
- (void)installPreloadScript:(NSString*)script {
  WKUserContentController* controller = self.webView.configuration.userContentController;
  [controller addUserScript:[[WKUserScript alloc]
                                  initWithSource:script
                                   injectionTime:WKUserScriptInjectionTimeAtDocumentStart
                                forMainFrameOnly:YES]];
  NacreWebMessageRelay* relay = [NacreWebMessageRelay new];
  relay.contents = self;
  [controller addScriptMessageHandlerWithReply:relay
                                  contentWorld:WKContentWorld.pageWorld
                                          name:kNacreIPCName];
}

// script is a piece written on the JS side: it takes over a few of the page's console methods,
// listens for uncaught exceptions and rejections, and sends each to nacreConsole. Injected at
// document start into every frame: logs printed inside an <iframe> should be visible too. It runs
// in the page's own world, otherwise it could not take over the page's console
- (void)installConsoleScript:(NSString*)script {
  WKUserContentController* controller = self.webView.configuration.userContentController;
  [controller addUserScript:[[WKUserScript alloc]
                                  initWithSource:script
                                   injectionTime:WKUserScriptInjectionTimeAtDocumentStart
                                forMainFrameOnly:NO]];
  NacreWebConsoleRelay* relay = [NacreWebConsoleRelay new];
  relay.contents = self;
  [controller addScriptMessageHandler:relay
                         contentWorld:WKContentWorld.pageWorld
                                 name:kNacreConsoleName];
}

// One message from the console end: JSON text of { level, message, lineNumber, sourceId }.
// Malformed ones are dropped: anything in the page can reach this channel
- (void)receiveConsole:(WKScriptMessage*)message {
  id body = message.body;
  id decoded = [body isKindOfClass:NSString.class]
                   ? nacre_bridge::DecodeJSON(((NSString*)body).UTF8String ?: "")
                   : nil;
  NSDictionary* entry = [decoded isKindOfClass:NSDictionary.class] ? decoded : nil;
  id level = entry[@"level"];
  id text = entry[@"message"];
  id line = entry[@"lineNumber"];
  id source = entry[@"sourceId"];
  static NSSet<NSString*>* levels = [NSSet setWithArray:@[ @"info", @"warning", @"error", @"debug" ]];
  if (![level isKindOfClass:NSString.class] || ![levels containsObject:level] ||
      ![text isKindOfClass:NSString.class]) {
    return;
  }
  [self emit:@"console-message"
         payload:@{
           @"level" : level,
           @"message" : text,
           @"lineNumber" : [line isKindOfClass:NSNumber.class] ? line : @0,
           @"sourceId" : [source isKindOfClass:NSString.class] ? source : @"",
         }
      eventClass:"WebContentsConsoleMessageEvent"];
}

// One message from the page end. The content is JSON text: { kind, channel, args }
//
//   send           becomes an ipc-message event, answered on the spot (no return value)
//   invoke         record the reply callback and hand it to JS as an internal event; when
//                  the JS handler has a result it calls answerInvoke
//   preload-error  the preload script threw while running; becomes a preload-error event
//
// The channel itself is reachable from every frame (that is how the system registers it), but its
// two ends are injected only into the main document. Messages that scripts inside an <iframe> push
// straight into the channel are not accepted: that content often belongs to someone else
- (void)receiveMessage:(WKScriptMessage*)message reply:(void (^)(id, NSString*))reply {
  if (!message.frameInfo.isMainFrame) {
    reply(nil, @"messages from subframes are not accepted");
    return;
  }
  id body = message.body;
  id decoded = [body isKindOfClass:NSString.class]
                   ? nacre_bridge::DecodeJSON(((NSString*)body).UTF8String ?: "")
                   : nil;
  NSDictionary* envelope = [decoded isKindOfClass:NSDictionary.class] ? decoded : nil;
  id kind = envelope[@"kind"];
  id channel = envelope[@"channel"];
  id args = envelope[@"args"];
  if (![kind isKindOfClass:NSString.class] || ![channel isKindOfClass:NSString.class] ||
      ![args isKindOfClass:NSArray.class]) {
    reply(nil, @"malformed message");
    return;
  }
  if ([kind isEqualToString:@"send"]) {
    [self emit:@"ipc-message"
           payload:@{@"channel" : channel, @"args" : args}
        eventClass:"WebContentsIpcMessageEvent"];
    reply(nil, nil);
  } else if ([kind isEqualToString:@"invoke"]) {
    NSInteger replyId = ++self.nextReplyId;
    self.replies[@(replyId)] = [reply copy];
    [self emit:@"@ipc-invoke"
        payload:@{@"id" : @(replyId), @"channel" : channel, @"args" : args}];
  } else if ([kind isEqualToString:@"preload-error"]) {
    id text = ((NSArray*)args).firstObject;
    [self emit:@"preload-error"
           payload:@{@"message" : [text isKindOfClass:NSString.class] ? text : @""}
        eventClass:"WebContentsPreloadErrorEvent"];
    reply(nil, nil);
  } else {
    reply(nil, @"malformed message");
  }
}

// The JS handler has a result. payload: on success, the result's JSON text (NSNull if there is no
// return value); on failure, a description of the error
- (void)answerInvoke:(NSInteger)replyId ok:(BOOL)ok payload:(id)payload {
  void (^reply)(id, NSString*) = self.replies[@(replyId)];
  if (reply == nil) return;   // already answered, or the page is destroyed
  [self.replies removeObjectForKey:@(replyId)];
  if (ok) {
    reply([payload isKindOfClass:NSString.class] ? payload : NSNull.null, nil);
  } else {
    reply(nil, [payload isKindOfClass:NSString.class] ? payload : @"the handler failed");
  }
}

- (void)failAllInvokes:(NSString*)reason {
  NSArray* waiting = self.replies.allValues;
  [self.replies removeAllObjects];
  for (void (^reply)(id, NSString*) in waiting) reply(nil, reason);
}

- (void)observeValueForKeyPath:(NSString*)keyPath
                      ofObject:(id)object
                        change:(NSDictionary<NSKeyValueChangeKey, id>*)change
                       context:(void*)context {
  if (context != kNacreWebContentsKVO) {
    [super observeValueForKeyPath:keyPath ofObject:object change:change context:context];
    return;
  }
  WKWebView* webView = self.webView;
  if (webView == nil || object != webView) return;
  if ([keyPath isEqualToString:@"loading"]) {
    [self emit:webView.isLoading ? @"did-start-loading" : @"did-stop-loading" payload:nil];
    if (!webView.isLoading) [self settleSameDocumentLoad];
  } else if ([keyPath isEqualToString:@"title"]) {
    [self emit:@"page-title-updated"
           payload:@{@"title" : webView.title ?: @""}
        eventClass:"WebContentsPageTitleUpdatedEvent"];
  }
}

// The load that only changed the # has finished its jump: settle it
- (void)settleSameDocumentLoad {
  WKNavigation* navigation = self.sameDocumentLoad;
  if (navigation == nil) return;
  self.sameDocumentLoad = nil;
  NacreAsyncDone done = [self.pending objectForKey:navigation];
  if (done == nil) return;
  [self.pending removeObjectForKey:navigation];
  ResolveLoad(done);
}

// ---- WKNavigationDelegate ----

- (void)webView:(WKWebView*)webView
    didStartProvisionalNavigation:(WKNavigation*)navigation {
  self.crashed = NO;
  self.responseCode = -1;
  self.apiNavigationPending = NO;
  self.provisional = YES;
  // The system started a navigation as usual: whether or not it only changed the #, wait for its
  // didFinish
  self.sameDocumentLoad = nil;
}

// Strip the # and everything after it
static NSString* WithoutFragment(NSString* url) {
  NSRange hash = [url rangeOfString:@"#"];
  return hash.location == NSNotFound ? url : [url substringToIndex:hash.location];
}

// Whether two addresses differ only after the # (an anchor jump within the same document, no
// document change)
static BOOL OnlyFragmentDiffers(NSString* target, NSString* current) {
  if ([target rangeOfString:@"#"].location != NSNotFound) {
    return [WithoutFragment(target) isEqualToString:WithoutFragment(current)];
  }
  // Measured on iOS 26.0: when a data: page changes its anchor, the address the system hands over
  // has the # encoded as %23 (on that version NSURL does not recognize anchors in data: addresses
  // and fragment reads nil; on iOS 27.2 it is a normal #). So for data: one more shape is accepted:
  // the target address equals the current address followed by something starting with %23.
  // This only covers "adding an anchor the first time". Going from %23a to %23b is not recognized
  // and dispatches one extra will-navigate; the system does not allow that kind of jump to be
  // blocked anyway, so the only cost is one extra event
  if ([target hasPrefix:@"data:"] && target.length > current.length &&
      [target hasPrefix:current]) {
    return [[target substringFromIndex:current.length] hasPrefix:@"%23"];
  }
  return NO;
}

// The system asks "allow it?" before every navigation. **Native does not make this decision**: when
// the page itself wants to navigate, will-navigate is dispatched, and if a listener calls
// preventDefault() it is not allowed; otherwise it is. With no listener it is allowed, the same as
// not implementing this method.
//
// This callback may be answered later (measured: even 2 seconds late works), so it can wait for JS
// to finish a turn.
//
// Following Electron, only navigations **started by the page itself, of the main document, that
// change the document** are dispatched. The rest are allowed on the spot. How "the rest" are
// recognized relies on measurement (iOS 26.0 and 27.2 agree): at the moment the system asks,
//
//   started by the app (loadRequest / reload / goBack / goForward)
//       webView.URL **already** equals the target address
//   server redirect
//       same as above, and the earlier navigation has already started (didStartProvisional came)
//   started by the page (clicking a link, changing location, submitting a form, history.back())
//       webView.URL is still the current page's address
//
// The exception is the page calling location.reload() itself: the target address already equals the
// current address. So a flag, apiNavigationPending, is added as well, and only when we ourselves
// called a load API is it treated as "started by the app".
- (void)webView:(WKWebView*)webView
    decidePolicyForNavigationAction:(WKNavigationAction*)action
                    decisionHandler:(void (^)(WKNavigationActionPolicy))decisionHandler {
  // New windows (target="_blank", window.open, where targetFrame is nil) and navigations inside an
  // <iframe>: not covered by will-navigate
  if (action.targetFrame == nil || !action.targetFrame.isMainFrame) {
    decisionHandler(WKNavigationActionPolicyAllow);
    return;
  }
  NSString* target = action.request.URL.absoluteString ?: @"";
  NSString* current = webView.URL.absoluteString ?: @"";
  BOOL hasFragment = [target rangeOfString:@"#"].location != NSNotFound;
  if ([target isEqualToString:current]) {
    if (self.apiNavigationPending) {   // started by the app
      self.apiNavigationPending = NO;
      decisionHandler(WKNavigationActionPolicyAllow);
      return;
    }
    if (self.provisional) {            // server redirect
      decisionHandler(WKNavigationActionPolicyAllow);
      return;
    }
    // The page navigates itself to the same address with a #: only scrolling to an anchor, no
    // document change
    if (hasFragment && action.navigationType != WKNavigationTypeReload) {
      decisionHandler(WKNavigationActionPolicyAllow);
      return;
    }
    // What remains is the page navigating to itself (location.reload() and the like); dispatch
    // below
  } else if (OnlyFragmentDiffers(target, current)) {
    // Only what follows the # differs: an anchor jump within the same document
    decisionHandler(WKNavigationActionPolicyAllow);
    return;
  }

  if (g_webContentsAsk == nil) {
    decisionHandler(WKNavigationActionPolicyAllow);
    return;
  }
  NSString* json = @(nacre_bridge::EncodeJSON(@{
    @"url" : target,
    @"isMainFrame" : @YES,
    @"navigationType" : nacre_bridge::NameForWebNavigationType(action.navigationType) ?: @"other"
  }).c_str());
  g_webContentsAsk(self, @"will-navigate", json, "WebContentsWillNavigateEvent", ^(BOOL prevented) {
    decisionHandler(prevented ? WKNavigationActionPolicyCancel
                              : WKNavigationActionPolicyAllow);
  });
}

// This method is implemented only to **read the status code**, which cannot be obtained anywhere
// else. Allowing it follows what the system does when the method is not implemented: allow what can
// be displayed, cancel what cannot. No decision is made here
- (nullable WKWebView*)webView:(WKWebView*)webView
    createWebViewWithConfiguration:(WKWebViewConfiguration*)configuration
               forNavigationAction:(WKNavigationAction*)navigationAction
                    windowFeatures:(WKWindowFeatures*)windowFeatures {
  (void)webView;
  (void)configuration;
  (void)windowFeatures;
  NSString* url = navigationAction.request.URL.absoluteString ?: @"";
  BOOL isMainFrame = navigationAction.sourceFrame != nil ? navigationAction.sourceFrame.isMainFrame : YES;
  NSString* navigationType =
      nacre_bridge::NameForWebNavigationType(navigationAction.navigationType) ?: @"other";
  [self emit:@"new-window"
         payload:@{
           @"url" : url,
           @"isMainFrame" : @(isMainFrame),
           @"navigationType" : navigationType,
         }
      eventClass:"WebContentsNewWindowEvent"];
  return nil;
}

- (void)webView:(WKWebView*)webView
    decidePolicyForNavigationResponse:(WKNavigationResponse*)navigationResponse
                      decisionHandler:(void (^)(WKNavigationResponsePolicy))decisionHandler {
  if (navigationResponse.isForMainFrame) {
    NSURLResponse* response = navigationResponse.response;
    self.responseCode = [response isKindOfClass:NSHTTPURLResponse.class]
                            ? ((NSHTTPURLResponse*)response).statusCode
                            : -1;
  }
  decisionHandler(navigationResponse.canShowMIMEType ? WKNavigationResponsePolicyAllow
                                                     : WKNavigationResponsePolicyCancel);
}

- (void)webView:(WKWebView*)webView didCommitNavigation:(WKNavigation*)navigation {
  self.provisional = NO;
  // This navigation has committed; any other loads still pending were superseded by it
  [self rejectPendingExcept:navigation
                       name:@"AbortError"
                    message:@"the load was superseded by another navigation"];
  [self emit:@"did-navigate"
      payload:@{
        @"url" : webView.URL.absoluteString ?: @"",
        @"httpResponseCode" : @(self.responseCode)
      }
      eventClass:"WebContentsDidNavigateEvent"];
}

- (void)webView:(WKWebView*)webView didFinishNavigation:(WKNavigation*)navigation {
  [self emit:@"did-finish-load" payload:nil];
  NacreAsyncDone done = nil;
  if (navigation != nil) done = [self.pending objectForKey:navigation];
  if (done != nil) {
    [self.pending removeObjectForKey:navigation];
    ResolveLoad(done);
  }
}

- (void)navigation:(WKNavigation*)navigation failedWithError:(NSError*)error {
  // The failing address. Measured: errors on the web page side only have the NSURL key, not the
  // string one (NSURLSession errors have both). Both are accepted
  id failing = error.userInfo[NSURLErrorFailingURLErrorKey];
  if ([failing isKindOfClass:NSURL.class]) failing = ((NSURL*)failing).absoluteString;
  if (![failing isKindOfClass:NSString.class]) {
    failing = error.userInfo[NSURLErrorFailingURLStringErrorKey];
  }
  [self emit:@"did-fail-load"
      payload:@{
        @"errorCode" : @(error.code),
        @"errorDescription" : error.localizedDescription ?: @"",
        @"validatedURL" : [failing isKindOfClass:NSString.class] ? failing : @"",
        // This delegate only reports main-document navigations; subframe failures never reach here
        @"isMainFrame" : @YES
      }
      eventClass:"WebContentsDidFailLoadEvent"];
  NacreAsyncDone done = nil;
  if (navigation != nil) done = [self.pending objectForKey:navigation];
  if (done != nil) {
    [self.pending removeObjectForKey:navigation];
    RejectLoadWithError(done, error);
  }
}

- (void)webView:(WKWebView*)webView
    didFailProvisionalNavigation:(WKNavigation*)navigation
                       withError:(NSError*)error {
  self.provisional = NO;
  self.apiNavigationPending = NO;
  [self navigation:navigation failedWithError:error];
}

- (void)webView:(WKWebView*)webView
    didFailNavigation:(WKNavigation*)navigation
            withError:(NSError*)error {
  [self navigation:navigation failedWithError:error];
}

// The page's process is gone (crashed, or killed by the system under memory pressure; the public
// API does not say which)
- (void)webViewWebContentProcessDidTerminate:(WKWebView*)webView {
  self.crashed = YES;
  [self rejectPendingExcept:nil
                       name:@"OperationError"
                    message:@"the page's process is gone"];
  [self failAllInvokes:@"the page's process is gone"];
  [self emit:@"render-process-gone" payload:nil];
}

@end

// The shell. It holds only one WKWebView filling it, which follows the shell's size
@interface NacreWebView : UIView
@property(nonatomic, strong, readonly) NacreWebContents* contents;
- (instancetype)initWithContents:(NacreWebContents*)contents;
@end

@implementation NacreWebView

- (instancetype)initWithContents:(NacreWebContents*)contents {
  if ((self = [super initWithFrame:CGRectZero])) {
    _contents = contents;
    WKWebView* webView = contents.webView;
    webView.frame = self.bounds;
    webView.autoresizingMask =
        UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
    [self addSubview:webView];
  }
  return self;
}

@end

namespace nacre_bridge {

void WebViewSetEmitter(NacreWebContentsEmit emit) { g_webContentsEmit = [emit copy]; }
void WebViewSetAsker(NacreWebContentsAsk ask) { g_webContentsAsk = [ask copy]; }

static void WebView_Ctor(nacre::NativeCall& call, void*) {
  NSDictionary* prefs = @{};
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    std::string packed;
    if (!call.AsPacked(0, &packed)) return;
    id decoded = DecodeJSON(packed);
    if ([decoded isKindOfClass:NSDictionary.class]) prefs = decoded;
  }
  id partitionValue = prefs[@"partition"];
  if (partitionValue != nil && ![partitionValue isKindOfClass:NSString.class]) {
    call.ThrowTypeError("WebView: partition must be a string");
    return;
  }
  NSString* partition = partitionValue ?: @"";
  id javascript = prefs[@"javascript"];
  if (javascript != nil && ![javascript isKindOfClass:NSNumber.class]) {
    call.ThrowTypeError("WebView: javascript must be a boolean");
    return;
  }
  WKWebViewConfiguration* config = [WKWebViewConfiguration new];
  config.websiteDataStore = WebStoreForPartition(partition);
  if (javascript != nil) {
    config.defaultWebpagePreferences.allowsContentJavaScript = [javascript boolValue];
  }
  WKWebView* webView = [[WKWebView alloc] initWithFrame:CGRectZero configuration:config];
  NacreWebContents* contents = [[NacreWebContents alloc] initWithWebView:webView];
  contents.partition = partition;
  id preloadScript = prefs[@"preloadScript"];
  if (preloadScript != nil && ![preloadScript isKindOfClass:NSString.class]) {
    call.ThrowTypeError("WebView: preloadScript must be a string");
    return;
  }
  if ([preloadScript length] > 0) [contents installPreloadScript:preloadScript];
  id consoleScript = prefs[@"consoleScript"];
  if (consoleScript != nil && ![consoleScript isKindOfClass:NSString.class]) {
    call.ThrowTypeError("WebView: consoleScript must be a string");
    return;
  }
  if ([consoleScript length] > 0) [contents installConsoleScript:consoleScript];
  NacreWebView* view = [[NacreWebView alloc] initWithContents:contents];
  call.BindSelf({NacreKeep(view), "WebView"});
  call.Own("webContents", call.WrapObject({NacreKeep(contents), "WebContents"}));
}

static void WebView_webContents_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? "webContents: this object is not connected to a scene yet"
                            : "webContents: Illegal invocation");
    return;
  }
  NacreWebView* view = (__bridge NacreWebView*)raw;
  call.ReturnOwnedNative("webContents", {NacreKeep(view.contents), "WebContents"});
}

static void WebView_Static_readPreload(nacre::NativeCall& call, void*) {
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* text = NSStringFromUtf16(u16);
  if (text.length == 0) {
    call.ThrowTypeError("preload: the path is empty");
    return;
  }
  NSString* path = text;
  if (![path hasPrefix:@"/"]) {
    path = [NSBundle.mainBundle.bundlePath stringByAppendingPathComponent:path];
  }
  NSString* source = [NSString stringWithContentsOfFile:path
                                               encoding:NSUTF8StringEncoding
                                                  error:nil];
  if (source == nil) {
    call.ThrowTypeError(
        [NSString stringWithFormat:@"preload: cannot read %@ as UTF-8 text", text].UTF8String);
    return;
  }
  call.ReturnUtf16(Utf16FromNSString(source));
}

static NacreSubscribed WebContentsSetSubscription(id object, NSString* type, BOOL on,
                                                  std::string* error) {
  if (![object isKindOfClass:NacreWebContents.class]) return false;
  NSArray<NSString*>* names = WebContentsEventNamesList();
  if (![names containsObject:type]) {
    return NacreSubscribed::UnknownEvent;
  }
  return true;
}

static NacreWebContents* RequireWebContents(nacre::NativeCall& call, const char* what,
                                              WKWebView** outWebView) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(std::string(what) + ": Illegal invocation");
    return nil;
  }
  NacreWebContents* contents = (__bridge NacreWebContents*)raw;
  if (outWebView != nullptr) {
    WKWebView* wv = contents.webView;
    if (wv == nil) {
      call.ThrowTypeError("Object has been destroyed");
      return nil;
    }
    *outWebView = wv;
  }
  return contents;
}

static void WebContents_isDestroyed(nacre::NativeCall& call, void*) {
  NacreWebContents* contents = RequireWebContents(call, "isDestroyed", nullptr);
  if (!contents) return;
  call.ReturnBool(contents.webView == nil);
}

static void WebContents_close(nacre::NativeCall& call, void*) {
  NacreWebContents* contents = RequireWebContents(call, "close", nullptr);
  if (!contents) return;
  [contents close];
  call.ReturnUndefined();
}

static void WebContents_getPartition(nacre::NativeCall& call, void*) {
  NacreWebContents* contents = RequireWebContents(call, "getPartition", nullptr);
  if (!contents) return;
  call.ReturnUtf16(Utf16FromNSString(contents.partition ?: @""));
}

static void WebContents_ipcReply(nacre::NativeCall& call, void*) {
  NacreWebContents* contents = RequireWebContents(call, "ipcReply", nullptr);
  if (!contents) return;
  int64_t replyId = 0;
  bool ok = false;
  if (!call.AsInt64(0, "id", &replyId) || !call.AsBool(1, &ok)) return;
  id payload = nil;
  if (call.ArgCount() >= 3 && !call.IsNullOrUndefined(2)) {
    std::string packed;
    if (!call.AsPacked(2, &packed)) return;
    payload = DecodeJSON(packed);
  }
  [contents answerInvoke:(NSInteger)replyId ok:ok payload:payload];
  call.ReturnUndefined();
}

static void WebContents_getURL(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  if (!RequireWebContents(call, "getURL", &wv)) return;
  call.ReturnUtf16(Utf16FromNSString(wv.URL.absoluteString ?: @""));
}

static void WebContents_getTitle(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  if (!RequireWebContents(call, "getTitle", &wv)) return;
  call.ReturnUtf16(Utf16FromNSString(wv.title ?: @""));
}

static void WebContents_isLoading(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  if (!RequireWebContents(call, "isLoading", &wv)) return;
  call.ReturnBool(wv.isLoading);
}

static void WebContents_isCrashed(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  NacreWebContents* contents = RequireWebContents(call, "isCrashed", &wv);
  if (!contents) return;
  call.ReturnBool(contents.crashed);
}

static void WebContents_canGoBack(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  if (!RequireWebContents(call, "canGoBack", &wv)) return;
  call.ReturnBool(wv.canGoBack);
}

static void WebContents_canGoForward(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  if (!RequireWebContents(call, "canGoForward", &wv)) return;
  call.ReturnBool(wv.canGoForward);
}

static void WebContents_send(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  if (!RequireWebContents(call, "send", &wv)) return;
  std::u16string chanU16, textU16;
  if (!call.AsUtf16(0, &chanU16) || !call.AsUtf16(1, &textU16)) return;
  [wv callAsyncJavaScript:@"if (window.__nacreIPCDeliver) window.__nacreIPCDeliver(channel, args);"
                arguments:@{
                  @"channel": NSStringFromUtf16(chanU16),
                  @"args": NSStringFromUtf16(textU16),
                }
                  inFrame:nil
           inContentWorld:WKContentWorld.pageWorld
        completionHandler:nil];
  call.ReturnUndefined();
}

static void WebContents_stop(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  NacreWebContents* contents = RequireWebContents(call, "stop", &wv);
  if (!contents) return;
  [wv stopLoading];
  contents.apiNavigationPending = NO;
  [contents rejectPendingExcept:nil name:@"AbortError" message:@"the load was stopped"];
  call.ReturnUndefined();
}

static void WebContents_reload(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  NacreWebContents* contents = RequireWebContents(call, "reload", &wv);
  if (!contents) return;
  if ([wv reload] != nil) contents.apiNavigationPending = YES;
  call.ReturnUndefined();
}

static void WebContents_goBack(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  NacreWebContents* contents = RequireWebContents(call, "goBack", &wv);
  if (!contents) return;
  if ([wv goBack] != nil) contents.apiNavigationPending = YES;
  call.ReturnUndefined();
}

static void WebContents_goForward(nacre::NativeCall& call, void*) {
  WKWebView* wv = nil;
  NacreWebContents* contents = RequireWebContents(call, "goForward", &wv);
  if (!contents) return;
  if ([wv goForward] != nil) contents.apiNavigationPending = YES;
  call.ReturnUndefined();
}

// Which directory a local page may read. When loading a local file the system requires this to be
// stated (loadFileURL:allowingReadAccessToURL:); files outside this directory cannot be loaded even
// if the page references them.
//
//   files in the app bundle   the whole app bundle. The bundle is the app's own;
//                             nothing to guard against
//   files elsewhere           the file's directory. A downloaded page can only reach
//                             its own bundle
//
// The simulator **does not enforce** this restriction (measured: given only the file's directory,
// an image one level up still loaded), so whether this scope is right can only be seen on a real
// device
static NSURL* ReadAccessRootFor(NSURL* fileURL) {
  NSString* path = fileURL.path.stringByStandardizingPath;
  NSString* bundle = NSBundle.mainBundle.bundlePath.stringByStandardizingPath;
  if ([path isEqualToString:bundle] || [path hasPrefix:[bundle stringByAppendingString:@"/"]]) {
    return NSBundle.mainBundle.bundleURL;
  }
  return fileURL.URLByDeletingLastPathComponent;
}

// The part of a data: address before the comma:
// data:[<type>][;charset=<encoding>][;base64],<content>.
// Only the type and encoding are taken; the content is decoded by the system (both base64 and
// percent-encoding)
static bool DataURLHeader(NSURL* url, NSString** mime, NSString** charset) {
  NSString* text = url.absoluteString;
  NSRange comma = [text rangeOfString:@","];
  if (![text.lowercaseString hasPrefix:@"data:"] || comma.location == NSNotFound) return false;
  NSString* header = [text substringWithRange:NSMakeRange(5, comma.location - 5)];
  NSArray<NSString*>* parts = [header componentsSeparatedByString:@";"];
  NSString* type = [parts.firstObject stringByRemovingPercentEncoding] ?: @"";
  if (type.length > 0) *mime = type;
  for (NSString* part in parts) {
    if ([part.lowercaseString hasPrefix:@"charset="]) *charset = [part substringFromIndex:8];
  }
  return true;
}

// loadURL / loadFile: a one-off request-response, so a Promise. Resolved when loading completes;
// rejected on failure, when stopped, or when superseded by another navigation
bool WebViewCallAsync(id object, const std::string& name, const std::string& argsJSON,
                      const std::vector<void*>& argPtrs, NacreAsyncDone done) {
  if (![object isKindOfClass:NacreWebContents.class]) return false;
  if (name != "loadURL" && name != "loadFile" && name != "executeJavaScript") return false;
  NacreWebContents* contents = (NacreWebContents*)object;
  WKWebView* webView = contents.webView;
  if (webView == nil) {
    RejectLoad(done, @"TypeError", @"Object has been destroyed", 0, @"");
    return true;
  }
  id decoded = DecodeJSON(argsJSON);
  NSArray* values = [decoded isKindOfClass:NSArray.class] ? decoded : @[];
  id text = values.count > 0 ? values[0] : nil;

  if (name == "executeJavaScript") {
    id flag = values.count > 1 ? values[1] : nil;
    if (![text isKindOfClass:NSString.class] || ![flag isKindOfClass:NSNumber.class]) {
      RejectLoad(done, @"TypeError", @"executeJavaScript needs the code as a string", 0, @"");
      return true;
    }
    WebExecuteJavaScript(webView, text, [flag boolValue], done);
    return true;
  }

  NSURL* url = nil;
  if (name == "loadFile") {
    // loadFile(path, suffix). A relative path is relative to the app bundle (the same starting
    // point as UIImage.imageNamed's 'JS/assets/…'); an absolute path is used as is. suffix is the
    // ?… and #… assembled on the JS side, possibly an empty string
    if (![text isKindOfClass:NSString.class] || [text length] == 0) {
      RejectLoad(done, @"TypeError", @"loadFile: the path is empty", 0, @"");
      return true;
    }
    NSString* path = text;
    if (![path hasPrefix:@"/"]) {
      path = [NSBundle.mainBundle.bundlePath stringByAppendingPathComponent:path];
    }
    NSURL* fileURL = [NSURL fileURLWithPath:path];
    id suffix = values.count > 1 ? values[1] : nil;
    if ([suffix isKindOfClass:NSString.class] && [suffix length] > 0) {
      url = [NSURL URLWithString:[fileURL.absoluteString stringByAppendingString:suffix]];
      if (url == nil || !url.isFileURL) {
        RejectLoad(done, @"TypeError", @"loadFile: the search or hash is not valid in a URL",
                   0, @"");
        return true;
      }
    } else {
      url = fileURL;
    }
  } else {
    url = [text isKindOfClass:NSString.class] && [text length] > 0
              ? [NSURL URLWithString:text]
              : nil;
    if (url == nil || url.scheme.length == 0) {
      RejectLoad(done, @"TypeError",
                 @"loadURL: invalid URL; it must include the scheme, like https://", 0, @"");
      return true;
    }
  }

  // loadURL(url, { baseURLForDataURL }): following Electron, it only applies to data: addresses.
  // The data: address is decoded and handed to loadData: with a baseURL, against which relative
  // paths in the page are resolved
  NSURL* baseURL = nil;
  id baseValue = (name == "loadURL" && values.count > 1) ? values[1] : nil;
  if ([baseValue isKindOfClass:NSString.class]) {
    baseURL = [NSURL URLWithString:baseValue];
    if (baseURL == nil || baseURL.scheme.length == 0) {
      RejectLoad(done, @"TypeError",
                 @"loadURL: baseURLForDataURL must be an absolute URL, like https://example.com/", 0,
                 @"");
      return true;
    }
  }
  WKNavigation* navigation = nil;
  BOOL sameDocument = NO;
  if (baseURL != nil && [url.scheme caseInsensitiveCompare:@"data"] == NSOrderedSame) {
    NSString* mime = @"text/plain";
    NSString* charset = @"utf-8";
    if (!DataURLHeader(url, &mime, &charset)) {
      RejectLoad(done, @"TypeError", @"loadURL: invalid data: URL", 0, @"");
      return true;
    }
    NSData* body = [NSData dataWithContentsOfURL:url];
    if (body == nil) {
      RejectLoad(done, @"TypeError", @"loadURL: invalid data: URL", 0, @"");
      return true;
    }
    navigation = [webView loadData:body MIMEType:mime characterEncodingName:charset baseURL:baseURL];
  } else {
    // Only the # changes: compare with the current address. While an earlier app-initiated
    // navigation has not started or not committed, webView.URL is already that navigation's address
    // and cannot be compared with, so it is not recognized then
    NSString* target = url.absoluteString ?: @"";
    sameDocument = !contents.apiNavigationPending && !contents.provisional &&
                   [target rangeOfString:@"#"].location != NSNotFound &&
                   OnlyFragmentDiffers(target, webView.URL.absoluteString ?: @"");
    // A file: address, whichever entry point it comes from, goes through the dedicated local-file
    // loading API, which carries "which directory may be read". Loading a local file with plain
    // loadRequest: cannot read the other files the page references on a real device
    navigation =
        url.isFileURL ? [webView loadFileURL:url allowingReadAccessToURL:ReadAccessRootFor(url)]
                      : [webView loadRequest:[NSURLRequest requestWithURL:url]];
  }
  if (navigation == nil) {
    RejectLoad(done, @"OperationError", @"the page refused to start loading", 0, @"");
    return true;
  }
  contents.apiNavigationPending = YES;
  [contents.pending setObject:[done copy] forKey:navigation];
  contents.sameDocumentLoad = sameDocument ? navigation : nil;
  return true;
}

}  // namespace nacre_bridge

@interface NacreWebViewDomain : NSObject
@end
@implementation NacreWebViewDomain
+ (void)load {
  using namespace nacre_bridge;
  {
    nacre::NativeClassDef def;
    def.name = "WebContents";
    def.super_name = "EventTarget";
    def.constructable = false;
    def.unconstructable_hint = "is created by the runtime, not by new";
    def.methods = {
        {"isDestroyed", WebContents_isDestroyed, nullptr},
        {"close", WebContents_close, nullptr},
        {"__getPartition", WebContents_getPartition, nullptr},
        {"__ipcReply", WebContents_ipcReply, nullptr},
        {"getURL", WebContents_getURL, nullptr},
        {"getTitle", WebContents_getTitle, nullptr},
        {"isLoading", WebContents_isLoading, nullptr},
        {"stop", WebContents_stop, nullptr},
        {"reload", WebContents_reload, nullptr},
        {"isCrashed", WebContents_isCrashed, nullptr},
        {"__canGoBack", WebContents_canGoBack, nullptr},
        {"__canGoForward", WebContents_canGoForward, nullptr},
        {"__goBack", WebContents_goBack, nullptr},
        {"__goForward", WebContents_goForward, nullptr},
        {"__send", WebContents_send, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "WebView";
    def.super_name = "UIView";
    def.constructable = true;
    def.ctor = WebView_Ctor;
    def.properties = {
        {"webContents", WebView_webContents_Get, nullptr, nullptr},
    };
    def.static_methods = {
        {"__readPreload", WebView_Static_readPreload, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }

  NacreDomain d;
  d.name = "web-view";
  d.classes = {NacreWebContents.class, NacreWebView.class};
  d.subscribe = WebContentsSetSubscription;
  d.callAsync = WebViewCallAsync;
  NacreRegisterDomain(d);
}
@end
