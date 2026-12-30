// Home page copy, in Chinese and English. The keys correspond one to one; change one side and
// you must change the other.
// The home page is built from components, which check-translation.py can't check, so this file
// keeps itself aligned.

export default {
  en: {
    hero: {
      badge: 'v0.2.0 · iOS · Android · macOS',
      motto: 'Node.js for servers · Browsers for the web · ',
      mottoAccent: 'Nacre for apps',
      title1: 'Write native apps',
      title2: 'in ',
      titleSheen: 'JavaScript',
      lead: 'Call the native classes of iOS, Android, and macOS straight from JavaScript. No wrapper layer, no WebView shell — every view on screen is a real native view.',
      start: 'Get started',
      github: 'GitHub',
      docs: 'Docs',
      ios: 'iOS docs',
      android: 'Android docs',
      macos: 'macOS docs',
      preview: 'What this code shows',
      tapHint: 'Click to try',
      nativeTree: 'Live native views',
      reactNote: 'Plain React + custom reconciler → real native views',
    },
    demo: {
      eyebrow: 'How it feels',
      title: 'Write JS. See native.',
      sub: 'The same small app, written for iOS and for Android. Each line becomes a real native view on the iPhone on the left and the Android phone on the right.',
      captions: {
        page: 'When the system is ready, each app gets a page: a UIViewController in the scene\'s window on iOS, the Activity the system created on Android.',
        label: 'The title is a real native text view: a UILabel and a TextView.',
        button: 'The system draws the pressed look: the iOS button dims, and Android draws a ripple.',
        tap: 'A tap is an event, delivered to your listener in JS.',
      },
      replay: 'Replay',
    },
    pillars: {
      eyebrow: 'Why Nacre',
      title: 'Nothing new to learn twice',
      sub: 'Native capabilities, with the JavaScript you already write.',
      items: [
        { tag: '01 · native', title: 'Native classes, directly', text: 'Native classes keep their own names, so the platform’s own docs still apply. No wrapper components in between.' },
        { tag: '02 · web', title: 'The web APIs you know', text: 'fetch, URL, WebSocket, TextEncoder, Intl, console. The same APIs you use in the browser.' },
        { tag: '03 · types', title: 'Typed end to end', text: 'Every class, property, and event comes with TypeScript types. Autocomplete in the editor, typos caught before you run.' },
      ],
    },
    rule: {
      tag: '05 · the hard rule',
      title: 'The native layer orchestrates nothing',
      text: 'Everything that decides what the app does lives in your JS. The native side is limited to three kinds of code:',
      items: [['Host shell', 'starts the runtime and forwards system events'], ['Runtime', 'V8, the event loop, memory'], ['Capability bindings', 'expose the platform’s APIs to JS']],
    },
    runtime: {
      eyebrow: 'Under the hood',
      title: 'One runtime between your code and the platform',
      sub: 'Layer on layer, the way nacre builds a pearl.',
      layers: [['Your JavaScript', 'main.js'], ['Nacre runtime', 'engine · web APIs · bridge'], ['Native UI', 'the platform’s own views']],
      steps: [
        ['Your JavaScript', 'Bundled into the app and run on the device. No server, no web page.'],
        ['Nacre runtime', 'A JavaScript engine, the web APIs, and a bridge to the native classes.'],
        ['The platform’s native UI', 'What appears on screen is the system’s own views, with the system’s own feel.'],
        ['Events come back as JS events', 'Taps, the keyboard, the app lifecycle. You listen with addEventListener.'],
      ],
    },
    caps: {
      eyebrow: 'What you can build',
      title: 'Everything a real app needs',
      sub: { ios: 'The core comes with the runtime. Capabilities that need a permission are separate packages: install the ones you use.', android: 'All of it comes with the runtime.', macos: 'AppKit windows, views, controls, and menus, all with the runtime.' },
      core: 'Built in',
      coreNote: 'no extra install',
      pkgs: 'Capability packages',
      pkgsNote: 'install only what you use',
    },
    start: {
      eyebrow: 'Get started',
      title: 'Three commands to a running app',
      sub: 'A plain npm project with a main.js.',
      steps: {
        ios: [
          ['Create', 'Scaffolds the project and writes main.js.'],
          ['Install and run', 'Installs the runtime packages from GitHub Releases, then runs nacre run (calling nacre generate when needed) and launches in the simulator.'],
          ['Check', 'Runs TypeScript over your JavaScript before you build.'],
        ],
        android: [
          ['Create', 'Scaffolds the project and writes main.js.'],
          ['Install and run', 'Installs the runtime packages from GitHub Releases, then runs nacre run (calling nacre generate when needed) on your phone or emulator.'],
          ['Check', 'Runs TypeScript over your JavaScript before you build.'],
        ],
        macos: [
          ['Create', 'Scaffolds the project and writes main.js.'],
          ['Install and run', 'Installs the runtime packages from GitHub Releases, then runs nacre run (calling nacre generate when needed) and opens the app window on your Mac.'],
          ['Check', 'Runs TypeScript over your JavaScript before you build.'],
        ],
      },
      copy: 'Copy',
      copied: 'Copied',
      guide: 'Read the full walkthrough',
    },
    proof: {
      eyebrow: 'Tested',
      title: 'Checked on a real iPhone and Android phone before every release',
      sub: 'More than 7,000 assertions on iOS and 4,600 on Android, run on real devices in both Debug and Release builds.',
    },
    // The result of one measurement, hard-coded here: iPhone 14, iOS 27.2, Release build, a
    // 1000-row UICollectionView list page; memory and scroll hitches measured with Instruments.
    // Update by hand if the numbers change
    perf: {
      eyebrow: 'Performance',
      title: 'A 1,000-row list on an iPhone 14',
      items: [
        ['19 MB', 'Memory with the list at rest; it stays at 18–20 MB through 30 seconds of scrolling'],
        ['60 fps', 'Scrolling steadily for 30 seconds, with one dropped frame'],
        ['14.8 MB', 'Install size of the whole app, runtime included'],
      ],
      note: 'iPhone 14, iOS 27.2, Release build.',
    },
    stats: ['native classes with a full reference, across all platforms', 'member pages, one per property, method, and event', 'step-by-step guides', 'capability packages, installed only when you need them'],
    end: { title: 'Build your first app', sub: 'Start with one button.' },
    footer: {
      cols: [
        { title: 'iOS', links: [['Get started', 'ios:guides/your-own-app'], ['Guides', 'ios:guides/'], ['API reference', 'ios:api/'], ['Core and packages', 'ios:api/capabilities']] },
        { title: 'Android', links: [['Get started', 'android:guides/your-own-app'], ['Guides', 'android:guides/'], ['API reference', 'android:api/']] },
        { title: 'macOS', links: [['Get started', 'macos:guides/your-own-app'], ['Guides', 'macos:guides/'], ['API reference', 'macos:api/']] },
        { title: 'Community', links: [['GitHub', 'https://github.com/nacrejs/nacre'], ['Ask a question or report a bug', 'https://github.com/nacrejs/nacre/issues']] },
        { title: 'Packages', links: [['@nacrejs/ios', 'https://github.com/nacrejs/nacre/tree/main/packages/ios'], ['@nacrejs/android', 'https://github.com/nacrejs/nacre/tree/main/packages/android'], ['@nacrejs/cli', 'https://github.com/nacrejs/nacre/tree/main/packages/cli'], ['@nacrejs/types', 'https://github.com/nacrejs/nacre/tree/main/packages/types']] },
        { title: 'Project', links: [['GitHub Releases', 'https://github.com/nacrejs/nacre/releases'], ['License', 'https://github.com/nacrejs/nacre/blob/main/LICENSE.md']] },
      ],
      note: '© 2026 Nacre Contributors · Released under the MIT License',
    },
  },

  zh: {
    hero: {
      badge: 'v0.2.0 · iOS · Android · macOS',
      motto: '服务端有 Node.js · 网页有浏览器 · ',
      mottoAccent: 'App 有 Nacre',
      title1: '用 JavaScript',
      title2: '写',
      titleSheen: '原生 App',
      lead: '在 JavaScript 里直接调用 iOS、Android 和 macOS 的原生类。没有包装层，不是 WebView 壳——屏幕上的每个视图都是真的原生视图。',
      start: '开始使用',
      github: 'GitHub',
      docs: '文档',
      ios: 'iOS 文档',
      android: 'Android 文档',
      macos: 'macOS 文档',
      preview: '这段代码的运行结果',
      tapHint: '点一下试试',
      nativeTree: '真实原生视图树',
      reactNote: '标准 React + 自定义渲染器 → 真实原生视图',
    },
    demo: {
      eyebrow: '写起来是什么样',
      title: '写 JS，出原生。',
      sub: '同一个小 App，iOS 和 Android 各写一份。写下的每一句，左边的 iPhone 和右边的 Android 手机上都是真的原生视图。',
      captions: {
        page: '系统准备好之后，两个 App 各有一个页面：iOS 上是场景的窗口里的 UIViewController，Android 上是系统建好的 Activity',
        label: '标题是真的原生文字视图：UILabel 和 TextView',
        button: '按下去的样子是系统画的：iOS 的按钮变淡，Android 画出水波纹',
        tap: '点击是一个事件，交给 JS 里的监听器',
      },
      replay: '重新播放',
    },
    pillars: {
      eyebrow: '为什么是 Nacre',
      title: '不用再学一遍',
      sub: '原生的能力，你已经会的写法。',
      items: [
        { tag: '01 · native', title: '直接用原生类', text: '原生类保留自己的名字，平台的官方文档照样能查。中间没有一层封装的组件。' },
        { tag: '02 · web', title: '熟悉的 Web API', text: 'fetch、URL、WebSocket、TextEncoder、Intl、console，和浏览器里用的是同一套。' },
        { tag: '03 · types', title: '从头到尾有类型', text: '每个类、属性、事件都有 TypeScript 类型。编辑器里有补全，写错了运行之前就知道。' },
      ],
    },
    rule: {
      tag: '05 · 硬规则',
      title: '原生层不调度任何业务逻辑',
      text: '决定 App 做什么的代码，全在你的 JS 里。原生这边只允许三类代码：',
      items: [['启动壳', '启动运行时，转发系统事件'], ['运行时', 'V8、事件循环、内存管理'], ['能力暴露', '把平台的 API 暴露给 JS']],
    },
    runtime: {
      eyebrow: '底下是什么',
      title: '你的代码和平台之间，只隔一层运行时',
      sub: '一层层叠起来，像珍珠层包出一颗珍珠。',
      layers: [['你的 JavaScript', 'main.js'], ['Nacre 运行时', '引擎 · Web API · 桥'], ['原生界面', '平台自己的视图']],
      steps: [
        ['你的 JavaScript', '打包进 App，在设备上运行。没有服务器，也不是网页。'],
        ['Nacre 运行时', 'JavaScript 引擎、Web 标准的 API，和通到原生类的桥。'],
        ['平台的原生界面', '屏幕上出现的是系统自己的视图，手感也是系统的。'],
        ['事件回到 JS', '点击、键盘、App 的生命周期，用 addEventListener 监听。'],
      ],
    },
    caps: {
      eyebrow: '能做什么',
      title: '一个真正的 App 需要的，都有',
      sub: { ios: '核心随运行时提供；要权限的能力做成单独的包，用到哪个装哪个。', android: '全部随运行时提供。', macos: 'AppKit 的窗口、视图、控件和菜单，全部随运行时提供。' },
      core: '核心',
      coreNote: '不用另装',
      pkgs: '能力包',
      pkgsNote: '用到哪个装哪个',
    },
    start: {
      eyebrow: '开始',
      title: '三条命令，跑起一个 App',
      sub: '一个普通的 npm 项目，加一个 main.js。',
      steps: {
        ios: [
          ['创建', '建出项目目录并写入 main.js。'],
          ['安装并运行', '从 GitHub Releases 装好依赖包，再执行 nacre run（按需自动调用 nacre generate 生成原生工程），编译并启动到模拟器上。'],
          ['检查类型', '在运行前用 TypeScript 查一遍你的 JavaScript。'],
        ],
        android: [
          ['创建', '建出项目目录并写入 main.js。'],
          ['安装并运行', '从 GitHub Releases 装好依赖包，再执行 nacre run（按需自动调用 nacre generate 生成原生工程），编译并装到手机或模拟器上。'],
          ['检查类型', '在运行前用 TypeScript 查一遍你的 JavaScript。'],
        ],
        macos: [
          ['创建', '建出项目目录并写入 main.js。'],
          ['安装并运行', '从 GitHub Releases 装好依赖包，再执行 nacre run（按需自动调用 nacre generate 生成原生工程），编译并在 Mac 上打开 App 窗口。'],
          ['检查类型', '在运行前用 TypeScript 查一遍你的 JavaScript。'],
        ],
      },
      copy: '复制',
      copied: '已复制',
      guide: '看完整的步骤',
    },
    proof: {
      eyebrow: '验证',
      title: '每次发布前，在 iPhone 和 Android 手机上各跑一遍',
      sub: 'iOS 七千多条、Android 四千六百多条断言，在真机上 Debug 和 Release 各跑一遍。',
    },
    perf: {
      eyebrow: '性能',
      title: '一个 1000 行的列表，跑在 iPhone 14 上',
      items: [
        ['19 MB', '内存：列表静止时；滚动 30 秒也保持在 18–20 MB'],
        ['60 帧', '匀速滚动 30 秒，只掉了 1 帧'],
        ['14.8 MB', '安装大小：整个 App，包括运行时'],
      ],
      note: 'iPhone 14，iOS 27.2，Release 包。',
    },
    stats: ['个原生类有完整的参考，各平台合计', '个成员页，每个属性、方法、事件一页', '篇按步骤写的指南', '个能力包，用到才装'],
    end: { title: '做你的第一个 App', sub: '从一个按钮开始。' },
    footer: {
      cols: [
        { title: 'iOS', links: [['开始用', 'ios:guides/your-own-app'], ['指南', 'ios:guides/'], ['API 参考', 'ios:api/'], ['核心和能力包', 'ios:api/capabilities']] },
        { title: 'Android', links: [['开始用', 'android:guides/your-own-app'], ['指南', 'android:guides/'], ['API 参考', 'android:api/']] },
        { title: 'macOS', links: [['开始用', 'macos:guides/your-own-app'], ['指南', 'macos:guides/'], ['API 参考', 'macos:api/']] },
        { title: '社区', links: [['GitHub', 'https://github.com/nacrejs/nacre'], ['提问和报 bug', 'https://github.com/nacrejs/nacre/issues']] },
        { title: '包', links: [['@nacrejs/ios', 'https://github.com/nacrejs/nacre/tree/main/packages/ios'], ['@nacrejs/android', 'https://github.com/nacrejs/nacre/tree/main/packages/android'], ['@nacrejs/cli', 'https://github.com/nacrejs/nacre/tree/main/packages/cli'], ['@nacrejs/types', 'https://github.com/nacrejs/nacre/tree/main/packages/types']] },
        { title: '项目', links: [['GitHub Releases', 'https://github.com/nacrejs/nacre/releases'], ['许可证', 'https://github.com/nacrejs/nacre/blob/main/LICENSE.md']] },
      ],
      note: '© 2026 Nacre Contributors · 以 MIT 许可发布',
    },
  },
};

