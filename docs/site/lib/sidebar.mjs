import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const docsDir = fileURLToPath(new URL('../../', import.meta.url));
const LANGS = {
  en: { src: 'en/', link: '/' },
  zh: { src: '', link: '/zh/' },
};

// Sidebar group titles, for the English version
const GROUP_EN = {
  '开始': 'Getting started',
  'App 和事件': 'App and events',
  'App 和页面': 'App and view controllers',
  '窗口和页面': 'Windows and view controllers',
  '视图和布局': 'Views and layout',
  '结构体': 'Structs',
  '列表': 'Lists',
  '文字、图片、颜色': 'Text, images, and color',
  '控件和输入': 'Controls and input',
  '控件、输入和手势': 'Controls, input, and gestures',
  '手势': 'Gestures',
  '图层和动画': 'Layers and animation',
  '网络': 'Networking',
  '网络和网页': 'Networking and web content',
  '网页': 'Web content',
  '运行时的全局': 'Runtime globals',
  '存储': 'Storage',
  '数据和工具': 'Data and utilities',
  '系统能力': 'System features',
  '能力包（要单独安装）': 'Capability packages (installed separately)',
  '原生模块': 'Native modules',
  '文字、图片、外观': 'Text, images, and appearance',
  '触摸和输入': 'Touch and input',
  '动画': 'Animation',
  '窗口与生命周期': 'Windows and lifecycle',
  '控件、输入与拖放': 'Controls, input, and drag-and-drop',
  '无障碍': 'Accessibility',
  '数据': 'Data',
  'Web 标准': 'Web standards',
};

const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;

