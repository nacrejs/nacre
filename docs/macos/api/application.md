# `Application` / `application`

`application` 是全局唯一的 `Application` 实例，提供进程信息、应用菜单、窗口列表、全局激活控制与系统服务入口。不能通过 `new Application()` 构造。

## 主要属性与方法

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `info` / `bundleIdentifier` / `version` / `build` | 只读属性 | 从主 Bundle `Info.plist` 读取的应用元数据 |
| `isActive` | `boolean` | App 当前是否处于活跃前景状态 |
| `activationPolicy` | `'regular' \| 'accessory' \| 'prohibited'` | 读写进程在 Dock 与菜单栏中的展现策略 |
| `terminatesAfterLastWindowClosed` | `boolean` | 关闭最后一扇窗口时是否自动退出（默认 `false`） |
| `mainMenu` | `NSMenu \| null` | 应用顶部主菜单栏 |
| `appearance` / `effectiveAppearance` | `NSAppearance` | 全局外观覆盖与实际解析后的外观 |
| `windows` / `keyWindow` / `mainWindow` | 只读属性 | 当前存活窗口列表与主/焦点窗口 |
| `fileSystem` / `storage` / `nativeModules` | 只读属性 | 沙盒目录文件 API、`NSUserDefaults` 与已加载原生模块集合 |
| `activate()` / `hide()` / `unhide()` / `terminate()` | 方法 | 控制应用激活、隐藏和退出（`terminate` 会触发 `applicationshouldterminate`） |
| `openURL(url)` | `Promise<boolean>` | 请求系统打开外部 URL |

## 事件

| 事件 | 事件类 | 可取消 | 说明 |
| --- | --- | --- | --- |
| `applicationdidfinishlaunching` | `Event` | 否 | 应用启动完成，在此创建窗口与菜单 |
| `applicationshouldterminate` | `Event` | 是 | 调用 `preventDefault()` 阻止退出 |
| `applicationshouldhandlereopen` | `ApplicationReopenEvent` | 是 | 点击 Dock 图标时触发，带 `hasVisibleWindows`；`preventDefault()` 阻止默认行为 |
| `openurl` | `OpenURLEvent` | 否 | 通过外部 URL/自定义协议唤醒时触发，带 `url` 与 `urls` |
| `effectiveappearancechange` | `Event` | 否 | 系统或 App 有效外观变化（浅色/深色切换） |
| `active` / `inactive` / `beforeterminate` | `Event` | 否 | 前后台激活变化与进程退出前通知 |
| `localechange` / `error` / `unhandledrejection` / `rejectionhandled` | 系统事件 | 否 | 语言区变化与未捕获异常 |
