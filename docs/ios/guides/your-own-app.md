# 建一个自己的 App

从零建一个用 Nacre 的 iOS App：一条命令建项目，一条命令在模拟器上跑起来。用到的命令都在 [CLI 参考](../api/cli.md) 里。

## 需要什么

| | |
| --- | --- |
| macOS | Apple Silicon |
| Xcode | 26 或更新，并装一个 iOS 18 或更新的模拟器（Xcode → Settings → Components），在 Window → Devices and Simulators 里加一台 iPhone |
| [XcodeGen](https://github.com/yonaskolb/XcodeGen) | `brew install xcodegen`。Nacre 生成的是一份工程描述，由它变成 Xcode 工程 |
| Node | 20 或更新 |

缺了哪样，`npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor` 会列出来，并说明怎么装。

## 1. 建项目

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  nacre create my-app --platform ios --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-ios-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

由于 `@nacrejs/*` 包通过 GitHub Releases 分发而不在 npm 上，这里传 `--no-install` 跳过自动安装，再从 Release 安装对应的 `.tgz` 包（`package.json` 里的 `typescript` 会在执行 `npm install -D …` 时顺带从 npm 装好）。

**效果**：建出 `my-app/` 目录并装好依赖，`nacre create` 结束时输出的提示是：

```
Next:
  cd my-app && npm install && npm start

npm start runs nacre run: it builds the app, runs it in the iOS simulator and shows its log here.
Edit main.js and run it again.
```

`my-app/` 里的 `main.js` 是 App 的全部代码：

```js
/// <reference types="@nacrejs/types" />

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const title = new UILabel();
  title.text = 'Hello, Nacre';
  // …
});
```

`sceneconnect` 是 App 的入口：系统接入一个场景时派发，窗口和页面全由 JS 建。详见 [`application`](../api/application.md)。项目里其余的文件见[项目里每样东西是什么](#项目里每样东西是什么)。

## 2. 跑起来

```bash
cd my-app
npm start
```

**效果**：第一次跑时生成 `ios/`、编译，要一两分钟；模拟器是刚建好的、第一次开机的话，还要再等十几分钟。模拟器开起来，屏幕中间显示「Hello, Nacre」和一个按钮，终端里接着 App 的输出：

```
Running com.example.myapp on iPhone 17 (iOS 26.0) (Ctrl+C to stop)
[nacre] Nacre 0.2.0, V8 14.9.207.39 initialized in …
[nacre] builtin script ready in … (61 parts)
[nacre] main.js finished in …
Hello from Nacre
```

点一下按钮，标题变成「Tapped once」，终端里多一行 `tapped 1`。按 Ctrl+C 结束。

`npm start` 跑的是 [`nacre run`](../api/cli.md#nacre-run)：它选一台模拟器、生成 `ios/`、编译、装上并启动 App。模拟器已经开着时直接用它；要指定哪一台，见 [CLI 参考的「选哪个模拟器」](../api/cli.md#选哪个模拟器)。

## 3. 改一行再跑

把 `main.js` 里的 `'Hello, Nacre'` 改成别的，按 Ctrl+C 停下，再跑一次：

```bash
npm start
```

**效果**：模拟器上的标题跟着变。终端里第一行是 `ios/ is up to date`：只改了 JS 时不重新生成，只重新编译、装上、启动。

JS 打在 App 包里，**每次改了都要重新编译、重新装**，`npm start` 会做这几步。改了 `nacre.config.json`、换了图标、改了 `assets/`、装了或者卸了能力包，`npm start` 会发现并重新生成 `ios/`。

## 4. 检查类型

```bash
npm run check
```

**效果**：没有输出，就是没问题。把 `weight: 'semibold'` 改成 `'semibld'` 再跑，它会告诉你：

```
main.js(20,46): error TS2820: Type '"semibld"' is not assignable to type 'UIFontWeight | undefined'. Did you mean '"semibold"'?
```

类型检查是第一道防线，很多错**只有它查得出来**：属性名拼错了运行时不会报（见[原生类](../api/native-classes.md)），所以别跳过这一步。编辑器里的补全和报错也来自同一份类型，`main.js` 第一行的 `/// <reference types="@nacrejs/types" />` 把它引进来。

## 项目里每样东西是什么

```
my-app/
├─ package.json           依赖和两个脚本：npm start、npm run check
├─ nacre.config.json      App 的名字、包名和其他配置
├─ tsconfig.json          类型检查的配置
├─ main.js                App 的 JS
├─ icon.png               App 图标
├─ launch.png             启动屏上的图（可选）
├─ assets/                图片等资源（可选）
└─ ios/                   ← 生成的，不要手改，也不要提交
```

`nacre.config.json` 里写着 App 的名字（`name`）、包名（`bundleId`）和启动屏的底色。显示名、支持的语言、权限文案也写在这里，见[配置 App](project-config.md)。

`package.json` 里 `@nacrejs/cli`、`@nacrejs/ios`、`@nacrejs/types` 是同一个版本号，升级时一起换成新版本的 `.tgz` 地址重新 `npm install -D`。

`icon.png` 是桌面上的 App 图标：一张 1024×1024 像素的 PNG，文件名固定，放在项目根目录。`nacre create` 放了一张默认的，换成自己的图即可。另一种图标文件和各项细节见[配置 App 的「App 图标」](project-config.md#app-图标)。

`launch.png` 是启动屏正中的那张图。启动屏是 App 的界面出现之前系统显示的画面，它的底色写在 `nacre.config.json` 的 `launchScreen` 里。见[配置 App 的「启动屏」](project-config.md#启动屏)。

`assets/` 下的文件会被放进 App 包的 `JS/assets/`，JS 里这样用：

```js
const icon = UIImage.imageNamed('JS/assets/icon');
```

**效果**：`assets/icon.png`（以及 `icon@2x.png`、`icon@3x.png`）被加载，系统按屏幕倍率自己挑。详见 [`UIImage`](../api/ui-image.md)。

## 用 npm 上的包，或者把代码分成几个文件

运行时执行的是一个 JS 文件，不加载别的文件。代码要分成几个文件、要用 npm 上的包、要写 TypeScript 时，用打包工具把它们合成一个文件，再在 `nacre.config.json` 的 `entry` 里写这个文件。下面用 esbuild：

```bash
npm install -D esbuild
```

把 `main.js` 挪到 `src/main.js`，`package.json` 的脚本改成先打包再运行：

```json
{
  "scripts": {
    "build": "esbuild src/main.js --bundle --format=iife --platform=neutral --charset=utf8 --outfile=dist/main.js",
    "start": "npm run build && nacre run",
    "check": "tsc --noEmit"
  }
}
```

`nacre.config.json` 里加一行 `"entry": "dist/main.js"`，`tsconfig.json` 的 `include` 改成 `["src/**/*.js"]`，`.gitignore` 里加一行 `dist/`。

**效果**：`npm start` 先把 `src/` 下的代码打成 `dist/main.js`，再编译运行。打包参数的四条要求见 [CLI 参考的「用打包工具」](../api/cli.md#用打包工具)。

## 用一个核心里没有的能力

有些能力不在核心里，各是一个单独的包，要用就装。全部的包见[核心和能力包](../api/capabilities.md)。下面以 Keychain（`@nacrejs/keychain`）为例；它不需要权限文案，需要的包还要在 `nacre.config.json` 里写一句，见[配置 App](project-config.md)。

装和 `@nacrejs/ios` 同一个版本的（把 `0.2.0` 换成 `package.json` 里 `@nacrejs/ios` 的版本号）。版本对不上时，生成会停下并说明要的是哪个版本：

```bash
npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-keychain-0.2.0.tgz
```

`main.js` 顶上加一行，让类型进来：

```js
/// <reference types="@nacrejs/types" />
/// <reference types="@nacrejs/keychain" />
```

再跑一次 `npm start`。

**效果**：终端里打出 `Generating ios/ (@nacrejs/keychain added)` 和 `Capability packages: @nacrejs/keychain`，启动日志里 `builtin script ready` 那一行多出 `+ 1 from NacreKeychain`，JS 里可以用 [`application.keychain`](../api/keychain.md) 了。

要权限文案的包（比如面容 ID 的 `@nacrejs/local-authentication`），装了但没在 `nacre.config.json` 里写那一句的话，生成会停下并告诉你缺什么，什么文件都不动：

```
nacre: @nacrejs/local-authentication needs NSFaceIDUsageDescription in Info.plist: a sentence shown to the user explaining why the app needs this permission. Put it in infoPlist in nacre.config.json
```

**装了哪个包，生成的工程就嵌哪个 framework；没装的，产物里没有它。** 没装的时候 `application.keychain` 这个属性不存在，类型检查也会报，不会出现「写的时候没事、跑起来才发现用不了」。

只认你自己写进 `package.json` 的包。某个库依赖了一个能力包，不会让你的 App 悄悄多嵌一个 framework；要用，自己装。

## `ios/` 是生成的，随时可以删掉

`ios/` 整个目录由 `nacre` 从 `@nacrejs/ios` 里的启动壳生成。**手改它没有意义**，下次生成就被盖掉。

```bash
rm -rf ios && npm start
```

**效果**：终端里打出 `Generating ios/ (not generated yet)`，`ios/` 重新出现，照常能编、能跑。

所以它不该进版本库。`nacre create` 写的 `.gitignore` 里已经有 `ios/` 这一行。

## 装到真机上

`nacre run` 只在模拟器上跑。装到真机上要签名，用 Xcode：

1. 跑过一次 `npm start`，或者跑 `npx nacre generate`，`ios/MyApp.xcodeproj` 就有了
2. 在 Xcode 里打开它，在 Signing & Capabilities 里选你的开发者账号
3. 选真机运行

改了 JS 之后，先跑 `npx nacre generate` 把新的 JS 拷进 `ios/`，再在 Xcode 里运行。

> **注意**：生成的工程里 `ENABLE_DEBUG_DYLIB` 是关的。不要打开它，打开之后链接会报错。

要上架的话还有两件事。

**带上第三方声明。** `Nacre.framework` 里编进了第三方的库，你的 App 把它嵌进去，就也在分发这些代码。它们的许可要求分发时附上声明，全文在 `node_modules/@nacrejs/ios/THIRD-PARTY-NOTICES.md`。通常的做法是在 App 里放一个「致谢」或者「开源许可」页，把它显示出来。

**隐私清单。** App Store 要求声明你的 App 收集什么数据（`PrivacyInfo.xcprivacy` 里的 `NSPrivacyTracking` 和 `NSPrivacyCollectedDataTypes`），这份得你自己写，我们替你填反而是错的。**运行时那部分不用你管**：`Nacre.framework` 自带一份，声明了它自己用到的系统 API。

## 不用 CLI、自己建 Xcode 工程

也可以把 `Nacre.xcframework`（在 `node_modules/@nacrejs/ios/` 下）拖进一个已有的工程。核心里没有的能力各是一个单独的 xcframework，在它自己的包里（比如 `node_modules/@nacrejs/keychain/NacreKeychain.xcframework`），要用哪个就一起拖进去并嵌入。**没嵌的能力，对应的属性就不存在**，比如 `'keychain' in application` 会是 `false`。

另外有三条**必须自己配**的，漏了会出问题：

| 配什么 | 漏了会怎样 |
| --- | --- |
| `Other Linker Flags` 加 `-Wl,-stack_size,0x800000` | 真机上主线程的栈不够用 |
| `ENABLE_DEBUG_DYLIB` 设成 `NO` | 上面那条链接器直接报错 |
| 把 JS 目录（含 `main.js`）作为**文件夹引用**加进 App 包 | 运行时找不到 `main.js`，启动后一片空白 |

另外启动壳要在 `AppDelegate` 里起运行时：

```swift
import Nacre

let runtime = NacreRuntime()
if let scripts = Bundle.main.url(forResource: "JS", withExtension: nil) {
    runtime.start(withScriptsDirectory: scripts)
}
```

完整的清单在 `node_modules/@nacrejs/ios/` 里：`nacre-ios.json` 是机器可读的那份，启动壳的原本在它旁边的 `template/`。

## 接下来

- [CLI 参考](../api/cli.md)：`nacre` 的每条命令和选项
- [配置 App](project-config.md)：显示名、语言、权限文案、图标、启动屏
- [原生模块](native-modules.md)：把你自己的或者第三方的原生 SDK 接进来给 JS 调
- [API 文档](../api/README.md)：运行时提供的全部能力
- [运行时怎么工作](../api/how-it-works.md)：JS 和界面在同一个线程上，这对所有 API 都成立
- [`application`](../api/application.md)：App 实例、场景、全局错误出口
