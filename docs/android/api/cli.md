---
type: concept
---

# CLI 参考

`nacre` 是 `@nacrejs/cli` 提供的命令。它建新项目、从 `nacre.config.json` 生成 Android 工程、编译 App 并在手机或模拟器上运行、检查这台电脑缺什么。它装在项目的 `devDependencies` 里，在项目里用 `npx nacre` 调，或者写进 npm 的脚本（`nacre create` 建的项目里，`npm start` 就是 `nacre run`）。

日常顺序只有两步：`nacre create` 建好项目后，直接跑 `npm start`（即 `nacre run`）；`android/` 不存在或配置、图标、原生模块有变动时，`nacre run` 会自动调用 `nacre generate`，否则只更新 JS 入口后直接编译安装。只有当你不经过 `nacre run`、要把工程交给 Android Studio 或自己跑 Gradle 编 Release 包时，才需要手动跑一次 `npx nacre generate`。

| 命令 | 做什么 |
| --- | --- |
| [`nacre create <目录>`](#nacre-create) | 建一个新项目，装好依赖 |
| [`nacre run [目录]`](#nacre-run) | 编译 App，装到手机或模拟器上运行，把它的输出接到终端 |
| [`nacre generate [目录]`](#nacre-generate) | 从 `nacre.config.json` 生成 `android/` |
| [`nacre doctor [目录]`](#nacre-doctor) | 检查编译和运行要的东西齐不齐，缺的怎么装 |

`[目录]` 是项目的目录，不写就是当前目录。`nacre --help` 列出这几条命令，`nacre <命令> --help` 列出一条命令的选项，`nacre --version` 给出版本号。

出错时命令打一行以 `nacre:` 开头的报错，退出码是 1。

## nacre create

```
nacre create <目录> [--platform ios|android] [--name <名字>] [--id <包名>] [--no-install]
```

在 `<目录>` 里建一个新项目，然后在里面跑 `npm install`（除非传了 `--no-install`）。`<目录>` 必须是不存在的，或者是空的（只有 `.git` 也算空）；写 `.` 是当前目录。

| 选项 | 含义 |
| --- | --- |
| `--platform` | App 的平台，`ios` 或 `android`。在终端里不写时会问；不在终端里（比如脚本里）必须写 |
| `--name` | 写进 `nacre.config.json` 的 `name`。默认从目录名来：`my-shop` 得到 `MyShop` |
| `--id` | 包名（`applicationId`）。默认是 `com.example.` 加上小写的名字：`com.example.myshop` |
| `--no-install` | 只写文件，不跑 `npm install` |

因为包发布在 GitHub Releases 而非 npm，这里传 `--no-install` 先生成项目骨架，再从 Release 安装三个 `.tgz` 包：

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create shop --platform android --no-install
cd shop
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

**效果**：建出 `shop/`，装好依赖，终端里打出：

```
Created shop: Android app "Shop", com.example.shop
Running npm install...
…
Next:
  cd shop && npm start

npm start runs nacre run: it builds the app, runs it in an Android emulator or phone and shows its log here.
Edit main.js and run it again.
```

建出的项目里有这几样：

| 文件 | 内容 |
| --- | --- |
| `main.js` | App 的全部代码：一个标题和一个数点击次数的按钮 |
| `nacre.config.json` | `platform`、`name`、`applicationId`、图标的背景色和启动屏的底色，见[配置 App](../guides/project-config.md) |
| `package.json` | 依赖和两个脚本：`npm start`（`nacre run`）、`npm run check`（类型检查） |
| `tsconfig.json` | 类型检查的配置，检查 `main.js` |
| `icon-foreground.png` | App 图标的前景，一张 432×432 像素的 PNG。换成自己的图，文件名不变 |
| `.gitignore` | 不提交 `node_modules/` 和生成的 `android/` |

`package.json` 里的 `@nacrejs/cli`、`@nacrejs/android`、`@nacrejs/types` 写的是和这个 `@nacrejs/cli` 完全相同的版本号。这几个包总是同一个版本一起发布，同一个版本的命令、运行时和类型是一起测过的。升级时三个一起换成对应版本的 Release `.tgz` 包。

### 写错时

什么文件都不写，报错：

| 情况 | 报错 |
| --- | --- |
| 目录不是空的 | `nacre: /Users/me/shop is not empty; nacre create needs a new or empty directory` |
| 不在终端里、没写 `--platform` | `nacre: --platform must be "ios" or "android"` |
| `--id` 不是合法的包名 | `nacre: --id: applicationId "shop" is not a valid package name: it needs at least two segments separated by dots, each starting with a letter and using only letters, digits and _, e.g. "com.example.shop"` |

`npm install` 失败时（比如没联网），项目的文件已经写好了，报错里给出接着做的命令：

```
nacre: npm install failed in shop. The project files are there; run cd shop && npm install && npm start to try again
```

## nacre run

```
nacre run [目录] [--target <设备>]
```

编译 App 的 Debug 版，装到连着的手机或者模拟器上运行，把 App 的输出接到这个终端。按 Ctrl+C 结束。

它按顺序做这几件事：

1. 检查项目：`nacre.config.json`、[JS 入口](#js-入口)、`@nacrejs/android` 有没有装上、Android SDK 在哪里。
2. 选一台设备，见[选哪台设备](#选哪台设备)。
3. `android/` 不存在或者过期了，就重新生成；没过期，只把 JS 入口拷进去。见[什么时候重新生成](#什么时候重新生成)。
4. 选的是一个还没开的模拟器，就启动它，等它开完机。
5. 用 Gradle 编译。
6. 装上 App，关掉正在跑的那一份，再启动它。

```bash
npm start
```

**效果**：第一次跑时生成 `android/`、编译要几分钟（Gradle 和编译工具从网上下载），之后只编改了的部分。终端里打出：

```
Generating android/ (not generated yet)
Generated android (runtime: framework)
JS entry: main.js -> android/app/src/main/assets/main.js
Building the Debug APK...
…
BUILD SUCCESSFUL in …
Installing on 19151FDF600DRW (Pixel 6, arm64-v8a, armeabi-v7a, armeabi, API 37)...
Performing Streamed Install
Success
Running com.example.shop on 19151FDF600DRW (Pixel 6, arm64-v8a, armeabi-v7a, armeabi, API 37) (Ctrl+C to stop)
--------- beginning of main
Hello from Nacre
```

手机上屏幕正中显示「Hello, Nacre」和一个蓝色的按钮，点一下按钮，标题变成「Tapped once」，终端里多一行 `tapped 1`。终端里显示的是 App 在标签 `Nacre` 下打的日志：`console.log()`、`console.warn()`、`console.error()` 的输出都在这里。

手机锁着屏时 App 照样装上、启动，但被锁屏挡着，解锁之后才看得到。

改了 `main.js`，按 Ctrl+C 停下，再跑一次 `npm start`。JS 打在安装包里，每次改了都要重新编译、重新装。

`nacre run` 只编 Debug 版。编要发布的 Release 包，见[建一个 Android App](../guides/your-own-app.md#编-release-包)。

### 选哪台设备

设备要能运行运行时：CPU 架构是 arm64-v8a，系统不低于 App 最低支持的版本（`nacre.config.json` 的 `minSdk`，默认 30，即 Android 11）。设备指的是 `adb devices` 列出的手机和开着的模拟器，以及电脑上建好的模拟器（AVD，Android Virtual Device：一份模拟器的配置，记着模拟哪种手机、用哪个系统镜像）。

| 情况 | 用哪台 |
| --- | --- |
| 连着的设备里只有一台符合 | 用它 |
| 有好几台符合 | 在终端里列出来让你选；不在终端里时报错，列出它们，让你用 `--target` 指定 |
| 一台都没连 | 启动第一个符合的 AVD |
| 也没有符合的 AVD | 报错，列出看到的设备和 AVD、各自为什么不行，说明怎么建一个 |

`--target` 指定一台，写 `adb devices` 列出的序列号，或者 AVD 的名字：

```bash
npx nacre run --target Pixel_9_API_37
```

手机连着、但还没允许这台电脑调试它时，它不算符合的设备。`nacre run` 和 `nacre doctor` 列设备时，这台手机的那一行说明怎么做：

```
19151FDF600DRW: unauthorized: unlock the phone and allow USB debugging in the prompt on its screen
```

不是 arm64 芯片的电脑（Intel 芯片的 Mac、大多数 Linux 电脑）不能运行 arm64-v8a 的模拟器，只能用手机。

启动的模拟器在命令结束之后还开着，下次 `nacre run` 直接用它。

### 什么时候重新生成

`nacre run` 在 `android/` 里记着上一次生成时项目的样子。下面这些变了，它就重新生成 `android/`，并在终端里说明是因为什么：

- `nacre.config.json`
- 装的 `@nacrejs/android`、原生模块的包的版本，装了或者卸了原生模块的包
- `icon-foreground.png`、`icon-background.png`、`icon-monochrome.png`、`launch.png`
- `assets/` 里的文件
- `@nacrejs/cli` 的版本

只改了 JS 时不重新生成，只把 JS 入口拷进 `android/`，终端里打出 `android/ is up to date`。

## nacre generate

```
nacre generate [目录]
```

从 `nacre.config.json` 和装上的包生成 `android/`：启动壳、Gradle 的工程、资源、App 图标、启动屏、[JS 入口](#js-入口)。`nacre run` 需要时会自己调它；要把生成接进自己的流程、或者用 Android Studio 打开工程时，直接调。

```bash
npx nacre generate
```

**效果**：项目里出现 `android/`，终端里打出：

```
Generated android (runtime: framework)
JS entry: main.js -> android/app/src/main/assets/main.js
Next: nacre run, or ./gradlew assembleDebug in android
```

生成之前先检查全部配置、图标和装上的包，有一处不对就停下、报错，什么文件都不动。各种报错见[配置 App 的「写错时的报错」](../guides/project-config.md#写错时的报错)。

`android/` 整个目录是生成的：手改的内容下次生成就被盖掉，删掉也能随时重新生成。它不进版本库。

## nacre doctor

```
nacre doctor [目录] [--runtime=source]
```

检查编译和运行这个项目要的东西：Node、项目的配置和 JS 入口、装上的 `@nacrejs/android`、JDK、Android SDK 和里面的 SDK Platform、`adb`、能运行 App 的设备和 AVD。目录里没有 `nacre.config.json` 时，两个平台要的东西都检查；在项目目录外可以直接运行 `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor`。

每一项一行：`✓` 是齐了，`✗` 是缺了、编译或运行会失败，下面缩进的几行是怎么补；`!` 是值得知道、但不影响运行的，比如连着一台不能运行 App 的设备。有 `✗` 时退出码是 1。

```bash
npx nacre doctor
```

**效果**（连着一台手机，没装模拟器）：

```
Checking /Users/me/shop

General
  ✓ Node.js 22.12.0
  ✓ nacre.config.json: Android app "Shop"
  ✓ JS entry main.js
  ✓ @nacrejs/android 0.2.0

Android
  ✓ JDK 21.0.13.1 (JAVA_HOME)
  ✓ Android SDK /opt/homebrew/share/android-commandlinetools (ANDROID_HOME)
  ✓ Android SDK Platform android-37
  ✓ adb
  ✓ 19151FDF600DRW (Pixel 6, arm64-v8a, armeabi-v7a, armeabi, API 37)
  ! Android Emulator: not installed, so only connected phones can be used
      sdkmanager "emulator"

No problems found.
```

编 Android 的 App 要 JDK 17 或更新、装了 SDK Platform 37 和 platform-tools 的 Android SDK（环境变量 `ANDROID_HOME` 指向它；没设时，macOS 上找 Android Studio 默认装的 `~/Library/Android/sdk`）、Node 20 或更新。Gradle 用的是 `JAVA_HOME` 里的 JDK，没设时用 `PATH` 里的 `java`。

`--runtime=source` 另外检查 NDK 29.0.14206865。它只在从 Nacre 仓库里的运行时源码编译时用到，平常用不着。

## JS 入口

App 的 JS 是一个文件，`nacre generate` 和 `nacre run` 把它原样拷进 App。默认是项目根目录的 `main.js`；用打包工具时，在 `nacre.config.json` 里用 `entry` 写打包出来的那个文件：

```json
{
  "platform": "android",
  "name": "Shop",
  "applicationId": "com.example.shop",
  "entry": "dist/main.js"
}
```

**效果**：生成时拷的是 `dist/main.js`，终端里打出 `JS entry: dist/main.js -> android/app/src/main/assets/main.js`。

`entry` 是相对项目目录的路径，必须在项目目录里面，不能指到 `android/` 里。文件不存在时 `nacre run` 和 `nacre generate` 停下：

```
nacre: cannot find JS entry dist/main.js in /Users/me/shop. Run your bundler first, or fix "entry" in nacre.config.json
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

- [建一个 Android App](../guides/your-own-app.md)：从 `nacre create` 开始，到编 Release 包
- [配置 App](../guides/project-config.md)：`nacre.config.json` 的全部配置项、图标、启动屏
- [写自己的原生模块](../guides/native-modules.md)：装了哪个原生模块的包，生成的工程里才有它
