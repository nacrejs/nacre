# 指南（Android）

每一篇讲怎么在 Android 上做成一件事，按步骤走一遍。某个属性、方法的细节看 [API 文档](../api/README.md)。

## 开始

| 页面 | 说明 |
| --- | --- |
| [建一个 Android App](your-own-app.md) | 从零建一个用 Nacre 的 Android App：建项目、装包、生成工程、装到手机上 |
| [配置 App：名字、图标、启动屏、语言](project-config.md) | `nacre.config.json` 里 Android 的配置，以及图标和启动屏的图片 |

## App 和页面

| 页面 | 说明 |
| --- | --- |
| [处理页面和它的生命周期](activities.md) | 在页面来了时建界面，在页面进后台、回前台、销毁时做事，处理配置变化和内存告警 |
| [处理返回键和返回手势](back.md) | 让 JS 接管返回键，跟着返回手势做动画 |
| [处理打开 App 的链接](open-links.md) | 接到打开 App 的链接，跳到对应的界面 |
| [申请运行时权限](permissions.md) | 声明权限，用到时查有没有、向用户申请，处理用户拒绝 |
| [统一处理错误](handle-errors.md) | 在一个地方接住没被捕获的异常和没被处理的 `Promise` 拒绝 |
| [用视图拼弹窗和菜单](overlays.md) | 在页面的最上层用视图做弹窗、菜单和提示，处理点外面关闭和返回键 |

## 视图和布局

| 页面 | 说明 |
| --- | --- |
| [在屏幕上摆放视图](views.md) | 建视图、搭树、放进页面、隐藏和移除 |
| [用布局容器排版](layouts.md) | 用 `LinearLayout`、`FrameLayout`、`ConstraintLayout` 摆放子视图 |
| [避开系统栏和刘海](window-insets.md) | 按窗口边衬让内容不被状态栏、导航条、摄像头开孔挡住 |
| [做一个能滚动的页面](scrolling.md) | 用 `ScrollView` 做一个能滚动的页面 |
| [做一个列表](lists.md) | 用 `RecyclerView` 做列表、网格和瀑布流 |
| [拖动排序和滑动删除](list-drag-and-swipe.md) | 让列表里的项能拖动排序、划走删除 |

## 文字、图片、外观

| 页面 | 说明 |
| --- | --- |
| [显示文字](text.md) | 用 `TextView` 显示文字：字号、颜色、字体、对齐、行数和省略号 |
| [显示图片](images.md) | 读图片文件、显示图片、播放动图 |
| [设置背景、圆角、边框和阴影](appearance.md) | 用 `Drawable` 设背景、圆角、边框、渐变，按高度投阴影，做模糊 |

## 触摸和输入

| 页面 | 说明 |
| --- | --- |
| [响应触摸和手势](touch.md) | 点击、长按、拖动、快速滑动、双指缩放 |
| [做一个输入框](text-input.md) | 用 `EditText` 让用户输入文字，处理键盘的动作键 |
| [跟着键盘移动界面](keyboard.md) | 键盘弹出、收起时让内容跟着动 |

## 动画

| 页面 | 说明 |
| --- | --- |
| [让视图动起来](animation.md) | 用 `animate()`、`ValueAnimator`、`requestAnimationFrame()` 做动画 |

## 网页

| 页面 | 说明 |
| --- | --- |
| [显示网页](web-pages.md) | 用原生 `WebView` 和 `WebSettings` 加载和显示网页 |
| [让网页和 App 互发消息](web-page-messaging.md) | 用 `WebMessage` 和 `WebMessagePort` 在网页与 App 之间双向通信 |
| [管理网页的登录状态](web-login.md) | 用 `CookieManager` 和 `WebStorage` 管理 cookie 与站点存储 |

## 数据

| 页面 | 说明 |
| --- | --- |
| [保存用户设置](save-settings.md) | 用 `application.storage` 存小块的数据 |
| [读写文件](files.md) | 用 `application.fileSystem` 读写文件 |

## 系统能力

| 页面 | 说明 |
| --- | --- |
| [用指纹、人脸或锁屏密码验证用户](biometrics.md) | 先问能不能用，再弹出系统的验证对话框，按原因处理失败 |
| [让用户选照片，把图片存进相册](photos.md) | 系统的照片选择器，往相册里写一张图，一直能读选回来的图 |
| [获取位置](location.md) | 申请定位权限，取一次位置，页面在前台时持续收位置 |
| [发通知](notifications.md) | 建渠道、申请权限、发通知，处理点击和划掉 |
| [接入远程推送（FCM）](push.md) | 用 `@nacrejs/android-push` 拿 FCM token、收消息与点击、订阅主题 |
| [扫一扫、条形码与二维码](barcode.md) | 实时相机预览扫码与静态图片条码解码 |

## 无障碍

| 页面 | 说明 |
| --- | --- |
| [让读屏念对你的界面](accessibility.md) | 给视图设读屏念的名字和状态，处理浮层和阅读顺序 |

## 原生模块

| 页面 | 说明 |
| --- | --- |
| [写自己的原生模块](native-modules.md) | 用 Kotlin 写一个原生模块，把 App 自己的或第三方的原生能力交给 JS |
| [从 JS 调原生模块](call-native-modules.md) | JS 这一侧怎么用原生模块：调方法、处理原生报的错、听事件 |

## Web 标准

下面这些指南讲名字和写法照 Web 标准的那些 API。

| 页面 | 说明 |
| --- | --- |
| [从网络取数据](fetch.md) | `fetch()` |
| [边下载边读响应](streaming-response.md) | 读 `response.body` |
| [拼接和解析网址](urls.md) | `URL`、`URLSearchParams` |
| [用 WebSocket 收发消息](websocket.md) | `WebSocket` |
| [延迟和重复执行代码](timers.md) | 定时器 |
| [量一段代码花了多久](measure-time.md) | `performance.now()` |
| [生成随机数和唯一编号](random.md) | `crypto` |
| [在文字和字节之间转换](text-and-bytes.md) | `TextEncoder`、`TextDecoder` |
| [按地区显示数字和金额](format-numbers.md) | `Intl.NumberFormat` |
| [按地区显示日期和时间](format-dates.md) | `Intl.DateTimeFormat` |
