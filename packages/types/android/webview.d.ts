// Pure-native android.webkit bindings: WebView, WebSettings, CookieManager, WebStorage,
// WebBackForwardList, WebHistoryItem, WebMessage, WebMessagePort, and WebView/WebChrome events.

type WebSettingsCacheMode = 'default' | 'cacheElseNetwork' | 'noCache' | 'cacheOnly';
type WebSettingsMixedContentMode = 'alwaysAllow' | 'neverAllow' | 'compatibilityMode';
type WebViewConsoleMessageLevel = 'tip' | 'log' | 'warning' | 'error' | 'debug';
type WebViewRendererPriority = 'waived' | 'bound' | 'important';

interface WebViewPackageInfo {
  readonly packageName: string;
  readonly versionName: string | null;
}

interface WebResourceRequestInfo {
  readonly url: string;
  readonly method: string;
  readonly isForMainFrame: boolean;
  readonly isRedirect: boolean;
  readonly hasGesture: boolean;
  readonly requestHeaders: Readonly<Record<string, string>>;
}

interface WebStorageOrigin {
  readonly origin: string;
  readonly quota: number;
  readonly usage: number;
}

interface WebResourceRequestEventInit extends EventInit {
  url?: string;
  method?: string;
  isForMainFrame?: boolean;
  isRedirect?: boolean;
  hasGesture?: boolean;
  requestHeaders?: Record<string, string>;
}

declare class WebResourceRequestEvent extends Event {
  constructor(type: string, init?: WebResourceRequestEventInit);
  readonly url: string;
  readonly method: string;
  readonly isForMainFrame: boolean;
  readonly isRedirect: boolean;
  readonly hasGesture: boolean;
  readonly requestHeaders: Readonly<Record<string, string>>;
}

interface WebViewPageEventInit extends EventInit {
  url?: string;
}

declare class WebViewPageEvent extends Event {
  constructor(type: string, init?: WebViewPageEventInit);
  readonly url: string;
}

interface WebViewErrorEventInit extends EventInit {
  request?: WebResourceRequestInfo;
  errorCode?: number;
  description?: string;
}

declare class WebViewErrorEvent extends Event {
  constructor(type: string, init?: WebViewErrorEventInit);
  readonly request: WebResourceRequestInfo;
  readonly errorCode: number;
  readonly description: string;
}

interface WebViewHttpErrorEventInit extends EventInit {
  request?: WebResourceRequestInfo;
  statusCode?: number;
  reasonPhrase?: string;
}

declare class WebViewHttpErrorEvent extends Event {
  constructor(type: string, init?: WebViewHttpErrorEventInit);
  readonly request: WebResourceRequestInfo;
  readonly statusCode: number;
  readonly reasonPhrase: string;
}

interface WebViewRenderProcessGoneEventInit extends EventInit {
  didCrash?: boolean;
  rendererPriorityAtExit?: WebViewRendererPriority;
}

declare class WebViewRenderProcessGoneEvent extends Event {
  constructor(type: string, init?: WebViewRenderProcessGoneEventInit);
  readonly didCrash: boolean;
  readonly rendererPriorityAtExit: WebViewRendererPriority;
}

interface WebViewTitleEventInit extends EventInit {
  title?: string;
}

declare class WebViewTitleEvent extends Event {
  constructor(type: string, init?: WebViewTitleEventInit);
  readonly title: string;
}

interface WebViewProgressEventInit extends EventInit {
  progress?: number;
}

declare class WebViewProgressEvent extends Event {
  constructor(type: string, init?: WebViewProgressEventInit);
  readonly progress: number;
}

interface WebViewConsoleMessageEventInit extends EventInit {
  message?: string;
  sourceId?: string;
  lineNumber?: number;
  messageLevel?: WebViewConsoleMessageLevel;
}