// The page title with backticks removed. In the English version, Chinese entry names are replaced
// by the English page's title
function pageTitle(file) {
  if (!existsSync(file)) return null;
  const h1 = readFileSync(file, 'utf8').match(/^# (.+)$/m);
  return h1 ? h1[1].replace(/`/g, '').trim() : null;
}

function memberName(file) {
  if (!existsSync(file)) return null;
  const h1 = readFileSync(file, 'utf8').match(/^# (.+)$/m);
  if (!h1) return null;
  const spans = [...h1[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  if (spans.length === 0) return h1[1];
  let name = spans[spans.length - 1];
  const dot = name.indexOf('.');
  const isCtor = h1[1].includes('构造函数') || /constructor$/.test(h1[1].trim());
  if (spans.length === 1 && dot > 0 && !isCtor) name = name.slice(dot + 1);
  const title = h1[1].trim();
  if (title.endsWith('事件')) return `${name} 事件`;
  if (title.endsWith(' event')) return `${name} event`;
  return name;
}

// dir is the platform's source directory: 'ios/' (docs/ios/api, docs/ios/guides) or 'android/'
// (docs/android/api, docs/android/guides). Each platform is its own site, so links don't carry it
function helpers(lang, dir) {
  const { src, link } = LANGS[lang];
  const apiDir = `${docsDir}${src}${dir}api/`;
  const guideDir = `${docsDir}${src}${dir}guides/`;
  const label = (text, path) =>
    lang === 'en' && CJK.test(text) ? (text === '总览' ? 'Overview' : pageTitle(path) ?? text) : text;

  function members(file) {
    if (!existsSync(`${apiDir}${file}`) || !existsSync(`${apiDir}${file}.md`)) return null;
    const page = readFileSync(`${apiDir}${file}.md`, 'utf8');
    const seen = new Set();
    const items = [];
    for (const m of page.matchAll(new RegExp(`\\]\\(${file}/([a-z0-9-]+)\\.md`, 'g'))) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      const path = `${apiDir}${file}/${m[1]}.md`;
      if (!existsSync(path)) continue;
      items.push({ text: memberName(path) ?? m[1], link: `${link}api/${file}/${m[1]}` });
    }
    return items.length ? items : null;
  }

  const classSidebars = {};
  const api = (text, file) => {
    const name = label(text, `${apiDir}${file || 'README'}.md`);
    const items = file ? members(file) : null;
    if (items) {
      classSidebars[`${link}api/${file}/`] = [
        { text: name, link: `${link}api/${file}`, items },
      ];
    }
    return { text: name, link: `${link}api/${file}` };
  };
  const guide = (text, file) => ({
    text: label(text, `${guideDir}${file || 'README'}.md`),
    link: `${link}guides/${file}`,
  });
  const group = (text) => (lang === 'en' ? GROUP_EN[text] ?? text : text);
  return { api, guide, group, link, classSidebars };
}

function iosSidebar(lang) {
  const { api, guide, group, link, classSidebars } = helpers(lang, 'ios/');
  return {
      [`${link}guides/`]: [
        {
          text: group('开始'),
          items: [
            guide('总览', ''),
            guide('建一个自己的 App', 'your-own-app'),
            guide('配置 App：名字、语言、权限文案', 'project-config'),
          ],
        },
        {
          text: group('App 和页面'),
          items: [
            guide('建窗口和处理场景', 'scenes-and-windows'),
            guide('处理 App 的生命周期', 'app-lifecycle'),
            guide('统一处理错误', 'handle-errors'),
            guide('处理打开 App 的链接', 'open-links'),
            guide('做一个页面', 'pages'),
            guide('在页面之间跳转', 'navigation'),
            guide('弹出一个模态页', 'modal-pages'),
            guide('做一组底部标签', 'tabs'),
            guide('在导航条上放按钮和标题', 'bar-buttons'),
            guide('弹出提示框和菜单', 'alerts'),
            guide('分享内容', 'share'),
          ],
        },
        {
          text: group('视图和布局'),
          items: [
            guide('在屏幕上摆放视图', 'views'),
            guide('用约束排版', 'auto-layout'),
            guide('把视图排成一行或一列', 'stack-views'),
            guide('做一个能滚动的页面', 'scrolling'),
            guide('做一个列表', 'lists'),
            guide('做模糊和玻璃效果', 'blur-and-glass'),
            guide('显示加载和进度', 'loading-and-progress'),
            guide('做一个工具条', 'toolbars'),
          ],
        },
        {
          text: group('文字、图片、颜色'),
          items: [
            guide('显示文字', 'labels'),
            guide('设置字体', 'fonts'),
            guide('显示带样式的文字', 'attributed-text'),
            guide('显示图片', 'images'),
            guide('设置颜色', 'colors'),
            guide('适配深色模式', 'dark-mode'),
          ],
        },
        {
          text: group('控件、输入和手势'),
          items: [
            guide('做一个按钮', 'buttons'),
            guide('处理控件的触摸', 'control-touches'),
            guide('做开关、滑块和步进器', 'switches-sliders-steppers'),
            guide('做分段选择和页码', 'segmented-and-page-controls'),
            guide('让用户选日期和时间', 'date-pickers'),
            guide('做一个输入框', 'text-fields'),
            guide('做一个多行输入框', 'multiline-text'),
            guide('做一个搜索框', 'search'),
            guide('响应手势', 'gestures'),
            guide('让读屏念对你的界面', 'accessibility'),
          ],
        },
        {
          text: group('图层和动画'),
          items: [
            guide('用图层画圆角、阴影、渐变和形状', 'layers'),
            guide('画一条路径', 'drawing-paths'),
            guide('让视图动起来', 'view-animations'),
            guide('做一个能打断的动画', 'interruptible-animations'),
            guide('做动画', 'animation'),
            guide('每一帧执行一次代码', 'frame-callback'),
          ],
        },
        {
          text: group('网络和网页'),
          items: [
            guide('从网络取数据', 'fetch'),
            guide('边下载边读响应', 'streaming-response'),
            guide('拼接和解析网址', 'urls'),
            guide('用 WebSocket 收发消息', 'websocket'),
            guide('显示网页', 'web-pages'),
            guide('让网页和 App 互发消息', 'web-page-messaging'),
            guide('管理网页的登录状态', 'web-login'),
          ],
        },
        {
          text: group('数据和工具'),
          items: [
            guide('保存用户设置', 'save-settings'),
            guide('读写文件', 'files'),
            guide('保存登录令牌', 'save-secrets'),
            guide('延迟和重复执行代码', 'timers'),
            guide('量一段代码花了多久', 'measure-time'),
            guide('生成随机数和唯一编号', 'random'),
            guide('在文字和字节之间转换', 'text-and-bytes'),
            guide('按地区显示数字和金额', 'format-numbers'),
            guide('按地区显示日期和时间', 'format-dates'),
          ],
        },
        {
          text: group('系统能力'),
          items: [
            guide('读设备和系统的信息', 'device-info'),
            guide('复制和粘贴', 'clipboard'),
            guide('让手机震一下', 'haptics'),
            guide('用面容 ID 确认身份', 'face-id'),
            guide('取用户的位置', 'get-location'),
            guide('发本地通知', 'local-notifications'),
            guide('远程推送', 'push-notifications'),
            guide('拍一张照片', 'take-photo'),
            guide('扫码', 'scanning'),
            guide('从相册选图、把图存进相册', 'pick-photos'),
            guide('让用户选联系人', 'pick-contact'),
            guide('申请跟踪授权', 'tracking-authorization'),
          ],
        },
        {
          text: group('原生模块'),
          items: [
            guide('从 JS 调原生模块', 'call-native-modules'),
            guide('写自己的原生模块', 'native-modules'),
          ],
        },
      ],
      [`${link}api/`]: [
        {
          text: group('开始'),
          items: [
            api('总览', ''),
            api('运行时怎么工作', 'how-it-works'),
            api('CLI 参考', 'cli'),
            api('核心和能力包', 'capabilities'),
            api('原生类', 'native-classes'),
            api('单位', 'units'),
            api('结构体', 'structs'),
            api('枚举', 'enums'),
          ],
        },
        {
          text: group('App 和事件'),
          items: [
            api('Application', 'application'),
            api('EventTarget', 'event-target'),
            api('Event', 'event'),
            api('ErrorEvent', 'error-event'),
            api('PromiseRejectionEvent', 'promise-rejection-event'),
            api('CustomEvent', 'custom-event'),
            api('DOMException', 'dom-exception'),
            api('NSError', 'ns-error'),
            api('OpenURLEvent', 'open-url-event'),
            api('SceneEvent', 'scene-event'),
            api('application.nativeModules', 'native-modules'),
            api('NativeModule', 'native-module'),
          ],
        },
        {
          text: group('窗口和页面'),
          items: [
            api('UIWindowScene', 'ui-window-scene'),
            api('UIWindowSceneGeometryChangeEvent', 'ui-window-scene-geometry-change-event'),
            api('UIWindowSceneGeometry', 'ui-window-scene-geometry'),
            api('UIWindowSceneGeometryPreferencesIOS', 'ui-window-scene-geometry-preferences-ios'),
            api('UIStatusBarManager', 'ui-status-bar-manager'),
            api('UISceneSession', 'ui-scene-session'),
            api('UIWindow', 'ui-window'),
            api('UIViewController', 'ui-view-controller'),
            api('UIViewControllerAppearanceEvent', 'ui-view-controller-appearance-event'),
            api('UINavigationController', 'ui-navigation-controller'),
            api('UINavigationControllerEvent', 'ui-navigation-controller-event'),
            api('UINavigationItem', 'ui-navigation-item'),
            api('UIBarItem', 'ui-bar-item'),
            api('UIBarButtonItem', 'ui-bar-button-item'),
            api('UITabBarController', 'ui-tab-bar-controller'),
            api('UITabBarControllerEvent', 'ui-tab-bar-controller-event'),
            api('UITabBar', 'ui-tab-bar'),
            api('UITabBarItem', 'ui-tab-bar-item'),
            api('UIAlertController', 'ui-alert-controller'),
            api('UIAlertAction', 'ui-alert-action'),
            api('UIActivityViewController', 'ui-activity-view-controller'),
            api('UIActivityViewControllerCompletionEvent', 'ui-activity-view-controller-completion-event'),
            api('UIPresentationController', 'ui-presentation-controller'),
            api('UIPopoverPresentationController', 'ui-popover-presentation-controller'),
            api('UISheetPresentationController', 'ui-sheet-presentation-controller'),
            api('UISheetPresentationControllerDetent', 'ui-sheet-presentation-controller-detent'),
            api('UISheetPresentationControllerDetentResolutionContext', 'ui-sheet-presentation-controller-detent-resolution-context'),
          ],
        },
        {
          text: group('视图和布局'),
          items: [
            api('UIView', 'ui-view'),
            api('NSLayoutConstraint', 'auto-layout'),
            api('NSLayoutAnchor', 'ns-layout-anchor'),
            api('NSLayoutXAxisAnchor', 'ns-layout-x-axis-anchor'),
            api('NSLayoutYAxisAnchor', 'ns-layout-y-axis-anchor'),
            api('NSLayoutDimension', 'ns-layout-dimension'),
            api('UILayoutGuide', 'ui-layout-guide'),
            api('UIKeyboardLayoutGuide', 'ui-keyboard-layout-guide'),
            api('UIStackView', 'ui-stack-view'),
            api('UIScrollView', 'ui-scroll-view'),
            api('UIScrollViewDragEndEvent', 'ui-scroll-view-drag-end-event'),
            api('UIVisualEffectView', 'ui-visual-effect-view'),
            api('UIVisualEffect', 'ui-visual-effect'),
            api('UIBlurEffect', 'ui-blur-effect'),
            api('UIVibrancyEffect', 'ui-vibrancy-effect'),
            api('UIGlassEffect', 'ui-glass-effect'),
            api('UIGlassContainerEffect', 'ui-glass-container-effect'),
            api('UIActivityIndicatorView', 'ui-activity-indicator-view'),
            api('UIProgressView', 'ui-progress-view'),
            api('UIToolbar', 'ui-toolbar'),
          ],
        },
        {
          text: group('结构体'),
          items: [
            api('CGPoint', 'cg-point'),
            api('CGSize', 'cg-size'),
            api('CGRect', 'cg-rect'),
            api('UIEdgeInsets', 'ui-edge-insets'),
            api('NSDirectionalEdgeInsets', 'ns-directional-edge-insets'),
            api('CGAffineTransform', 'cg-affine-transform'),
            api('CATransform3D', 'ca-transform-3d'),
            api('CAFrameRateRange', 'ca-frame-rate-range'),
            api('NSRange', 'ns-range'),
            api('CGVector', 'cg-vector'),
          ],
        },
        {
          text: group('列表'),
          items: [
            api('UICollectionView', 'ui-collection-view'),
            api('UICollectionViewItemEvent', 'ui-collection-view-item-event'),
            api('UICollectionViewDiffableDataSource', 'ui-collection-view-diffable-data-source'),
            api('NSDiffableDataSourceSnapshot', 'ns-diffable-data-source-snapshot'),
            api('NSIndexPath', 'ns-index-path'),
            api('UICollectionViewLayout', 'ui-collection-view-layout'),
            api('UICollectionViewCompositionalLayout', 'ui-collection-view-compositional-layout'),
            api('UICollectionLayoutListConfiguration', 'ui-collection-layout-list-configuration'),
            api('UICollectionReusableView', 'ui-collection-reusable-view'),
            api('UICollectionViewCell', 'ui-collection-view-cell'),
            api('UICollectionViewListCell', 'ui-collection-view-list-cell'),
            api('UIListContentConfiguration', 'ui-list-content-configuration'),
          ],
        },
        {
          text: group('文字、图片、颜色'),
          items: [
            api('UILabel', 'ui-label'),
            api('UIFont', 'ui-font'),
            api('UIImage', 'ui-image'),
            api('UIImageView', 'ui-image-view'),
            api('BarcodeDetector', 'barcode-detector'),
            api('UIColor', 'ui-color'),
            api('UITraitCollection', 'ui-trait-collection'),
            api('UITraitChangeEvent', 'ui-trait-change-event'),
            api('NSAttributedString', 'ns-attributed-string'),
            api('NSMutableAttributedString', 'ns-mutable-attributed-string'),
            api('NSParagraphStyle', 'ns-paragraph-style'),
            api('NSMutableParagraphStyle', 'ns-mutable-paragraph-style'),
            api('NSShadow', 'ns-shadow'),
            api('NSTextAttachment', 'ns-text-attachment'),
          ],
        },
        {
          text: group('控件和输入'),
          items: [
            api('UIControl', 'ui-control'),
            api('UIControlTouchEvent', 'ui-control-touch-event'),
            api('UIButton', 'ui-button'),
            api('UISwitch', 'ui-switch'),
            api('UISlider', 'ui-slider'),
            api('UIStepper', 'ui-stepper'),
            api('UISegmentedControl', 'ui-segmented-control'),
            api('UIPageControl', 'ui-page-control'),
            api('UIDatePicker', 'ui-date-picker'),
            api('UIColorWell', 'system-controls'),
            api('UITextField', 'ui-text-field'),
            api('UITextView', 'ui-text-view'),
            api('UITextBeforeInputEvent', 'ui-text-before-input-event'),
            api('UITextViewLinkClickEvent', 'ui-text-view-link-click-event'),
            api('NSTextContainer', 'ns-text-container'),
            api('UISearchBar', 'ui-search-bar'),
          ],
        },
        {
          text: group('手势'),
          items: [
            api('UIGestureRecognizer', 'ui-gesture-recognizer'),
            api('UIGestureRecognizerEvent', 'ui-gesture-recognizer-event'),
            api('UITapGestureRecognizer', 'ui-tap-gesture-recognizer'),
            api('UILongPressGestureRecognizer', 'ui-long-press-gesture-recognizer'),
            api('UIPanGestureRecognizer', 'ui-pan-gesture-recognizer'),
            api('UIPanGestureRecognizerEvent', 'ui-pan-gesture-recognizer-event'),
            api('UIPinchGestureRecognizer', 'ui-pinch-gesture-recognizer'),
            api('UIPinchGestureRecognizerEvent', 'ui-pinch-gesture-recognizer-event'),
            api('UIRotationGestureRecognizer', 'ui-rotation-gesture-recognizer'),
            api('UIRotationGestureRecognizerEvent', 'ui-rotation-gesture-recognizer-event'),
            api('UISwipeGestureRecognizer', 'ui-swipe-gesture-recognizer'),
            api('UIScreenEdgePanGestureRecognizer', 'ui-screen-edge-pan-gesture-recognizer'),
          ],
        },
        {
          text: group('图层和动画'),
          items: [
            api('CALayer', 'ca-layer'),
            api('CAGradientLayer', 'ca-gradient-layer'),
            api('CAShapeLayer', 'ca-shape-layer'),
            api('UIBezierPath', 'ui-bezier-path'),
            api('CAAnimation', 'ca-animation'),
            api('CAAnimationEvent', 'ca-animation-event'),
            api('CAPropertyAnimation', 'ca-property-animation'),
            api('CABasicAnimation', 'ca-basic-animation'),
            api('CAKeyframeAnimation', 'ca-keyframe-animation'),
            api('CASpringAnimation', 'ca-spring-animation'),
            api('CAAnimationGroup', 'ca-animation-group'),
            api('CAMediaTimingFunction', 'ca-media-timing-function'),
            api('CATransaction', 'ca-transaction'),
            api('CADisplayLink', 'ca-display-link'),
            api('CADisplayLinkEvent', 'ca-display-link-event'),
            api('NSRunLoop', 'ns-run-loop'),
            api('UIViewPropertyAnimator', 'ui-view-property-animator'),
            api('UIViewAnimatingEvent', 'ui-view-animating-event'),
            api('UICubicTimingParameters', 'ui-cubic-timing-parameters'),
            api('UISpringTimingParameters', 'ui-spring-timing-parameters'),
          ],
        },
        {
          text: group('网络'),
          items: [
            api('fetch()', 'fetch'),
            api('Request', 'request'),
            api('Response', 'response'),
            api('Headers', 'headers'),
            api('Blob', 'blob'),
            api('ReadableStream', 'readable-stream'),
            api('ReadableStreamDefaultReader', 'readable-stream-default-reader'),
            api('AbortController', 'abort-controller'),
            api('AbortSignal', 'abort-signal'),
            api('URL', 'url'),
            api('URLSearchParams', 'url-search-params'),
            api('WebSocket', 'websocket'),
            api('MessageEvent', 'message-event'),
            api('CloseEvent', 'close-event'),
            api('application.network', 'network'),
          ],
        },
        {
          text: group('网页'),
          items: [
            api('WKWebView', 'wk-web-view'),
            api('WKWebViewConfiguration', 'wk-web-view-configuration'),
            api('WKWebpagePreferences', 'wk-webpage-preferences'),
            api('WKUserContentController', 'wk-user-content-controller'),
            api('WKUserScript', 'wk-user-script'),
            api('WKWebsiteDataStore', 'wk-website-data-store'),
            api('WKHTTPCookieStore', 'wk-http-cookie-store'),
            api('NSHTTPCookie', 'ns-http-cookie'),
            api('WKScriptMessageEvent', 'wk-script-message-event'),
            api('WKNavigationActionEvent', 'wk-navigation-action-event'),
            api('WKNavigationCommitEvent', 'wk-navigation-commit-event'),
            api('WKNavigationFailEvent', 'wk-navigation-fail-event'),
          ],
        },
        {
          text: group('运行时的全局'),
          items: [
            api('定时器', 'timers'),
            api('performance', 'performance'),
            api('Intl.NumberFormat', 'intl'),
            api('Intl.DateTimeFormat', 'intl-date'),
            api('Intl.PluralRules', 'intl-plural'),
            api('NSLocale', 'ns-locale'),
            api('crypto', 'crypto'),
            api('SubtleCrypto', 'subtle-crypto'),
            api('CryptoKey', 'crypto-key'),
            api('TextEncoder', 'text-encoder'),
            api('TextDecoder', 'text-decoder'),
            api('atob、btoa、structuredClone', 'web-globals'),
          ],
        },
        {
          text: group('存储'),
          items: [
            api('application.storage', 'storage'),
            api('application.fileSystem', 'filesystem'),
            api('NSBundle', 'ns-bundle'),
          ],
        },
        {
          text: group('系统能力'),
          items: [
            api('UIDevice', 'ui-device'),
            api('uname()', 'uname'),
            api('UIScreen', 'ui-screen'),
            api('UIScreenKeyboardEvent', 'ui-screen-keyboard-event'),
            api('UIScreenMode', 'ui-screen-mode'),
            api('UIPasteboard', 'ui-pasteboard'),
            api('UIPasteboardChangeEvent', 'ui-pasteboard-change-event'),
            api('DDMatch', 'dd-match'),
            api('DDMatchLink', 'dd-match-link'),
            api('DDMatchPhoneNumber', 'dd-match-phone-number'),
            api('DDMatchEmailAddress', 'dd-match-email-address'),
            api('DDMatchPostalAddress', 'dd-match-postal-address'),
            api('DDMatchCalendarEvent', 'dd-match-calendar-event'),
            api('DDMatchShipmentTrackingNumber', 'dd-match-shipment-tracking-number'),
            api('DDMatchFlightNumber', 'dd-match-flight-number'),
            api('DDMatchMoneyAmount', 'dd-match-money-amount'),
            api('UIFeedbackGenerator', 'ui-feedback-generator'),
            api('UIImpactFeedbackGenerator', 'ui-impact-feedback-generator'),
            api('UISelectionFeedbackGenerator', 'ui-selection-feedback-generator'),
            api('UINotificationFeedbackGenerator', 'ui-notification-feedback-generator'),
          ],
        },
        {
          text: group('能力包（要单独安装）'),
          items: [
            api('application.keychain', 'keychain'),
            api('LAContext', 'la-context'),
            api('CLLocationManager', 'cl-location-manager'),
            api('CLLocationUpdateEvent', 'cl-location-update-event'),
            api('CLLocationErrorEvent', 'cl-location-error-event'),
            api('CLLocation', 'cl-location'),
            api('CLLocationCoordinate2D', 'cl-location-coordinate-2d'),
            api('CLLocationError', 'cl-location-error'),
            api('UNUserNotificationCenter', 'un-user-notification-center'),
            api('UNNotificationPresentEvent', 'un-notification-present-event'),
            api('UNNotificationResponseEvent', 'un-notification-response-event'),
            api('UNNotificationRequest', 'un-notification-request'),
            api('UNNotificationContent', 'un-notification-content'),
            api('UNMutableNotificationContent', 'un-mutable-notification-content'),
            api('UNNotificationSound', 'un-notification-sound'),
            api('UNNotificationTrigger', 'un-notification-trigger'),
            api('UNTimeIntervalNotificationTrigger', 'un-time-interval-notification-trigger'),
            api('UNCalendarNotificationTrigger', 'un-calendar-notification-trigger'),
            api('UNPushNotificationTrigger', 'un-push-notification-trigger'),
            api('UNNotification', 'un-notification'),
            api('UNNotificationResponse', 'un-notification-response'),
            api('UNNotificationSettings', 'un-notification-settings'),
            api('RemoteNotifications', 'remote-notifications'),
            api('PushEvent', 'push-event'),
            api('UIImagePickerController', 'ui-image-picker-controller'),
            api('UIImagePickerControllerMediaEvent', 'ui-image-picker-controller-media-event'),
            api('AVCaptureSession', 'av-capture-session'),
            api('AVCaptureSessionInterruptEvent', 'av-capture-session-interrupt-event'),
            api('AVCaptureSessionRuntimeErrorEvent', 'av-capture-session-runtime-error-event'),
            api('AVCaptureDevice', 'av-capture-device'),
            api('AVCaptureInput', 'av-capture-input'),
            api('AVCaptureDeviceInput', 'av-capture-device-input'),
            api('AVCaptureOutput', 'av-capture-output'),
            api('AVCaptureMetadataOutput', 'av-capture-metadata-output'),
            api('AVCaptureMetadataOutputDetectEvent', 'av-capture-metadata-output-detect-event'),
            api('AVMetadataObject', 'av-metadata-object'),
            api('AVMetadataMachineReadableCodeObject', 'av-metadata-machine-readable-code-object'),
            api('AVCaptureVideoPreviewLayer', 'av-capture-video-preview-layer'),
            api('PHPickerViewController', 'photos'),
            api('PHPickerViewControllerFinishEvent', 'ph-picker-view-controller-finish-event'),
            api('PHPickerConfiguration', 'ph-picker-configuration'),
            api('PHPickerFilter', 'ph-picker-filter'),
            api('PHPickerResult', 'ph-picker-result'),
            api('NSItemProvider', 'ns-item-provider'),
            api('PHPhotoLibrary', 'ph-photo-library'),
            api('CNContactPickerViewController', 'contacts'),
            api('CNContactPickerContactEvent', 'cn-contact-picker-contact-event'),
            api('CNContactPickerContactsEvent', 'cn-contact-picker-contacts-event'),
            api('CNContactPickerContactPropertyEvent', 'cn-contact-picker-contact-property-event'),
            api('CNContact', 'cn-contact'),
            api('CNLabeledValue', 'cn-labeled-value'),
            api('CNPhoneNumber', 'cn-phone-number'),
            api('CNContactProperty', 'cn-contact-property'),
            api('CNContactFormatter', 'cn-contact-formatter'),
            api('ATTrackingManager', 'app-tracking-transparency'),
            api('ASIdentifierManager', 'as-identifier-manager'),
          ],
        },
      ],
      ...classSidebars,
  };
}

// The Android docs: docs/android/api and docs/android/guides (English in docs/en/android/…).
// Group titles whose English differs on Android (an Android page is an activity, not a view controller)
const GROUP_EN_ANDROID = {
  'App 和页面': 'App and activities',
};

function androidSidebar(lang) {
  const { api, guide, group: baseGroup, link, classSidebars } = helpers(lang, 'android/');
  const group = (text) => (lang === 'en' ? GROUP_EN_ANDROID[text] ?? baseGroup(text) : text);
  return {
    [`${link}guides/`]: [
      {
        text: group('开始'),
        items: [
          guide('总览', ''),
          guide('建一个 Android App', 'your-own-app'),
          guide('配置 App：名字、图标、启动屏、语言', 'project-config'),
        ],
      },
      {
        text: group('App 和页面'),
        items: [
          guide('处理页面和它的生命周期', 'activities'),
          guide('处理返回键和返回手势', 'back'),
          guide('处理打开 App 的链接', 'open-links'),
          guide('申请运行时权限', 'permissions'),
          guide('统一处理错误', 'handle-errors'),
          guide('用视图拼弹窗和菜单', 'overlays'),
        ],
      },
      {
        text: group('视图和布局'),
        items: [
          guide('在屏幕上摆放视图', 'views'),
          guide('用布局容器排版', 'layouts'),
          guide('避开系统栏和刘海', 'window-insets'),
          guide('做一个能滚动的页面', 'scrolling'),
          guide('做一个列表', 'lists'),
          guide('拖动排序和滑动删除', 'list-drag-and-swipe'),
        ],
      },
      {
        text: group('文字、图片、外观'),
        items: [
          guide('显示文字', 'text'),
          guide('显示图片', 'images'),
          guide('设置背景、圆角、边框和阴影', 'appearance'),
        ],
      },
      {
        text: group('触摸和输入'),
        items: [
          guide('响应触摸和手势', 'touch'),
          guide('做一个输入框', 'text-input'),
          guide('跟着键盘移动界面', 'keyboard'),
        ],
      },
      {
        text: group('动画'),
        items: [
          guide('让视图动起来', 'animation'),
        ],
      },
      {
        text: group('网页'),
        items: [
          guide('显示网页', 'web-pages'),
          guide('让网页和 App 互发消息', 'web-page-messaging'),
          guide('管理网页的登录状态', 'web-login'),
        ],
      },
      {
        text: group('数据'),
        items: [
          guide('保存用户设置', 'save-settings'),
          guide('读写文件', 'files'),
        ],
      },
      {
        text: group('系统能力'),
        items: [
          guide('用指纹、人脸或锁屏密码验证用户', 'biometrics'),
          guide('让用户选照片，把图片存进相册', 'photos'),
          guide('获取位置', 'location'),
          guide('发通知', 'notifications'),
        ],
      },
      {
        text: group('无障碍'),
        items: [
          guide('让读屏念对你的界面', 'accessibility'),
        ],
      },
      {
        text: group('原生模块'),
        items: [
          guide('写自己的原生模块', 'native-modules'),
          guide('从 JS 调原生模块', 'call-native-modules'),
        ],
      },
      {
        text: group('Web 标准'),
        items: [
          guide('从网络取数据', 'fetch'),
          guide('边下载边读响应', 'streaming-response'),
          guide('拼接和解析网址', 'urls'),
          guide('用 WebSocket 收发消息', 'websocket'),
          guide('延迟和重复执行代码', 'timers'),
          guide('量一段代码花了多久', 'measure-time'),
          guide('生成随机数和唯一编号', 'random'),
          guide('在文字和字节之间转换', 'text-and-bytes'),
          guide('按地区显示数字和金额', 'format-numbers'),
          guide('按地区显示日期和时间', 'format-dates'),
        ],
      },
    ],
    [`${link}api/`]: [
      {
        text: group('开始'),
        items: [
          api('总览', ''),
          api('运行时怎么工作', 'how-it-works'),
          api('CLI 参考', 'cli'),
          api('原生类', 'native-classes'),
          api('单位', 'units'),
          api('枚举', 'enums'),
          api('颜色', 'colors'),
        ],
      },
      {
        text: group('App 和页面'),
        items: [
          api('Application', 'application'),
          api('ActivityEvent', 'activity-event'),
          api('OpenURLEvent', 'open-url-event'),
          api('TrimMemoryEvent', 'trim-memory-event'),
          api('Activity', 'activity'),
          api('BackEvent', 'back-event'),
          api('Choreographer', 'choreographer'),
          api('WindowInsets', 'window-insets'),
          api('WindowInsetsType', 'window-insets-type'),
          api('WindowInsetsEvent', 'window-insets-event'),
          api('WindowInsetsController', 'window-insets-controller'),
          api('Insets', 'insets'),
          api('WindowInsetsAnimation', 'window-insets-animation'),
          api('WindowInsetsAnimationEvent', 'window-insets-animation-event'),
          api('WindowInsetsAnimationProgressEvent', 'window-insets-animation-progress-event'),
        ],
      },
      {
        text: group('视图和布局'),
        items: [
          api('View', 'view'),
          api('ViewGroup', 'view-group'),
          api('LinearLayout', 'linear-layout'),
          api('FrameLayout', 'frame-layout'),
          api('ConstraintLayout', 'constraint-layout'),
          api('ScrollView', 'scroll-view'),
          api('HorizontalScrollView', 'horizontal-scroll-view'),
          api('ScrollEvent', 'scroll-event'),
          api('LayoutParams', 'layout-params'),
          api('MarginLayoutParams', 'margin-layout-params'),
          api('LinearLayoutParams', 'linear-layout-params'),
          api('FrameLayoutParams', 'frame-layout-params'),
          api('ConstraintLayoutParams', 'constraint-layout-params'),
          api('Gravity', 'gravity'),
        ],
      },
      {
        text: group('列表'),
        items: [
          api('RecyclerView', 'recycler-view'),
          api('RecyclerAdapter', 'recycler-adapter'),
          api('RecyclerLayoutManager', 'recycler-layout-manager'),
          api('LinearLayoutManager', 'linear-layout-manager'),
          api('GridLayoutManager', 'grid-layout-manager'),
          api('StaggeredGridLayoutManager', 'staggered-grid-layout-manager'),
          api('StaggeredGridLayoutManagerParams', 'staggered-grid-layout-manager-params'),
          api('ScrollStateEvent', 'scroll-state-event'),
          api('RecyclerItemDecoration', 'recycler-item-decoration'),
          api('DividerItemDecoration', 'divider-item-decoration'),
          api('RecyclerItemAnimator', 'recycler-item-animator'),
          api('DefaultItemAnimator', 'default-item-animator'),
          api('SnapHelper', 'snap-helper'),
          api('LinearSnapHelper', 'linear-snap-helper'),
          api('PagerSnapHelper', 'pager-snap-helper'),
          api('ItemTouchHelper', 'item-touch-helper'),
        ],
      },
      {
        text: group('文字、图片、外观'),
        items: [
          api('TextView', 'text-view'),
          api('Typeface', 'typeface'),
          api('SpannableStringBuilder', 'spannable-string-builder'),
          api('ForegroundColorSpan', 'foreground-color-span'),
          api('BackgroundColorSpan', 'background-color-span'),
          api('AbsoluteSizeSpan', 'absolute-size-span'),
          api('RelativeSizeSpan', 'relative-size-span'),
          api('StyleSpan', 'style-span'),
          api('UnderlineSpan', 'underline-span'),
          api('StrikethroughSpan', 'strikethrough-span'),
          api('TypefaceSpan', 'typeface-span'),
          api('ClickableSpan', 'clickable-span'),
          api('ImageView', 'image-view'),
          api('AImageDecoder', 'a-image-decoder'),
          api('BitmapFactory', 'bitmap-factory'),
          api('Bitmap', 'bitmap'),
          api('Rect', 'rect'),
          api('RectF', 'rect-f'),
          api('Matrix', 'matrix'),
          api('Color', 'color'),
          api('ColorStateList', 'color-state-list'),
          api('Drawable', 'drawable'),
          api('ColorDrawable', 'color-drawable'),
          api('GradientDrawable', 'gradient-drawable'),
          api('BitmapDrawable', 'bitmap-drawable'),
          api('AnimatedImageDrawable', 'animated-image-drawable'),
          api('Canvas', 'canvas'),
          api('Paint', 'paint'),
          api('Path', 'path'),
          api('Shader', 'shader'),
          api('LinearGradient', 'linear-gradient'),
          api('RadialGradient', 'radial-gradient'),
          api('SweepGradient', 'sweep-gradient'),
          api('BitmapShader', 'bitmap-shader'),
          api('ComposeShader', 'compose-shader'),
          api('ColorFilter', 'color-filter'),
          api('PorterDuffColorFilter', 'porter-duff-color-filter'),
          api('ColorMatrix', 'color-matrix'),
          api('ColorMatrixColorFilter', 'color-matrix-color-filter'),
          api('MaskFilter', 'mask-filter'),
          api('BlurMaskFilter', 'blur-mask-filter'),
        ],
      },
      {
        text: group('触摸和输入'),
        items: [
          api('MotionEvent', 'motion-event'),
          api('TouchInterceptEvent', 'touch-intercept-event'),
          api('EditText', 'edit-text'),
          api('InputType', 'input-type'),
          api('EditorInfo', 'editor-info'),
          api('InputEvent', 'input-event'),
          api('EditorActionEvent', 'editor-action-event'),
          api('ReceiveContentEvent', 'receive-content-event'),
        ],
      },
      {
        text: group('动画'),
        items: [
          api('requestAnimationFrame()', 'request-animation-frame'),
          api('Animator', 'animator'),
          api('ValueAnimator', 'value-animator'),
          api('ObjectAnimator', 'object-animator'),
          api('BaseInterpolator', 'base-interpolator'),
          api('LinearInterpolator', 'linear-interpolator'),
          api('AccelerateInterpolator', 'accelerate-interpolator'),
          api('DecelerateInterpolator', 'decelerate-interpolator'),
          api('AccelerateDecelerateInterpolator', 'accelerate-decelerate-interpolator'),
          api('AnticipateInterpolator', 'anticipate-interpolator'),
          api('OvershootInterpolator', 'overshoot-interpolator'),
          api('AnticipateOvershootInterpolator', 'anticipate-overshoot-interpolator'),
          api('BounceInterpolator', 'bounce-interpolator'),
          api('CycleInterpolator', 'cycle-interpolator'),
          api('PathInterpolator', 'path-interpolator'),
        ],
      },
      {
        text: group('网页'),
        items: [
          api('WebView', 'web-view'),
          api('WebSettings', 'web-settings'),
          api('CookieManager', 'cookie-manager'),
          api('WebStorage', 'web-storage'),
          api('WebBackForwardList', 'web-back-forward-list'),
          api('WebHistoryItem', 'web-history-item'),
          api('WebMessage', 'web-message'),
          api('WebMessagePort', 'web-message-port'),
          api('WebResourceRequestEvent', 'web-resource-request-event'),
          api('WebViewPageEvent', 'web-view-page-event'),
          api('WebViewErrorEvent', 'web-view-error-event'),
          api('WebViewHttpErrorEvent', 'web-view-http-error-event'),
          api('WebViewRenderProcessGoneEvent', 'web-view-render-process-gone-event'),
          api('WebViewTitleEvent', 'web-view-title-event'),
          api('WebViewProgressEvent', 'web-view-progress-event'),
          api('WebViewConsoleMessageEvent', 'web-view-console-message-event'),
          api('WebViewCreateWindowEvent', 'web-view-create-window-event'),
          api('WebMessageEvent', 'web-message-event'),
        ],
      },
      {
        text: group('数据'),
        items: [
          api('SharedPreferences', 'shared-preferences'),
          api('SharedPreferencesChangeEvent', 'shared-preferences-change-event'),
          api('KeyStore', 'key-store'),
          api('FileSystem', 'file-system'),
          api('ContentResolver', 'content-resolver'),
          api('MediaStore', 'media-store'),
        ],
      },
      {
        text: group('系统能力'),
        items: [
          api('ClipboardManager', 'clipboard-manager'),
          api('ClipData', 'clip-data'),
          api('ClipDescription', 'clip-description'),
          api('Build', 'build'),
          api('AutofillManager', 'autofill-manager'),
          api('BiometricManager', 'biometric-manager'),
          api('BiometricAuthHelpEvent', 'biometric-auth-help-event'),
          api('LocationManager', 'location-manager'),
          api('ALocation', 'a-location'),
          api('LocationChangeEvent', 'location-change-event'),
          api('NotificationManager', 'notification-manager'),
          api('NotificationChannel', 'notification-channel'),
          api('ANotification', 'a-notification'),
          api('NotificationEvent', 'notification-event'),
          api('ChannelBlockChangeEvent', 'channel-block-change-event'),
          api('ConnectivityManager', 'connectivity-manager'),
          api('Network', 'network'),
          api('NetworkCapabilities', 'network-capabilities'),
          api('NetworkEvent', 'network-event'),
          api('NetworkCapabilitiesEvent', 'network-capabilities-event'),
          api('NetworkBlockedEvent', 'network-blocked-event'),
          api('Toast', 'toast'),
        ],
      },
      {
        text: group('无障碍'),
        items: [
          api('AccessibilityManager', 'accessibility-manager'),
          api('AccessibilityActionEvent', 'accessibility-action-event'),
        ],
      },
      {
        text: group('原生模块'),
        items: [
          api('application.nativeModules', 'native-modules'),
          api('NativeModule', 'native-module'),
        ],
      },
      {
        text: group('Web 标准'),
        items: [
          api('EventTarget', 'event-target'),
          api('Event', 'event'),
          api('CustomEvent', 'custom-event'),
          api('ErrorEvent', 'error-event'),
          api('PromiseRejectionEvent', 'promise-rejection-event'),
          api('DOMException', 'dom-exception'),
          api('fetch()', 'fetch'),
          api('Request', 'request'),
          api('Response', 'response'),
          api('Headers', 'headers'),
          api('Blob', 'blob'),
          api('ReadableStream', 'readable-stream'),
          api('ReadableStreamDefaultReader', 'readable-stream-default-reader'),
          api('AbortController', 'abort-controller'),
          api('AbortSignal', 'abort-signal'),
          api('URL', 'url'),
          api('URLSearchParams', 'url-search-params'),
          api('WebSocket', 'websocket'),
          api('MessageEvent', 'message-event'),
          api('CloseEvent', 'close-event'),
          api('定时器', 'timers'),
          api('performance', 'performance'),
          api('Intl.NumberFormat', 'intl'),
          api('Intl.DateTimeFormat', 'intl-date'),
          api('Intl.PluralRules', 'intl-plural'),
          api('crypto', 'crypto'),
          api('SubtleCrypto', 'subtle-crypto'),
          api('CryptoKey', 'crypto-key'),
          api('TextEncoder', 'text-encoder'),
          api('TextDecoder', 'text-decoder'),
          api('atob、btoa、structuredClone', 'web-globals'),
        ],
      },
    ],
    ...classSidebars,
  };
}

function macosSidebar(lang) {
  const { api, guide, group, link } = helpers(lang, 'macos/');
  return {
    [`${link}guides/`]: [
      {
        text: group('开始'),
        items: [
          guide('总览', ''),
          guide('建一个自己的 App', 'your-own-app'),
          guide('配置 App：图标、语言与权限', 'project-config'),
        ],
      },
      {
        text: group('窗口与生命周期'),
        items: [guide('生命周期、窗口与状态栏', 'app-lifecycle-and-windows')],
      },
      {
        text: group('视图和布局'),
        items: [guide('视图、布局与列表', 'views-layout-and-lists')],
      },
      {
        text: group('控件、输入与拖放'),
        items: [guide('控件、输入、面板与拖放', 'input-dragging-and-menus')],
      },
      {
        text: group('网页'),
        items: [guide('显示网页与双向通信', 'web-pages')],
      },
      {
        text: group('图层和动画'),
        items: [guide('动画、图层与帧同步', 'animation-and-graphics')],
      },
      {
        text: group('原生模块'),
        items: [guide('写自己的 macOS 原生模块', 'native-modules')],
      },
    ],
    [`${link}api/`]: [
      {
        text: group('开始'),
        items: [
          api('总览', ''),
          api('CLI 参考', 'cli'),
        ],
      },
      {
        text: group('App 和事件'),
        items: [
          api('Application / application', 'application'),
          api('WKWebView 与 WebKit 相关类', 'wk-web-view'),
          api('nativeModules（原生模块接口）', 'native-modules'),
        ],
      },
    ],
  };
}

// Each site has its own base, source root, URL rewrites and sidebar:
//
//   home     docs/index.md, docs/en/index.md                 /nacre/          /nacre/zh/
//   ios      docs/ios/…, docs/en/ios/…                       /nacre/ios/      /nacre/ios/zh/
//   android  docs/android/…, docs/en/android/…               /nacre/android/  /nacre/android/zh/
//   macos    docs/macos/…, docs/en/macos/…                   /nacre/macos/    /nacre/macos/zh/
//
// NACRE_SITE picks the site (docs/build.mjs builds all sites). The platforms have different
// APIs, so each has its own navigation, sidebar and search, and a relative link never crosses
// from one site to another (docs/check-links.sh checks this). Links between sites are absolute
// URLs on ORIGIN; set NACRE_ORIGIN to preview the merged build locally.

const BUILDERS = { ios: iosSidebar, android: androidSidebar, macos: macosSidebar };
const cache = new Map();

function prefixGroups(groups, platform) {
  const base = '/nacre/' + platform;
  return groups.map((g) => ({
    text: g.text,
    link: g.link ? base + g.link : undefined,
    items: (g.items || []).map((it) => ({
      text: it.text,
      link: base + it.link,
    })),
  }));
}

export function getPlatformSidebars(platform, lang) {
  const key = platform + ':' + lang;
  if (!cache.has(key)) {
    const raw = BUILDERS[platform](lang);
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      out['/nacre/' + platform + k] = prefixGroups(v, platform);
    }
    cache.set(key, out);
  }
  return cache.get(key);
}

export function resolveSidebar(platform, lang, urlPath) {
  const map = getPlatformSidebars(platform, lang);
  // Match longest prefix first (so /nacre/ios/api/ui-view/ wins over /nacre/ios/api/)
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  const norm = urlPath.replace(/\.html$/, '');
  for (const k of keys) {
    if (norm === k || norm.startsWith(k) || (k.endsWith('/') && norm + '/' === k)) {
      const groups = map[k];
      const flat = [];
      for (const g of groups) {
        for (const it of g.items || []) flat.push(it);
      }
      const idx = flat.findIndex((it) => {
        const a = it.link.replace(/\/$/, '');
        const b = norm.replace(/\/$/, '');
        return a === b;
      });
      return {
        groups,
        prev: idx > 0 ? flat[idx - 1] : null,
        next: idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null,
        isMemberSidebar: groups.length === 1 && Boolean(groups[0].link),
        parentClass: groups.length === 1 && groups[0].link ? { text: groups[0].text, link: groups[0].link } : null,
      };
    }
  }
  return { groups: [], prev: null, next: null, isMemberSidebar: false, parentClass: null };
}
