---
type: concept
---

# CLI 参考

`nacre` 是 `@nacrejs/cli` 提供的命令。它建新项目、从 `nacre.config.json` 生成 iOS 工程、在 iOS 模拟器上编译并运行 App、检查这台电脑缺什么。它装在项目的 `devDependencies` 里，在项目里用 `npx nacre` 调，或者写进 npm 的脚本（`nacre create` 建的项目里，`npm start` 就是 `nacre run`）。

日常顺序只有两步：`nacre create` 建好项目后，直接跑 `npm start`（即 `nacre run`）；`ios/` 不存在或配置、图标、能力包有变动时，`nacre run` 会自动调用 `nacre generate`，否则只更新 JS 入口后直接编译启动。只有当你不经过 `nacre run`、要把工程交给 Xcode 运行或打真机包时，才需要手动跑一次 `npx nacre generate`。

| 命令 | 做什么 |
| --- | --- |
| [`nacre create <目录>`](#nacre-create) | 建一个新项目，装好依赖 |
| [`nacre run [目录]`](#nacre-run) | 编译 App，在 iOS 模拟器上运行，把它的输出接到终端 |
| [`nacre generate [目录]`](#nacre-generate) | 从 `nacre.config.json` 生成 `ios/` |
| [`nacre doctor [目录]`](#nacre-doctor) | 检查编译和运行要的东西齐不齐，缺的怎么装 |

`[目录]` 是项目的目录，不写就是当前目录。`nacre --help` 列出这几条命令，`nacre <命令> --help` 列出一条命令的选项，`nacre --version` 给出版本号。

出错时命令打一行以 `nacre:` 开头的报错，退出码是 1。

## nacre create

```
nacre create <目录> [--platform ios|android] [--name <名字>] [--id <包名>] [--no-install]
```

在 `<目录>` 里建一个新项目，然后在里面跑 `npm install`。`<目录>` 必须是不存在的，或者是空的（只有 `.git` 也算空）；写 `.` 是当前目录。

| 选项 | 含义 |
| --- | --- |
| `--platform` | App 的平台，`ios` 或 `android`。在终端里不写时会问；不在终端里（比如脚本里）必须写 |
| `--name` | 写进 `nacre.config.json` 的 `name`。默认从目录名来：`my-shop` 得到 `MyShop` |
| `--id` | 包名（`bundleId`）。默认是 `com.example.` 加上小写的名字：`com.example.myshop` |
| `--no-install` | 只写文件，不跑 `npm install` |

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

**效果**：建出 `my-app/` 并装好依赖，`nacre create` 结束时打出：

```
Created my-app: iOS app "MyApp", com.example.myapp

Next:
  cd my-app && npm install && npm start

npm start runs nacre run: it builds the app, runs it in the iOS simulator and shows its log here.
Edit main.js and run it again.
```

建出的项目里有这几样：

| 文件 | 内容 |
| --- | --- |
| `main.js` | App 的全部代码：一个窗口、一个标题和一个数点击次数的按钮 |
| `nacre.config.json` | `platform`、`name`、`bundleId` 和启动屏的底色，见[配置 App](../guides/project-config.md) |
| `package.json` | 依赖和两个脚本：`npm start`（`nacre run`）、`npm run check`（类型检查） |
| `tsconfig.json` | 类型检查的配置，检查 `main.js` |
| `icon.png` | App 图标，一张 1024×1024 像素的 PNG。换成自己的图，文件名不变 |
| `.gitignore` | 不提交 `node_modules/` 和生成的 `ios/` |

`package.json` 里的 `@nacrejs/cli`、`@nacrejs/ios`、`@nacrejs/types` 写的是和这个 `@nacrejs/cli` 完全相同的版本号。这几个包总是同一个版本一起发布，同一个版本的命令、运行时和类型是一起测过的。升级时三个一起换成新版本的 `.tgz` 地址重新 `npm install -D`。

### 写错时

什么文件都不写，报错：

| 情况 | 报错 |
| --- | --- |
| 目录不是空的 | `nacre: /Users/me/my-app is not empty; nacre create needs a new or empty directory` |
| 不在终端里、没写 `--platform` | `nacre: --platform must be "ios" or "android"` |
| `--id` 不是合法的包名 | `nacre: --id "shop" is not a valid bundle ID: it needs two or more parts separated by dots, each made of letters, digits and -, e.g. "com.example.shop"` |

`npm install` 失败时（比如没联网），项目的文件已经写好了，报错里给出接着做的命令：

```
nacre: npm install failed in my-app. The project files are there; run cd my-app && npm install && npm start to try again
```

## nacre run

```
nacre run [目录] [--target <模拟器>]
```

编译 App 的 Debug 版，装到 iOS 模拟器上运行，把 App 的输出接到这个终端。按 Ctrl+C 结束。

它按顺序做这几件事：

1. 检查项目：`nacre.config.json`、[JS 入口](#js-入口)、`@nacrejs/ios` 有没有装上。
2. 选一个模拟器，见[选哪个模拟器](#选哪个模拟器)。
3. `ios/` 不存在或者过期了，就重新生成；没过期，只把 JS 入口拷进去。见[什么时候重新生成](#什么时候重新生成)。
4. 编译。
5. 模拟器没开着就启动它，并打开模拟器的窗口。
6. 装上 App，关掉正在跑的那一份，再启动它。

```bash
npm start
```

**效果**：第一次跑时生成 `ios/`、编译要一两分钟，之后只编改了的部分。终端里打出：

```
Generating ios/ (not generated yet)
…
Building for iPhone 17 (iOS 26.0)...
Booting iPhone 17 (iOS 26.0)...
Running com.example.myapp on iPhone 17 (iOS 26.0) (Ctrl+C to stop)
[nacre] Nacre 0.2.0, V8 14.9.207.39 initialized in …
[nacre] builtin script ready in … (61 parts)
[nacre] main.js finished in …
Hello from Nacre
```

模拟器上显示「Hello, Nacre」和一个按钮，点一下按钮，终端里多一行 `tapped 1`。

模拟器没开时，`nacre run` 先让它开机。刚建好的模拟器第一次开机很慢，实测一次是十几分钟；之后再开机就快了。

改了 `main.js`，按 Ctrl+C 停下，再跑一次 `npm start`。JS 打在 App 包里，每次改了都要重新编译、重新装。

`nacre run` 只在模拟器上跑 Debug 版。装到真机上、编要发布的包，用 Xcode 打开 `ios/<name>.xcodeproj`，见[建一个自己的 App](../guides/your-own-app.md#装到真机上)。

### 选哪个模拟器

App 只能在 iPhone 的模拟器上跑，模拟器的 iOS 版本不能低于 App 最低支持的版本（`nacre.config.json` 的 `deploymentTarget`，默认 18）。符合的模拟器里，已经开着的优先，都没开就用 Xcode 列出的第一个。

`--target` 指定一个，写模拟器的名字或者 UDID：

```bash
npx nacre run --target "iPhone 17 Pro"
```

没有符合的模拟器时报错，说明去哪里装：

```
nacre: no iPhone simulator with iOS 18 or later. Add an iPhone simulator in Xcode: install the iOS 18 simulator in Xcode > Settings > Components if it is not there, then add an iPhone in Window > Devices and Simulators
```

### 什么时候重新生成

`nacre run` 在 `ios/` 里记着上一次生成时项目的样子。下面这些变了，它就重新生成 `ios/`，并在终端里说明是因为什么：

- `nacre.config.json`
- 装的 `@nacrejs/ios`、能力包的版本，装了或者卸了能力包
- `icon.png`、`icon.icon`、`launch.png`、`launch.storyboard`
- `assets/` 里的文件
- `@nacrejs/cli` 的版本

只改了 JS 时不重新生成，只把 JS 入口拷进 `ios/`，终端里打出 `ios/ is up to date`。

## nacre generate

```
nacre generate [目录] [--no-xcodegen]
```

从 `nacre.config.json` 和装上的包生成 `ios/`：启动壳、工程描述、资源、App 图标、启动屏、[JS 入口](#js-入口)，然后用 [XcodeGen](https://github.com/yonaskolb/XcodeGen) 把工程描述变成 Xcode 工程 `ios/<name>.xcodeproj`。`nacre run` 需要时会自己调它；要把生成接进自己的流程、或者只想拿到 Xcode 工程时，直接调。

```bash
npx nacre generate
```

**效果**：项目里出现 `ios/`，终端最后几行是：

```
Generated ios (runtime: framework)
Capability packages: none (core only)
JS entry: main.js -> ios/JS/main.js
Next: nacre run, or open ios/MyApp.xcodeproj in Xcode
```

生成之前先检查全部配置、图标和装上的包，有一处不对就停下、报错，什么文件都不动。各种报错见[配置 App](../guides/project-config.md)。

`ios/` 整个目录是生成的：手改的内容下次生成就被盖掉，删掉也能随时重新生成。它不进版本库。

`--no-xcodegen` 只写出工程描述 `ios/project.yml`，不调 XcodeGen。没装 XcodeGen 时，`nacre generate` 停下并提示 `brew install xcodegen`。

## nacre doctor

```
nacre doctor [目录]
```

检查编译和运行这个项目要的东西：Node、项目的配置和 JS 入口、装上的 `@nacrejs/ios`、Mac 的芯片、Xcode、XcodeGen、能用的 iPhone 模拟器。目录里没有 `nacre.config.json` 时，两个平台要的东西都检查。

每一项一行：`✓` 是齐了，`✗` 是缺了、编译或运行会失败，下面缩进的几行是怎么补；`!` 是值得知道、但不影响运行的。有 `✗` 时退出码是 1。

```bash
npx nacre doctor
```

在项目外（还没有装 `@nacrejs/cli` 时），可以用 `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor`。

**效果**（这台 Mac 上还没有建模拟器）：

```
Checking /Users/me/my-app

General
  ✓ Node.js 22.12.0
  ✓ nacre.config.json: iOS app "MyApp"
  ✓ JS entry main.js
  ✓ @nacrejs/ios 0.2.0

iOS
  ✓ Apple Silicon Mac
  ✓ Xcode 27.2 (/Applications/Xcode.app/Contents/Developer)
  ✓ XcodeGen 2.46.0
  ✗ No iPhone simulator with iOS 18 or later
      Install the iOS 18 simulator in Xcode > Settings > Components if it is not there,
      then add an iPhone in Window > Devices and Simulators

1 problem found: see the ✗ lines above.
```

编 iOS 的 App 要一台 Apple Silicon 芯片的 Mac、Xcode 26 或更新、XcodeGen、Node 20 或更新。

## JS 入口

App 的 JS 是一个文件，`nacre generate` 和 `nacre run` 把它原样拷进 App。默认是项目根目录的 `main.js`；用打包工具时，在 `nacre.config.json` 里用 `entry` 写打包出来的那个文件：

```json
{
  "platform": "ios",
  "name": "MyApp",
  "bundleId": "com.example.myapp",
  "entry": "dist/main.js"
}
```

**效果**：生成时拷的是 `dist/main.js`，终端里打出 `JS entry: dist/main.js -> ios/JS/main.js`。

`entry` 是相对项目目录的路径，必须在项目目录里面，不能指到 `ios/` 里。文件不存在时 `nacre run` 和 `nacre generate` 停下：

```
nacre: cannot find JS entry dist/main.js in /Users/me/my-app. Run your bundler first, or fix "entry" in nacre.config.json
```

### 用打包工具

一个文件写不下、要用 npm 上的包、要写 TypeScript 时，用打包工具把它们合成一个文件，`entry` 指向输出的文件。命令不替你打包：先打包，再 `nacre run`。用 esbuild 时这样写 `package.json` 的脚本：

```json
{
  "scripts": {
    "build": "esbuild src/main.js --bundle --format=iife --platform=neutral --charset=utf8 --outfile=dist/main.js",
    "start": "npm run build && nacre run"
  }
}
```

**效果**：`npm start` 先把 `src/` 下的代码打成 `dist/main.js`，再编译运行。

打包的参数有四条要求：

| 参数 | 为什么 |
| --- | --- |
| `--format=iife` | 运行时把 JS 入口当普通脚本执行，ES 模块的 `import`、`export` 在普通脚本里是语法错误 |
| `--platform=neutral` | 不让打包器注入 `process`、`Buffer` 这些 Node 的垫片，运行时里没有它们 |
| 不加 `--minify` | 报错的行号是打包产物里的行号，要到产物里去对，压缩了就没法对 |
| `--charset=utf8` | 中文原样留在产物里，压成转义序列就没法读了 |

用别的打包工具也行，满足这四条即可。

## 参见

- [建一个自己的 App](../guides/your-own-app.md)：从 `nacre create` 开始，到装到真机上
- [配置 App](../guides/project-config.md)：`nacre.config.json` 的全部配置项、图标、启动屏
- [核心和能力包](capabilities.md)：装了哪个能力包，生成的工程里才有它
