# Nacre API 文档（Android）

这里是 Nacre 在 Android 上提供给 JS 的全部 API 的参考，面向用 Nacre 写 Android App 的 JS 开发者。每一页讲一个类或一组能力：它表示什么、怎么写、写完得到什么效果、哪里会出错。

第一次用 Nacre，先读[运行时怎么工作](how-it-works.md)和[原生类](native-classes.md)，再按需要查其他页面。要从零建一个自己的 App，见指南[建一个 Android App](../guides/your-own-app.md)。

## 有哪些 API

API 分两类：

- **运行时自己定义的**：`application`、`console`、`fetch`、定时器、本地存储、`WebView` 等。名字和写法由 Nacre 决定。其中 Web 标准的那些（`fetch`、`URL`、`WebSocket`、`Event` 等）名字和写法照 Web 标准，见下面的 [Web 标准](#web-标准)。
- **Android 的原生类**：`View`、`TextView`、`LinearLayout` 等，直接用 Java 的类名，属性和方法的名字也和 Android 的文档对应。每个类页和成员页末尾都写了对应的 Java 写法。

**能用的只有下面「参考」里列出的这些。** 没列出的 Java 类在 JS 里不存在，读它的名字会抛 `ReferenceError`。App 自己的原生代码和第三方原生 SDK 的能力要先包成原生模块，再从 [`application.nativeModules`](native-modules.md) 调，做法见[写自己的原生模块](../guides/native-modules.md)。

## 怎么读这些文档

- 每个类有一个**类页**：它是什么、继承自谁，以及全部属性、方法、事件的清单，每项一句话。点进去是这个成员自己的页面：值、参数、返回值、会抛什么、例子。
- 怎么用这些类做成一件事，看[指南](../guides/README.md)。
- 每段代码后面的「效果」或「结果」写的是运行后看到什么。
- 屏幕上的长度都是 dp，见[单位](units.md)。

## 写代码时的类型检查

`@nacrejs/types` 带着 Android 的类型定义，入口是 `@nacrejs/types/android`。在 `tsconfig.json` 里写：

```json
{
  "compilerOptions": {
    "types": ["@nacrejs/types/android"]
  }
}
```

或者在入口文件的第一行写：

```js
/// <reference types="@nacrejs/types/android" />
```

只装上这个包、这两处都不写，类型不生效。一个项目只用一个平台的类型，`@nacrejs/types` 和 `@nacrejs/types/android` 不能一起引。完整的步骤见[建一个 Android App](../guides/your-own-app.md)。

## 参考

按用途分组，和左边侧边栏的顺序一致。

### 开始

| 页面 | 说明 |
| --- | --- |
| [运行时怎么工作](how-it-works.md) | 代码怎么被执行、页面怎么来去、事件、报错、参数转换 |
| [CLI 参考](cli.md) | 命令 `nacre`：建项目、生成工程、在手机或模拟器上运行、检查缺什么 |
| [原生类](native-classes.md) | 类名和成员名、四类成员、视图的自由和挂上、继承 |
| [单位](units.md) | 长度是 dp，时间是毫秒，角度是度 |
| [枚举](enums.md) | Java 的整数常量写成字符串 |
| [颜色](colors.md) | 颜色写成 CSS 的十六进制和 `rgb()` 字符串 |

### App 和页面

| 页面 | 说明 |
| --- | --- |
| [`Application`](application.md) | 正在运行的这个 App，全局的 `application` |
| [`ActivityEvent`](activity-event.md) | `activitycreate`、`activitydestroy` 的事件对象 |
| [`OpenURLEvent`](open-url-event.md) | App 被链接打开时的事件对象 |
| [`TrimMemoryEvent`](trim-memory-event.md) | 系统要 App 释放内存时的事件对象 |
| [`Activity`](activity.md) | 页面：系统创建的窗口，界面放在它上面 |
| [`BackEvent`](back-event.md) | 返回手势的事件对象 |
| [`Configuration`](configuration.md) | 页面的配置：方向、尺寸、密度、字体大小、深色模式、语言 |
| [`WindowInsets`](window-insets.md) | 状态栏、导航条、刘海、键盘各占了窗口的哪些边 |
| [`WindowInsetsController`](window-insets-controller.md) | 藏起、显示状态栏和导航条，设栏上图标的深浅，或逐帧控制动画 |
| [`WindowInsetsAnimationController`](window-insets-animation-controller.md) | 交互式逐帧控制键盘或系统栏动画 |
| [`Insets`](insets.md) | 四条边各占多少 |
| [`WindowInsetsAnimation`](window-insets-animation.md) | 一次键盘弹出或收起的动画 |
| [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) | 键盘动画开始、结束的事件对象 |
| [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) | 键盘动画每一帧的事件对象 |

### 视图和布局

| 页面 | 说明 |
| --- | --- |
| [`View`](view.md) | 屏幕上一切东西的基类 |
| [`ViewGroup`](view-group.md) | 能放任意多个子视图的容器的基类 |
| [`LinearLayout`](linear-layout.md) | 把子视图排成一行或一列 |
| [`FrameLayout`](frame-layout.md) | 把子视图叠在一起，按对齐方式摆放 |
| [`ConstraintLayout`](constraint-layout.md) | 用约束摆放子视图 |
| [`ScrollView`](scroll-view.md) | 竖着滚动的一份内容 |
| [`HorizontalScrollView`](horizontal-scroll-view.md) | 横着滚动的一份内容 |

### 列表

| 页面 | 说明 |
| --- | --- |
| [`RecyclerView`](recycler-view.md) | 只建看得见的那几行、滚动时复用的列表 |
| [`RecyclerViewCreateEvent`](recycler-view-create-event.md) | 列表要一个新格子时的事件对象 |
| [`RecyclerViewBindEvent`](recycler-view-bind-event.md) | 列表要把一项填进格子时的事件对象 |
| [`RecyclerViewScrollEvent`](recycler-view-scroll-event.md) | 列表滚动的事件对象 |
| [`RecyclerViewItemEvent`](recycler-view-item-event.md) | 拖动、划走一项的事件对象的基类 |
| [`RecyclerViewItemOffsetEvent`](recycler-view-item-offset-event.md) | 拖着、划着一项移动时的事件对象 |
| [`RecyclerViewItemMoveEvent`](recycler-view-item-move-event.md) | 拖动排序换了位置时的事件对象 |
| [`RecyclerViewItemDismissEvent`](recycler-view-item-dismiss-event.md) | 一项被划走时的事件对象 |
| [`LinearLayoutManager`](linear-layout-manager.md) | 把列表排成一行或一列 |
| [`GridLayoutManager`](grid-layout-manager.md) | 把列表排成网格 |
| [`StaggeredGridLayoutManager`](staggered-grid-layout-manager.md) | 把列表排成瀑布流 |
| [`RecyclerViewItemDecoration`](recycler-view-item-decoration.md) | 列表项四周间距和纯色分割线 |
| [`DefaultItemAnimator`](default-item-animator.md) | 列表增删、移动时的默认动画 |
| [`RecyclerViewItemAnimator`](recycler-view-item-animator.md) | 由 JS 驱动的自定义列表项动画 |

### 文字、图片、外观

| 页面 | 说明 |
| --- | --- |
| [`TextView`](text-view.md) | 显示文字 |
| [`Typeface`](typeface.md) | 字体 |
| [`SpannableStringBuilder`](spannable-string-builder.md) | 带样式和可点击区间的富文本缓冲区 |
| [`ForegroundColorSpan`](foreground-color-span.md) | 区间前景色样式 |
| [`BackgroundColorSpan`](background-color-span.md) | 区间背景色样式 |
| [`AbsoluteSizeSpan`](absolute-size-span.md) | 区间绝对字号样式 |
| [`RelativeSizeSpan`](relative-size-span.md) | 区间相对比例字号样式 |
| [`StyleSpan`](style-span.md) | 区间粗体 / 斜体样式 |
| [`UnderlineSpan`](underline-span.md) | 区间下划线样式 |
| [`StrikethroughSpan`](strikethrough-span.md) | 区间删除线样式 |
| [`TypefaceSpan`](typeface-span.md) | 区间自定义字体样式 |
| [`ClickableSpan`](clickable-span.md) | 区间可点击链接与 `click` 事件 |
| [`ImageView`](image-view.md) | 显示图片 |
| [`AImageDecoder`](a-image-decoder.md) | 把图片文件解码成位图 |
| [`Bitmap`](bitmap.md) | 解码好的一张图 |
| [`Drawable`](drawable.md) | 能画在视图上的东西的基类 |
| [`ColorDrawable`](color-drawable.md) | 用一种颜色填满 |
| [`GradientDrawable`](gradient-drawable.md) | 纯色或渐变的形状，带圆角和边框 |
| [`RippleDrawable`](ripple-drawable.md) | 按下时的水波纹 |
| [`BitmapDrawable`](bitmap-drawable.md) | 画一张位图 |
| [`AnimatedImageDrawable`](animated-image-drawable.md) | 播放动图 |
| [`RenderEffect`](render-effect.md) | 模糊等画面效果 |
| [`Canvas`](canvas.md) | 在可变 `Bitmap` 上做二维矢量与文字绘制 |
| [`Paint`](paint.md) | 画笔的颜色、描边、渐变与字体设置 |
| [`Path`](path.md) | 由直线、曲线和几何轮廓组成的矢量路径 |
| [`Shader`](shader.md) | 填充或描边用的着色器基类 |
| [`LinearGradient`](linear-gradient.md) | 线性渐变着色器 |
| [`RadialGradient`](radial-gradient.md) | 径向渐变着色器 |
| [`SweepGradient`](sweep-gradient.md) | 扫描（角度）渐变着色器 |
| [`BitmapShader`](bitmap-shader.md) | 位图平铺纹理着色器 |

### 触摸和输入

| 页面 | 说明 |
| --- | --- |
| [`MotionEvent`](motion-event.md) | 触摸事件的事件对象 |
| [`TouchInterceptEvent`](touch-intercept-event.md) | 父视图拦截触摸询问的事件对象 |
| [`GestureDetector`](gesture-detector.md) | 认出点按、长按、拖动、快速滑动 |
| [`GestureDetectorEvent`](gesture-detector-event.md) | 手势事件对象的基类 |
| [`GestureDetectorPanEvent`](gesture-detector-pan-event.md) | 拖动的事件对象 |
| [`GestureDetectorFlingEvent`](gesture-detector-fling-event.md) | 快速滑动的事件对象 |
| [`ScaleGestureDetector`](scale-gesture-detector.md) | 认出双指缩放 |
| [`ScaleGestureEvent`](scale-gesture-event.md) | 缩放的事件对象 |
| [`VelocityTracker`](velocity-tracker.md) | 算手指移动的速度 |
| [`ViewConfiguration`](view-configuration.md) | 系统定的触摸阈值和时长 |
| [`EditText`](edit-text.md) | 输入框 |
| [`BeforeInputEvent`](before-input-event.md) | 输入框里的文字改之前的事件对象 |
| [`ImeActionEvent`](ime-action-event.md) | 按键盘上的动作键的事件对象 |
| [`ReceiveContentEvent`](receive-content-event.md) | 视图收到一份内容（粘贴、键盘发来的图片、拖放）的事件对象 |

### 动画

| 页面 | 说明 |
| --- | --- |
| [`requestAnimationFrame()`](request-animation-frame.md) | 下一帧画之前执行一次代码 |
| [`Animator`](animator.md) | 动画的基类 |
| [`ValueAnimator`](value-animator.md) | 在一段时间里算出一串值 |
| [`ObjectAnimator`](object-animator.md) | 在一段时间里改一个视图的属性 |
| [`BaseInterpolator`](base-interpolator.md) | 插值器的基类：动画的快慢变化 |
| [`LinearInterpolator`](linear-interpolator.md) | 匀速 |
| [`AccelerateInterpolator`](accelerate-interpolator.md) | 越来越快 |
| [`DecelerateInterpolator`](decelerate-interpolator.md) | 越来越慢 |
| [`AccelerateDecelerateInterpolator`](accelerate-decelerate-interpolator.md) | 先加速后减速 |
| [`AnticipateInterpolator`](anticipate-interpolator.md) | 先往回退一点再向前 |
| [`OvershootInterpolator`](overshoot-interpolator.md) | 冲过头再回来 |
| [`AnticipateOvershootInterpolator`](anticipate-overshoot-interpolator.md) | 先往回退，冲过头再回来 |
| [`BounceInterpolator`](bounce-interpolator.md) | 到终点时弹几下 |
| [`CycleInterpolator`](cycle-interpolator.md) | 来回摆动 |
| [`PathInterpolator`](path-interpolator.md) | 按一条曲线变化 |

### 网页

| 页面 | 说明 |
| --- | --- |
| [`WebView`](web-view.md) | 显示网页的视图 |
| [`WebContents`](web-contents.md) | 网页本身：加载、导航、执行脚本、收发消息 |
| [`WebContentsWillNavigateEvent`](web-contents-will-navigate-event.md) | 网页要跳到另一个地址之前的事件对象 |
| [`WebContentsDidNavigateEvent`](web-contents-did-navigate-event.md) | 网页跳到了另一个地址的事件对象 |
| [`WebContentsDidFailLoadEvent`](web-contents-did-fail-load-event.md) | 网页加载失败的事件对象 |
| [`WebContentsPageTitleUpdatedEvent`](web-contents-page-title-updated-event.md) | 网页的标题变了的事件对象 |
| [`WebContentsConsoleMessageEvent`](web-contents-console-message-event.md) | 网页往控制台输出的事件对象 |
| [`WebContentsIpcMessageEvent`](web-contents-ipc-message-event.md) | 网页发来消息的事件对象 |
| [`WebContentsPreloadErrorEvent`](web-contents-preload-error-event.md) | 预加载脚本出错的事件对象 |
| [`WebContentsRenderProcessGoneEvent`](web-contents-render-process-gone-event.md) | 显示网页的进程没了的事件对象 |
| [`FoundInPageEvent`](found-in-page-event.md) | 网页内查找结果的事件对象 |
| [`Session`](session.md) | 网页的存储分区和 cookie |

### 数据

| 页面 | 说明 |
| --- | --- |
| [`SharedPreferences`](shared-preferences.md) | 本地存储：`application.storage` |
| [`SharedPreferencesChangeEvent`](shared-preferences-change-event.md) | 本地存储里的值变了的事件对象 |
| [`KeyStore`](key-store.md) | 硬件密钥库与认证加解密：`application.keyStore` |
| [`FileSystem`](file-system.md) | 读写文件：`application.fileSystem` |
| [`ContentResolver`](content-resolver.md) | 按 `content://` 这类地址读写内容：`application.contentResolver` |
| [`MediaStore`](media-store.md) | 相册、视频、音乐、下载这几个公共媒体库的地址和列名 |

### 系统能力

| 页面 | 说明 |
| --- | --- |
| [`ClipboardManager`](clipboard-manager.md) | 系统剪贴板：`application.clipboardManager` |
| [`ClipData`](clip-data.md) | 剪贴板上的内容：一份描述和一项或几项 |
| [`ClipDescription`](clip-description.md) | 剪贴板内容的标签、MIME 类型、放上去的时间 |
| [`Build`](build.md) | 手机的型号、厂商和系统版本 |
| [`AutofillManager`](autofill-manager.md) | 页面的自动填充：`activity.autofillManager` |
| [`BiometricManager`](biometric-manager.md) | 能不能用指纹、人脸、锁屏密码验证：`application.biometricManager` |
| [`BiometricPrompt`](biometric-prompt.md) | 系统的验证对话框 |
| [`BiometricHelpEvent`](biometric-help-event.md) | 验证时系统给的提示的事件对象 |
| [`LocationManager`](location-manager.md) | 定位：`application.locationManager` |
| [`ALocation`](a-location.md) | 一个位置：经纬度、精度、时刻 |
| [`LocationChangeEvent`](location-change-event.md) | 收到新位置的事件对象 |
| [`NotificationManager`](notification-manager.md) | 本地通知：`application.notificationManager` |
| [`NotificationChannel`](notification-channel.md) | 通知渠道：用户在设置里按它开关通知 |
| [`ANotification`](a-notification.md) | 一条通知 |
| [`NotificationEvent`](notification-event.md) | 点了、划掉了通知的事件对象 |
| [`ChannelBlockChangeEvent`](channel-block-change-event.md) | 用户关了、开了一个通知渠道的事件对象 |
| [`ConnectivityManager`](connectivity-manager.md) | 网络连接状态与默认网络回调：`application.connectivityManager` |
| [`NetworkCapabilities`](network-capabilities.md) | 网络的传输方式、能力标志与带宽快照 |
| [`NetworkCallbackEvent`](network-callback-event.md) | 默认网络可用、丢失的事件对象 |
| [`NetworkCapabilitiesEvent`](network-capabilities-event.md) | 默认网络能力变化的事件对象 |
| [`NetworkBlockedStatusEvent`](network-blocked-status-event.md) | 默认网络阻塞状态变化的事件对象 |
| [`Toast`](toast.md) | 系统显示几秒就收起的一行文字提示 |

### 无障碍

| 页面 | 说明 |
| --- | --- |
| [`AccessibilityManager`](accessibility-manager.md) | 读屏等无障碍服务开没开：`application.accessibilityManager` |
| [`AccessibilityActionEvent`](accessibility-action-event.md) | 用读屏的用户对视图做了一个操作的事件对象 |

### 原生模块

| 页面 | 说明 |
| --- | --- |
| [`application.nativeModules`](native-modules.md) | 调用 App 自己的和第三方的原生模块 |
| [`NativeModule`](native-module.md) | 一个原生模块 |

### Web 标准

下面这些 API 的名字和写法照 Web 标准。

| 页面 | 说明 |
| --- | --- |
| [`EventTarget`](event-target.md) | 能发事件的对象的基类 |
| [`Event`](event.md) | 事件对象 |
| [`CustomEvent`](custom-event.md) | 自己派发、带数据的事件 |
| [`ErrorEvent`](error-event.md) | 没被捕获的异常 |
| [`PromiseRejectionEvent`](promise-rejection-event.md) | 没被处理的 `Promise` 拒绝 |
| [`DOMException`](dom-exception.md) | 带名字的错误 |
| [`fetch()`](fetch.md) | 发网络请求 |
| [`Request`](request.md)、[`Response`](response.md)、[`Headers`](headers.md) | 请求、响应和头 |
| [`Blob`](blob.md) | 一段二进制数据 |
| [`ReadableStream`](readable-stream.md)、[`ReadableStreamDefaultReader`](readable-stream-default-reader.md) | 边下载边读响应 |
| [`AbortController`](abort-controller.md)、[`AbortSignal`](abort-signal.md) | 取消请求 |
| [`URL`](url.md)、[`URLSearchParams`](url-search-params.md) | 拼接和解析网址 |
| [`WebSocket`](websocket.md)、[`MessageEvent`](message-event.md)、[`CloseEvent`](close-event.md) | 长连接 |
| [定时器](timers.md) | `setTimeout`、`setInterval` |
| [`performance`](performance.md) | 量时间 |
| [`Intl.NumberFormat`](intl.md)、[`Intl.DateTimeFormat`](intl-date.md)、[`Intl.PluralRules`](intl-plural.md) | 按地区显示数字、日期和判断复数类别 |
| [`crypto`](crypto.md) | 随机数和唯一编号 |
| [`SubtleCrypto`](subtle-crypto.md)、[`CryptoKey`](crypto-key.md) | 摘要、加密、签名、推导密钥 |
| [`TextEncoder`](text-encoder.md)、[`TextDecoder`](text-decoder.md) | 文字和字节互转 |
| [`atob`、`btoa`、`structuredClone`](web-globals.md) | Base64 和深拷贝 |