declare class WebViewConsoleMessageEvent extends Event {
  constructor(type: string, init?: WebViewConsoleMessageEventInit);
  readonly message: string;
  readonly sourceId: string;
  readonly lineNumber: number;
  readonly messageLevel: WebViewConsoleMessageLevel;
}

interface WebViewCreateWindowEventInit extends EventInit {
  isDialog?: boolean;
  isUserGesture?: boolean;
}

declare class WebViewCreateWindowEvent extends Event {
  constructor(type: string, init?: WebViewCreateWindowEventInit);
  readonly isDialog: boolean;
  readonly isUserGesture: boolean;
}

interface WebMessageEventInit extends EventInit {
  data?: string | null;
  ports?: readonly WebMessagePort[];
}

declare class WebMessageEvent extends Event {
  constructor(type: string, init?: WebMessageEventInit);
  readonly data: string | null;
  readonly ports: readonly WebMessagePort[];
}

declare class WebMessage {
  constructor(data: string | null, ports?: readonly WebMessagePort[] | null);
  readonly data: string | null;
  readonly ports: readonly WebMessagePort[] | null;
}

interface WebMessagePortEventMap {
  message: WebMessageEvent;
}

declare class WebMessagePort extends EventTarget {
  private constructor();
  postMessage(message: WebMessage): void;
  close(): void;
  addEventListener<K extends keyof WebMessagePortEventMap>(
    type: K,
    callback: ((event: WebMessagePortEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof WebMessagePortEventMap>(
    type: K,
    callback: ((event: WebMessagePortEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

declare class WebHistoryItem {
  private constructor();
  readonly url: string;
  readonly originalUrl: string;
  readonly title: string;
  readonly favicon: Bitmap | null;
}

declare class WebBackForwardList {
  private constructor();
  readonly currentIndex: number;
  readonly size: number;
  readonly currentItem: WebHistoryItem | null;
  getItemAtIndex(index: number): WebHistoryItem | null;
}

declare class WebSettings {
  private constructor();
  static getDefaultUserAgent(): string;
  javaScriptEnabled: boolean;
  domStorageEnabled: boolean;
  databaseEnabled: boolean;
  allowFileAccess: boolean;
  allowContentAccess: boolean;
  allowFileAccessFromFileURLs: boolean;
  allowUniversalAccessFromFileURLs: boolean;
  javaScriptCanOpenWindowsAutomatically: boolean;
  supportMultipleWindows: boolean;
  supportZoom: boolean;
  loadsImagesAutomatically: boolean;
  blockNetworkImage: boolean;
  blockNetworkLoads: boolean;
  mediaPlaybackRequiresUserGesture: boolean;
  useWideViewPort: boolean;
  loadWithOverviewMode: boolean;
  builtInZoomControls: boolean;
  displayZoomControls: boolean;
  safeBrowsingEnabled: boolean;
  offscreenPreRaster: boolean;
  /** @since API 33 */
  algorithmicDarkeningAllowed: boolean;
  defaultFontSize: number;
  defaultFixedFontSize: number;
  minimumFontSize: number;
  minimumLogicalFontSize: number;
  textZoom: number;
  userAgentString: string;
  defaultTextEncodingName: string;
  cacheMode: WebSettingsCacheMode;
  mixedContentMode: WebSettingsMixedContentMode;
}

declare class CookieManager {
  private constructor();
  static getInstance(): CookieManager;
  acceptCookie(): boolean;
  setAcceptCookie(accept: boolean): void;
  acceptThirdPartyCookies(webview: WebView): boolean;
  setAcceptThirdPartyCookies(webview: WebView, accept: boolean): void;
  setCookie(url: string, value: string, callback?: ((accepted: boolean) => void) | null): void;
  getCookie(url: string): string | null;
  removeSessionCookies(callback?: ((removed: boolean) => void) | null): void;
  removeAllCookies(callback?: ((removed: boolean) => void) | null): void;
  hasCookies(): boolean;
  flush(): void;
}

declare class WebStorage {
  private constructor();
  static getInstance(): WebStorage;
  deleteOrigin(origin: string): void;
  deleteAllData(): void;
  getOrigins(callback: (origins: Record<string, WebStorageOrigin>) => void): void;
  getQuotaForOrigin(origin: string, callback: (quota: number) => void): void;
  getUsageForOrigin(origin: string, callback: (usage: number) => void): void;
}

interface WebViewEventMap {
  overrideurlloading: WebResourceRequestEvent;
  pagestarted: WebViewPageEvent;
  pagecommitvisible: WebViewPageEvent;
  pagefinished: WebViewPageEvent;
  receivederror: WebViewErrorEvent;
  receivedhttperror: WebViewHttpErrorEvent;
  renderprocessgone: WebViewRenderProcessGoneEvent;
  receivedtitle: WebViewTitleEvent;
  progresschanged: WebViewProgressEvent;
  consolemessage: WebViewConsoleMessageEvent;
  createwindow: WebViewCreateWindowEvent;
  closewindow: Event;
}

declare class WebView extends ViewGroup {
  constructor(activity: Activity);
  static getCurrentWebViewPackage(): WebViewPackageInfo | null;
  static setWebContentsDebuggingEnabled(enabled: boolean): void;
  static clearClientCertPreferences(onCleared?: (() => void) | null): void;
  readonly settings: WebSettings;
  readonly url: string | null;
  readonly originalUrl: string | null;
  readonly title: string | null;
  readonly progress: number;
  readonly contentHeight: number;
  readonly favicon: Bitmap | null;
  destroy(): void;
  loadUrl(url: string, additionalHttpHeaders?: Record<string, string> | null): void;
  postUrl(url: string, postData: Blob | ArrayBuffer | ArrayBufferView): void;
  loadData(data: string, mimeType?: string | null, encoding?: string | null): void;
  loadDataWithBaseURL(
    baseUrl: string | null,
    data: string,
    mimeType?: string | null,
    encoding?: string | null,
    historyUrl?: string | null,
  ): void;
  reload(): void;
  stopLoading(): void;
  canGoBack(): boolean;
  canGoForward(): boolean;
  canGoBackOrForward(steps: number): boolean;
  goBack(): void;
  goForward(): void;
  goBackOrForward(steps: number): void;
  clearCache(includeDiskFiles: boolean): void;
  clearFormData(): void;
  clearHistory(): void;
  clearMatches(): void;
  clearSslPreferences(): void;
  copyBackForwardList(): WebBackForwardList;
  onPause(): void;
  onResume(): void;
  pauseTimers(): void;
  resumeTimers(): void;
  pageUp(top: boolean): boolean;
  pageDown(bottom: boolean): boolean;
  flingScroll(vx: number, vy: number): void;
  zoomIn(): boolean;
  zoomOut(): boolean;
  zoomBy(zoomFactor: number): void;
  findAllAsync(find: string): void;
  findNext(forward: boolean): void;
  evaluateJavascript(script: string, resultCallback?: ((result: string) => void) | null): void;
  createWebMessageChannel(): [WebMessagePort, WebMessagePort];
  postWebMessage(message: WebMessage, targetOrigin: string): void;
  addEventListener<K extends keyof (WebViewEventMap & ViewEventMap)>(
    type: K,
    callback: ((event: (WebViewEventMap & ViewEventMap)[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof (WebViewEventMap & ViewEventMap)>(
    type: K,
    callback: ((event: (WebViewEventMap & ViewEventMap)[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

declare class ScriptHandler {
  private constructor();
  remove(): void;
}

declare class WebViewFeature {
  private constructor();
  static isFeatureSupported(feature: string): boolean;
}

declare class WebViewCompat {
  private constructor();
  static addDocumentStartJavaScript(
    webView: WebView,
    script: string,
    allowedOriginRules: readonly string[],
  ): ScriptHandler;
}