// Capability map, one per platform: names in both languages, links point to the matching guides
// on that platform's site (without a language prefix)
export const caps = {
  ios: {
    core: [
      { en: 'Views & layout', zh: '视图和布局', api: 'UIView · Auto Layout · UIStackView', link: 'guides/views' },
      { en: 'Text & images', zh: '文字和图片', api: 'UILabel · UIImage · attributed text', link: 'guides/labels' },
      { en: 'Animation', zh: '动画', api: 'CALayer · Core Animation', link: 'guides/animation' },
      { en: 'Touch & gestures', zh: '触摸和手势', api: 'UIControl · gesture recognizers', link: 'guides/gestures' },
      { en: 'Pages & navigation', zh: '页面和导航', api: 'UINavigationController · tabs', link: 'guides/navigation' },
      { en: 'Text input', zh: '文字输入', api: 'UITextField · keyboard events', link: 'guides/text-fields' },
      { en: 'Networking', zh: '网络', api: 'fetch · WebSocket · streams', link: 'guides/fetch' },
      { en: 'Storage & files', zh: '存储和文件', api: 'application.storage · fileSystem', link: 'guides/save-settings' },
      { en: 'Web views', zh: '网页', api: 'WKWebView · WKUserScript', link: 'guides/web-pages' },
      { en: 'Formatting', zh: '按地区格式化', api: 'Intl.NumberFormat · DateTimeFormat', link: 'guides/format-numbers' },
      { en: 'Device bits', zh: '设备上的小能力', api: 'clipboard · haptics · crypto', link: 'guides/haptics' },
      { en: 'Native modules', zh: '原生模块', api: 'bring in third-party SDKs', zhApi: '接入第三方 SDK', link: 'guides/native-modules' },
    ],
    pkgs: [
      { en: 'Face ID', zh: '面容 ID', api: '@nacrejs/local-authentication', link: 'guides/face-id' },
      { en: 'Camera', zh: '拍照', api: '@nacrejs/camera', link: 'guides/take-photo' },
      { en: 'Barcode scanning', zh: '扫码', api: '@nacrejs/av-capture', link: 'guides/scanning' },
      { en: 'Location', zh: '定位', api: '@nacrejs/core-location', link: 'guides/get-location' },
      { en: 'Photos', zh: '照片', api: '@nacrejs/photos', link: 'guides/pick-photos' },
      { en: 'Contacts', zh: '联系人', api: '@nacrejs/contacts', link: 'guides/pick-contact' },
      { en: 'Local notifications', zh: '本地通知', api: '@nacrejs/user-notifications', link: 'guides/local-notifications' },
      { en: 'Push', zh: '远程推送', api: '@nacrejs/push', link: 'guides/push-notifications' },
      { en: 'Keychain', zh: '钥匙串', api: '@nacrejs/keychain', link: 'guides/save-secrets' },
      { en: 'Tracking consent', zh: '跟踪授权', api: '@nacrejs/app-tracking-transparency', link: 'guides/tracking-authorization' },
    ],
  },
  android: {
    core: [
      { en: 'Views & layout', zh: '视图和布局', api: 'View · FrameLayout · ConstraintLayout', link: 'guides/layouts' },
      { en: 'Text & images', zh: '文字和图片', api: 'TextView · ImageView · Typeface', link: 'guides/text' },
      { en: 'Animation', zh: '动画', api: 'view.animate() · ValueAnimator', link: 'guides/animation' },
      { en: 'Touch & gestures', zh: '触摸和手势', api: 'MotionEvent · GestureDetector', link: 'guides/touch' },
      { en: 'Activities & back', zh: '页面和返回', api: 'Activity · back events', zhApi: 'Activity · 返回事件', link: 'guides/activities' },
      { en: 'Text input', zh: '文字输入', api: 'EditText · keyboard insets', zhApi: 'EditText · 键盘边衬', link: 'guides/text-input' },
      { en: 'Lists', zh: '列表', api: 'RecyclerView · drag and swipe', zhApi: 'RecyclerView · 拖动和滑动', link: 'guides/lists' },
      { en: 'Networking', zh: '网络', api: 'fetch · WebSocket · streams', link: 'guides/fetch' },
      { en: 'Storage & files', zh: '存储和文件', api: 'application.storage · fileSystem', link: 'guides/save-settings' },
      { en: 'Web views', zh: '网页', api: 'WebView · WebSettings', link: 'guides/web-pages' },
      { en: 'Formatting', zh: '按地区格式化', api: 'Intl.NumberFormat · DateTimeFormat', link: 'guides/format-numbers' },
      { en: 'Native modules', zh: '原生模块', api: 'bring in third-party SDKs', zhApi: '接入第三方 SDK', link: 'guides/native-modules' },
    ],
    pkgs: [],
  },
  macos: {
    core: [
      { en: 'Windows & lifecycle', zh: '窗口和生命周期', api: 'NSWindow · NSPanel · NSStatusBar', link: 'guides/app-lifecycle-and-windows' },
      { en: 'Views & layout', zh: '视图和布局', api: 'NSView · Auto Layout · NSSplitView', link: 'guides/views-layout-and-lists' },
      { en: 'Tables & outlines', zh: '表格和树形列表', api: 'NSTableView · NSOutlineView', link: 'guides/views-layout-and-lists' },
      { en: 'Controls & input', zh: '控件和输入', api: 'NSButton · NSTextField', link: 'guides/input-dragging-and-menus' },
      { en: 'Menus & panels', zh: '菜单和面板', api: 'NSMenu · NSOpenPanel', link: 'guides/input-dragging-and-menus' },
      { en: 'Drag & drop', zh: '拖放', api: 'NSPasteboard · drag destinations', zhApi: 'NSPasteboard · 拖放接收', link: 'guides/input-dragging-and-menus' },
      { en: 'Animation', zh: '动画', api: 'NSAnimationContext · CALayer', link: 'guides/animation-and-graphics' },
      { en: 'Web views', zh: '网页', api: 'WKWebView · script injection', zhApi: 'WKWebView · 脚本注入', link: 'guides/web-pages' },
      { en: 'App config', zh: '配置 App', api: 'icons · languages · entitlements', zhApi: '图标 · 多语言 · entitlements', link: 'guides/project-config' },
      { en: 'Native modules', zh: '原生模块', api: 'bring in third-party SDKs', zhApi: '接入第三方 SDK', link: 'guides/native-modules' },
    ],
    pkgs: [],
  },
};

export const commands = {
  ios: [
    'npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform ios --no-install',
    'cd my-app && npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-ios-0.2.0.tgz https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz && npm start',
    'npm run check',
  ],
  android: [
    'npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform android --no-install',
    'cd my-app && npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-0.2.0.tgz https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz && npm start',
    'npm run check',
  ],
  macos: [
    'npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform macos --no-install',
    'cd my-app && npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-macos-0.2.0.tgz https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz && npm start',
    'npm run check',
  ],
};
