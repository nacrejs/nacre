# 配置 App：名字、图标、启动屏、语言

App 的名字、包名、版本号、支持哪些语言、哪些链接能打开它、要哪些权限，都写在项目根目录的 `nacre.config.json` 里。图标和启动屏上的图是项目根目录下名字固定的几张图。`nacre generate` 生成 `android/` 时把这些写进 Android 工程，`android/` 里没有需要手改的文件。

改了 `nacre.config.json`、换了图之后，要重新生成 `android/` 再编译才生效。用 `npm start`（[`nacre run`](../api/cli.md#nacre-run)）运行时，它发现这些变了会自己重新生成。

## 全部配置项

```json
{
  "platform": "android",
  "name": "Shop",
  "applicationId": "com.example.shop",
  "displayName": { "en": "Shop", "zh-Hans": "小店" },
  "languages": ["en", "zh-Hans"],
  "versionName": "1.2.0",
  "versionCode": 34,
  "minSdk": 30,
  "iconBackground": "#0A84FF",
  "launchScreen": { "light": "#FFFFFF", "dark": "#101826" },
  "urlSchemes": ["shop"],
  "screenOrientation": "portrait",
  "permissions": ["android.permission.VIBRATE"],
  "cleartextDomains": ["192.168.1.10"]
}
```

**效果**：生成的 App 在英文手机上叫 Shop，在简体中文手机上叫「小店」；图标的背景是蓝色；启动屏在浅色模式下是白色、深色模式下是深蓝色；`shop://` 开头的链接能打开它；只能竖着用；能用明文 HTTP 访问 `192.168.1.10`。

| 配置项 | 必填 | 类型 | 含义 |
| --- | --- | --- | --- |
| `platform` | 是 | 字符串 | 这个项目是哪个平台的 App，写 `"android"`。生成的是 `android/` |
| `name` | 是 | 字符串 | Gradle 工程的名字。不显示给用户 |
| `applicationId` | 是 | 字符串 | 包名，Android 用它区分不同的 App |
| `displayName` | 否 | 字符串，或按语言写的对象 | 图标下面显示的名字。不写就用 `name` |
| `languages` | 否 | 语言代码的数组 | App 支持哪些语言。第一个是默认语言 |
| `versionName` | 否 | 字符串 | 给用户看的版本号。默认 `"0.1.0"` |
| `versionCode` | 否 | 整数 | 内部的版本号，每次发布要比上一次大。默认 `1` |
| `minSdk` | 否 | 整数 | 最低支持的 Android 版本，写 API 级别。默认 `30`（Android 11） |
| `entry` | 否 | 字符串 | [JS 入口](../api/cli.md#js-入口)：拷进 App 的那个 JS 文件，相对项目目录。默认 `"main.js"`；用打包工具时写打包出来的文件 |
| `iconBackground` | 否 | 色值字符串 | [App 图标](#app-图标)的背景色 |
| `launchScreen` | 否 | 色值字符串，或 `{ light, dark }` | [启动屏](#启动屏)的底色 |
| `urlSchemes` | 否 | 协议名的数组 | 哪些自定义协议（`shop://…`）的链接能打开这个 App |
| `screenOrientation` | 否 | 字符串 | [页面的方向](#固定页面的方向)。不写时跟着手机转 |
| `permissions` | 否 | 权限全名的数组 | App 要用的权限 |
| `cleartextDomains` | 否 | 主机名的数组 | 允许用明文 HTTP（`http://`）访问的主机 |
| `gradlePlugins` | 否 | 对象数组 `{ id, version? }` | 写入 `build.gradle.kts` / `app/build.gradle.kts` 的额外 Gradle 插件 |
| `appFiles` | 否 | 对象 `{ dest: src }` | 复制到 `android/app/` 下的工程文件（如 `google-services.json`） |

API 级别是 Android 版本的编号：Android 11 是 30，Android 12 是 31，以此类推。

写了另一个平台的键（`bundleId`、`version`、`buildNumber`、`deploymentTarget`、`orientations`、`infoPlist`、`entitlements`）时生成报错，并说 Android 上叫什么，见[写错时的报错](#写错时的报错)。别的不认识的键不报错，也没有作用。

## 包名和版本号

`applicationId` 至少两段，用 `.` 分开，每段以字母开头，只用字母、数字和 `_`，比如 `com.example.shop`。

`versionName` 是给用户看的版本号，任意非空字符串。`versionCode` 是 1 到 2100000000 之间的整数，系统和应用商店用它判断哪个版本更新。JS 里从 [`application.versionName`](../api/application.md) 和 [`application.versionCode`](../api/application.md) 读到这两个值。

`minSdk` 是 30 到 37 之间的整数。系统的 API 级别比它小的手机装不上这个 App。

## 声明 App 支持的语言

```json
{
  "platform": "android",
  "name": "Shop",
  "applicationId": "com.example.shop",
  "languages": ["en", "zh-Hans"]
}
```

**效果**：

- 从 Android 13 起，系统设置里的「应用语言」能给这个 App 单独选语言，列出的就是 `languages` 里的这几种。只写了一种语言时也会出现在那里。
- App 依赖的库自带的翻译只留下这几种语言。系统按用户的语言列表，从这几种里挑第一个对得上的：用户的列表是「日语、简体中文」时，挑中简体中文。
- 挑中的语言是页面 [`configuration`](../api/activity.md) 的 `locales` 里的第一个。

规则：

- 语言代码用 BCP 47 的写法：`en`、`zh-Hans`（简体中文）、`zh-Hant`（繁体中文）、`ja`、`pt-BR`。希伯来语、印尼语写新代码 `he`、`id`，用户手机上用旧代码 `iw`、`in` 时也对得上。
- 第一个是默认语言。
- **不写 `languages`**，上面三样都不加：依赖的库自带的翻译全部留着，跟着手机的语言走。

你自己界面上的文字不归这一项管。用哪种翻译方案由你定。

> **注意**：简体中文写 `zh-Hans`，不写 `zh-CN`。生成时只检查代码的格式，`zh-CN` 格式上没有问题，不会报错。

## 按语言写 App 的名字

```json
{
  "displayName": { "en": "Shop", "zh-Hans": "小店" },
  "languages": ["en", "zh-Hans"]
}
```

**效果**：桌面上图标下面的名字，英文手机上是 Shop，简体中文手机上是「小店」。手机的语言列表是「日语、简体中文」时显示「小店」。改了手机的语言之后，桌面上的名字要过几分钟才换。

- 对象的键必须都在 `languages` 里，默认语言（`languages` 的第一个）那句必须写。
- 别的语言没写时用默认语言那句，生成时打一行提示：`Note: displayName has no text for ja; these languages show the default (en) text`。
- `displayName` 写成字符串时，各种语言都用同一个名字。

## App 图标

Android 的 App 图标是两层叠起来的：前景和背景。桌面按手机厂商定的形状（圆形、圆角方形……）裁掉外圈，所以图标的样子在不同的手机上不一样。从 Android 13 起还可以有第三层单色图：用户打开「主题图标」时，系统用它按壁纸的颜色画图标。

三张图都放在项目的根目录，文件名固定，每张都是**正好 432×432 像素**的 PNG：

| 文件 | 说明 |
| --- | --- |
| `icon-foreground.png` | 前景。要图标就必须放 |
| `icon-background.png` | 背景，可以不放。也可以不用图，用 `iconBackground` 写一个颜色 |
| `icon-monochrome.png` | 单色图，可以不放 |

**图要画在正中直径 264 像素的圆里。** 432 像素的图，各家桌面都只露出中间的一部分，正中直径 264 像素的圆不管裁成什么形状都在。

**效果**：在 Pixel 6（Android 17）的桌面上：

- 默认的圆形图标里，前景外面露出一圈背景。在系统设置里把图标的形状换成别的，换的是背景的轮廓，前景还在正中。
- 打开主题图标时，主屏幕上用的是 `icon-monochrome.png`，按系统的颜色画；应用抽屉里的图标不换。

### 背景用一个颜色

```json
{
  "iconBackground": "#0A84FF"
}
```

写成 `#RRGGBB` 或 `#RGB`。`icon-background.png` 和 `iconBackground` 只能用一个，两个都给报错。都没给时背景是白色。

### 没放图标

不放 `icon-foreground.png` 时没有图标，桌面上是系统默认的图标，App 照常能跑，生成不报错。

只放了背景、单色图或者只写了 `iconBackground`、却没有前景时报错：它们只跟着前景用，单独放没有作用。

### 这些文件不是 Android 的图标

`icon.png`、`icon.icon` 是 iOS 的图标文件。Android 项目里放了它们，生成报错，并说 Android 上放什么。

## 启动屏

启动屏是 App 打开时、界面出来之前显示的画面：一个底色，正中一个圆形的图。从 Android 12 起，系统每次打开 App 都显示它；在 Android 11 上，生成的 App 也显示同样的启动屏。

### 写底色

```json
{
  "launchScreen": "#FFFFFF"
}
```

或者浅色、深色模式各写一个：

```json
{
  "launchScreen": { "light": "#FFFFFF", "dark": "#101826" }
}
```

**效果**：启动屏的底色是写的颜色。深色模式下用 `dark`：在 Pixel 6（Android 17）上打开深色模式，启动屏是 `#101826`。

- 写成 `#RRGGBB` 或 `#RGB`。写成对象时 `light`、`dark` 两个都要写。
- 写错了（不是这两种写法）**不报错**，当作没写。
- 不写时底色跟着系统的深浅色：浅色模式是浅色，深色模式是深色。

### 放一张图

项目根目录放一张 `launch.png`，**正好 1152×1152 像素**的 PNG。

**效果**：启动屏正中显示这张图，只露出正中直径 768 像素的圆，圆外的部分被裁掉。图要画在这个圆里。

不放 `launch.png` 时，启动屏正中是 App 的图标。图标也没有时，是系统默认的图标。

`launch.storyboard` 是 iOS 的启动屏文件，Android 项目里放了它，生成报错。

## 声明自定义协议

```json
{
  "urlSchemes": ["shop"]
}
```

**效果**：生成的 App 登记了 `shop` 这个协议，`shop://…` 的链接能打开它。App 被链接打开时，`application` 派发 [`openurl`](../api/application.md)，`url` 是整个链接。

- 协议名不带 `://`，以字母开头，只用字母、数字、`+`、`-`、`.`。
- **必须小写**：Android 认协议名时分大小写。
- `http`、`https`、`file`、`content`、`intent`、`android-app` 不是自定义协议，写了报错。

## 固定页面的方向

```json
{
  "screenOrientation": "portrait"
}
```

**效果**：页面只竖着显示，手机横过来也不转。

取值是 Android 的这几个名字之一：`unspecified`、`behind`、`landscape`、`portrait`、`reverseLandscape`、`reversePortrait`、`sensorLandscape`、`sensorPortrait`、`userLandscape`、`userPortrait`、`sensor`、`fullSensor`、`nosensor`、`user`、`fullUser`、`locked`。不写时不限制，跟着手机转。

## 声明权限

```json
{
  "permissions": ["android.permission.VIBRATE"]
}
```

**效果**：生成的 App 声明了这些权限。

- 写权限的全名，比如 `android.permission.CAMERA`，不写 `CAMERA`。
- 联网的权限 `android.permission.INTERNET` 运行时自己已经带着，不用写。
- 要用户同意的权限（相机、麦克风、定位这类）只声明还不够，用到时还要向用户申请，见[申请运行时权限](permissions.md)。

## 允许明文 HTTP

```json
{
  "cleartextDomains": ["127.0.0.1", "localhost"]
}
```

**效果**：`fetch()`、`WebSocket`、网页能用明文的 `http://`、`ws://` 访问这几个主机。

- 只写主机名：不带协议、端口和路径。
- 只对写的这个主机生效，不包括它的子域名。
- 没写在这里的主机，明文 HTTP 被系统拒绝。

## 添加 Gradle 插件与工程文件

```json
{
  "gradlePlugins": [
    { "id": "com.google.gms.google-services", "version": "4.4.2" }
  ],
  "appFiles": {
    "google-services.json": "google-services.json"
  }
}
```

**效果**：生成 `android/` 时，带 `version` 的插件写入根 `android/build.gradle.kts`（`apply false`），全部插件写入 `android/app/build.gradle.kts` 的 `plugins {}`，并把 `appFiles` 里的文件复制到 `android/app/` 下。

- 插件包自己的 `nacre-android.json` 也可以声明 `gradlePlugins`。
- `appFiles` 的目标路径不能覆盖 CLI 管理的 `build.gradle.kts`、`proguard-rules.pro`、`src/main/AndroidManifest.xml`、`src/main/kotlin/` 和 `src/main/res/`。

## 写错时的报错

配置有错时，生成在改动任何文件之前停下，报错以 `nacre:` 开头，是英文的：

| 情况 | 报错 |
| --- | --- |
| 找不到 `nacre.config.json` | `cannot find <项目目录>/nacre.config.json` |
| 没写 `platform` | `nacre.config.json needs "platform": "ios" or "android"; a project targets one platform` |
| `platform` 写错了 | `"platform" in nacre.config.json must be "ios" or "android"; got "web"` |
| 没装 `@nacrejs/android` | `@nacrejs/android is not installed in <项目目录>. It holds the runtime and the app shell this command puts into android/. Run: npm install @nacrejs/android` |
| 写了 iOS 的键 | `"bundleId" is an iOS key; on Android the package name is "applicationId"` |
| 放了 iOS 的图标文件 | `icon.png is an iOS file; on Android the app icon has layers: icon-foreground.png (432×432) and optionally icon-background.png or "iconBackground"` |
| 放了 iOS 的启动屏文件 | `launch.storyboard is an iOS file; on Android the launch screen is "launchScreen" for the background and launch.png (1152×1152) for the image` |
| 没写 `name` 或 `applicationId` | `nacre.config.json must have "name" and "applicationId"` |
| `name` 不是字符串或者是空的 | `"name" in nacre.config.json must be a non-empty string: it names the Gradle project. For the name shown under the icon, use "displayName"` |
| `name` 里有 Gradle 不收的字符 | `"name" in nacre.config.json names the Gradle project and cannot contain / \ : < > " ? * \| or control characters; got "My/App". For the name shown under the icon, use "displayName"` |
| `applicationId` 不是字符串 | `applicationId must be a string with at least two segments separated by dots, each starting with a letter and using only letters, digits and _, e.g. "com.example.shop"; got 42` |
| `applicationId` 的格式不对 | `applicationId "shop" is not a valid package name: it needs at least two segments separated by dots, each starting with a letter and using only letters, digits and _, e.g. "com.example.shop"` |
| `displayName` 是空串 | `displayName must be a non-empty string; got ""` |
| 写了 `languages`，`displayName` 却既不是字符串也不是按语言写的对象 | `displayName must be a string, or an object written per language` |
| 按语言写了，但没写 `languages` | `displayName is written per language, but the app does not declare its languages. Add languages, e.g. ["en","zh-Hans"]` |
| 出现了 `languages` 里没有的语言 | `displayName: zh-CN is not in languages (en, zh-Hans). Is the language code misspelled, or missing from languages?` |
| 默认语言的那一句没写 | `displayName has no text for the default language en` |
| `languages` 不是数组，或者是空的 | `languages must be a list of language codes, the first one being the default, e.g. ["en", "zh-Hans"]` |
| 语言代码不像语言代码 | `languages: "english!" does not look like a language code (e.g. en, zh-Hans, pt-BR)` |
| 一种语言写了两次 | `languages: en is listed twice` |
| `versionName` 不是非空字符串 | `versionName must be a non-empty string such as "1.2.0"; got 1.2` |
| `versionCode` 不是 1 到 2100000000 的整数 | `versionCode must be an integer from 1 to 2100000000; got "34"` |
| `minSdk` 不在范围里 | `minSdk must be an integer from 30 (the lowest the runtime supports) to 37 (the SDK it compiles against); got 29` |
| 图标的一层不是 432×432 像素 | `icon-foreground.png is 512×512. Each icon layer must be a 432×432 PNG (108dp at 4x); keep the artwork inside the center circle 264 pixels across, the part every launcher shows` |
| 图标的一层不是 PNG（比如把 JPEG 改了个扩展名） | `icon-foreground.png is not a PNG file (bad file signature). Each icon layer must be …`，后半句同上 |
| 图标的一层是一个目录 | `icon-foreground.png is a directory. Each icon layer must be …`，后半句同上 |
| 有背景或单色图，没有前景 | `icon-background.png needs icon-foreground.png: the foreground layer is the icon, the other layers only go with it. Add icon-foreground.png, or remove icon-background.png` |
| `icon-background.png` 和 `iconBackground` 都给了 | `Use icon-background.png or "iconBackground" for the icon background, not both` |
| `iconBackground` 写错了 | `"iconBackground" must be one color written as #RRGGBB or #RGB, e.g. "#0A84FF"; got "blue"` |
| `launch.png` 不是 1152×1152 像素 | `launch.png is 1024×1024. The launch screen image on Android must be a 1152×1152 PNG (288dp at 4x); only the center circle 768 pixels across shows` |
| `urlSchemes` 不是数组 | `urlSchemes must be a list of scheme names (without ://), e.g. ["myapp"]` |
| 协议名写错了 | `urlSchemes: "myapp://" is not a scheme name. It must start with a letter, followed only by letters, digits, +, - and . (no ://)` |
| 协议名有大写 | `urlSchemes: "MyApp" must be lowercase: Android matches schemes case-sensitively and expects them in lowercase` |
| 写了不是自定义的协议 | `urlSchemes: https is not a custom scheme; an app that declares it is not opened by it. To open the app from https links, set up App Links, not this` |
| 协议名写了两次 | `urlSchemes: myapp is listed twice` |
| `screenOrientation` 写错了 | `screenOrientation has no value "sideways"; expected one of: unspecified, behind, landscape, portrait, reverseLandscape, reversePortrait, sensorLandscape, sensorPortrait, userLandscape, userPortrait, sensor, fullSensor, nosensor, user, fullUser, locked` |
| `permissions` 不是数组 | `permissions must be a list of full permission names, e.g. ["android.permission.CAMERA"]` |
| 权限只写了短名 | `permissions: "CAMERA" is not a full permission name; did you mean "android.permission.CAMERA"? Write it like "android.permission.CAMERA"` |
| 权限写了两次 | `permissions: android.permission.CAMERA is listed twice` |
| `cleartextDomains` 不是数组 | `cleartextDomains must be a list of host names (no scheme, port or path), e.g. ["127.0.0.1", "localhost"]` |
| 主机名带了协议、端口或路径 | `cleartextDomains: "http://localhost" is not a host name; write only the host, without scheme, port or path, e.g. "localhost"` |
| 主机名写了两次（不分大小写） | `cleartextDomains: localhost is listed twice` |
| `entry` 不是非空字符串 | `"entry" in nacre.config.json must be a non-empty string, the path of your JS file in the project, such as "dist/main.js"; got 42` |
| `entry` 指到项目外面 | `"entry" in nacre.config.json must be inside the project, relative to nacre.config.json; got "../main.js"` |
| `entry` 指到 `android/` 里 | `"entry" in nacre.config.json points into android/, which nacre generates and may delete; have your bundler write somewhere else in the project, such as dist/main.js; got "android/main.js"` |
| `entry` 写的文件不存在 | `cannot find JS entry dist/main.js in <项目目录>. Run your bundler first, or fix "entry" in nacre.config.json` |
| 没写 `entry`，项目里也没有 `main.js` | `cannot find JS entry main.js in <项目目录>. Write your app in main.js, or set "entry" in nacre.config.json to the file your bundler writes` |

装了带原生模块的包时还会查那个包，报错见[写自己的原生模块](native-modules.md#生成时的报错)。

## 参见

- [建一个 Android App](your-own-app.md)：从零建项目、生成、编译、装到手机上
- [写自己的原生模块](native-modules.md)：把原生代码接进来
