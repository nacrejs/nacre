# 建一个 Android App

从零建一个用 Nacre 的 Android App：一条命令建项目，一条命令在手机或模拟器上跑起来。用到的命令都在 [CLI 参考](../api/cli.md) 里。

## 需要什么

| | |
| --- | --- |
| 电脑 | macOS 或 Linux |
| Node | 20 或更新 |
| JDK | 17 或更新。编译用的 Gradle 跑在它上面 |
| Android SDK | 装好 platform-tools 和 Android SDK Platform 37（Android Studio 的 SDK Manager 里能装，命令行是 `sdkmanager "platform-tools" "platforms;android-37.0"`），并把环境变量 `ANDROID_HOME` 设成 SDK 的目录 |
| 手机或模拟器 | Android 11 或更新、arm64 的手机，在开发者选项里打开「USB 调试」，用线连着电脑；或者一个 arm64 的模拟器（Apple 芯片的 Mac 上能跑），在 Android Studio 的 Device Manager 里建 |

缺了哪样，`npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor` 会列出来，并说明怎么装。

## 1. 建项目

因为包发布在 GitHub Releases 而非 npm，这里传 `--no-install` 先生成项目骨架，再从 Release 安装三个 `.tgz` 包：

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create shop --platform android --no-install
cd shop
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

**效果**：建出 `shop/` 目录并装好依赖。`nacre create` 写好项目文件后会提示下一步：

```
Next:
  cd shop && npm start

npm start runs nacre run: it builds the app, runs it in an Android emulator or phone and shows its log here.
Edit main.js and run it again.
```

`shop/` 里的 `main.js` 是 App 的全部代码：

```js
/// <reference types="@nacrejs/types/android" />

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const screen = new LinearLayout(activity);
  screen.orientation = 'vertical';
  // …
  activity.setContentView(screen);
  // …
  console.log('Hello from Nacre');
});
```

`main.js` 在 App 的进程启动时执行，这时还没有页面。`activitycreate` 在系统建好一个页面（Activity，Android 里一屏界面的单位）时派发，界面在这里建、通过页面的 [`setContentView()`](../api/activity.md) 挂上去。详见 [`application`](../api/application.md) 和[处理页面和它的生命周期](activities.md)。项目里其余的文件见[项目里每样东西是什么](#项目里每样东西是什么)。

## 2. 跑起来

```bash
npm start
```

**效果**：第一次跑时生成 `android/`、编译，要几分钟：Gradle 本身、Android 的编译插件和编译工具从网上下载；运行时和它依赖的库在 `@nacrejs/android` 的包里，不用下载。手机上先是启动屏，然后屏幕正中显示「Hello, Nacre」和一个蓝色的按钮，终端里接着 App 的输出：

```
Running com.example.shop on 19151FDF600DRW (Pixel 6, arm64-v8a, armeabi-v7a, armeabi, API 37) (Ctrl+C to stop)
--------- beginning of main
Hello from Nacre
```

点一下按钮，标题变成「Tapped once」，终端里多一行 `tapped 1`。按 Ctrl+C 结束。

`npm start` 跑的是 [`nacre run`](../api/cli.md#nacre-run)：它选一台设备、生成 `android/`、编译、装上并启动 App。连着手机时用手机；没连任何设备时，它启动一个建好的模拟器。要指定哪一台，见 [CLI 参考的「选哪台设备」](../api/cli.md#选哪台设备)。

终端里显示的是 App 在标签 `Nacre` 下打的日志：`console.log()`、`console.warn()`、`console.error()` 的输出都在这里。

## 3. 改一行再跑

把 `main.js` 里的 `'Hello, Nacre'` 改成别的，按 Ctrl+C 停下，再跑一次：

```bash
npm start
```

**效果**：手机上的标题跟着变。终端里第一行是 `android/ is up to date`：只改了 JS 时不重新生成，只把 JS 拷进去、重新编译、装上、启动。

JS 打在安装包里，**每次改了都要重新编译、重新装**，`npm start` 会做这几步。改了 `nacre.config.json`、换了图标或启动屏的图、改了 `assets/`、装了或者卸了原生模块的包，`npm start` 会发现并重新生成 `android/`。

## 4. 检查类型

```bash
npm run check
```

**效果**：没有输出，就是没问题。把 `'vertical'` 改成 `'verticall'` 再跑，它会告诉你：

```
main.js(17,24): error TS2820: Type '"verticall"' is not assignable to type 'LinearLayoutOrientation'. Did you mean '"vertical"'?
```

类型检查是第一道防线，很多错**只有它查得出来**：属性名拼错了运行时不会报（见[原生类](../api/native-classes.md)），所以别跳过这一步。编辑器里的补全和报错也来自同一份类型，`main.js` 第一行的 `/// <reference types="@nacrejs/types/android" />` 把它引进来。一个项目只用一个平台的类型，`@nacrejs/types` 和 `@nacrejs/types/android` 不能一起引。

## 用 Android Studio

也可以用 Android Studio 打开 `android/` 目录，在顶上选连着的手机，点运行。Android Studio 编的是同一个 Gradle 工程。改了 JS 之后，先跑 `npx nacre generate` 把新的 JS 拷进 `android/`，再在 Android Studio 里运行。

## 项目里每样东西是什么

```
shop/
├─ package.json            依赖和两个脚本：npm start、npm run check
├─ nacre.config.json       平台、App 的名字和包名，以及其他配置
├─ tsconfig.json           类型检查的配置
├─ main.js                 App 的 JS
├─ icon-foreground.png     App 图标的前景
├─ icon-background.png     App 图标的背景（可选）
├─ icon-monochrome.png     主题图标用的单色图（可选）
├─ launch.png              启动屏正中的图（可选）
├─ assets/                 图片、字体、网页这类资源（可选）
└─ android/                ← 生成的，不要手改，也不要提交
```

`nacre.config.json` 里写着平台（`platform`）、App 的名字（`name`）、包名（`applicationId`，Android 用它区分不同的 App）、图标的背景色和启动屏的底色。显示名、语言、权限也写在这里，见[配置 App](project-config.md)。

`package.json` 里 `@nacrejs/cli`、`@nacrejs/android`、`@nacrejs/types` 是同一个版本号，升级时一起把三个 Release `.tgz` 包换成对应版本。

几张图都放在项目的根目录，文件名固定，尺寸有要求，见[配置 App](project-config.md)。`nacre create` 放了一张默认的 `icon-foreground.png`，换成自己的图即可；删掉它 App 照常能跑，桌面上是系统默认的图标。

`assets/` 下的文件在生成时打进安装包。JS 里读它们的写法见[读写文件](files.md#用项目里带的文件)；字体、图片、网页各有读 `assets/` 的 API，见各自的页面。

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

## `android/` 是生成的，随时可以删掉

`android/` 整个目录由 `nacre` 从 `@nacrejs/android` 里的模板生成。**手改它没有意义**，下次生成就被盖掉。

```bash
rm -rf android && npm start
```

**效果**：终端里打出 `Generating android/ (not generated yet)`，`android/` 重新出现，照常能编、能跑。

它不该进版本库。`nacre create` 写的 `.gitignore` 里已经有 `android/` 这一行；`android/` 里还有一个内容是 `*` 的 `.gitignore`，没用 `nacre create` 建的项目里 git 也不管这个目录。

## 编 Release 包

`nacre run` 只编 Debug 版。Release 包在 `android/` 里用 Gradle 编，先生成一次，让 `android/` 里是最新的 JS：

```bash
npx nacre generate && cd android && ./gradlew assembleRelease
```

**效果**：编出 `android/app/build/outputs/apk/release/app-release-unsigned.apk`，一个没签名的包。要装到手机上或者发布出去，先签名。

Release 包会去掉没用到的 Java 代码，但不改类名（不混淆），崩溃时的堆栈直接能读。

要签名，给 Gradle 四个属性：签名证书文件（keystore）的路径、它的密码、密钥的别名、密钥的密码。写在 `~/.gradle/gradle.properties` 里，`android/` 重新生成也不受影响：

```
nacre.signing.storeFile=/Users/me/keys/shop.keystore
nacre.signing.storePassword=证书文件的密码
nacre.signing.keyAlias=shop
nacre.signing.keyPassword=密钥的密码
```

也可以编的时候用 `-P` 传：`./gradlew assembleRelease -Pnacre.signing.storeFile=…`。四个都给了，编出来的是签好名的包，在 `app/build/outputs/apk/release/` 下；只给了一部分时编译停下，报错：

```
nacre: release signing needs all of nacre.signing.storeFile, nacre.signing.storePassword, nacre.signing.keyAlias, nacre.signing.keyPassword; missing nacre.signing.keyPassword
```

**带上第三方声明。** 运行时里编进了第三方的库，它依赖的库也打进你的 App，你的 App 就也在分发这些代码。它们的许可要求分发时附上声明，全文在 `node_modules/@nacrejs/android/THIRD-PARTY-NOTICES.md`。通常的做法是在 App 里放一个「开源许可」页，把它显示出来。

## 用原生模块

App 自己的原生代码和第三方的原生 SDK 通过原生模块交给 JS。装上提供原生模块的包，再跑一次：

```bash
npm install -D <模块的包名> && npm start
```

**效果**：重新生成 `android/`，生成时多一行 `Native modules: <模块的包名>`，模块的库被加进 App 的依赖。JS 里从 [`application.nativeModules`](../api/native-modules.md) 拿到它。

只认你自己写进 `package.json` 的包：某个库依赖了一个模块包，不会让你的 App 悄悄多一个原生库，要用就自己装。怎么写一个模块，见[写自己的原生模块](native-modules.md)。

## 接下来

- [CLI 参考](../api/cli.md)：`nacre` 的每条命令和选项
- [配置 App](project-config.md)：显示名、图标、启动屏、语言、权限
- [写自己的原生模块](native-modules.md)：把你自己的或者第三方的原生 SDK 接进来给 JS 调
- [API 文档](../api/README.md)：运行时提供的全部能力
- [运行时怎么工作](../api/how-it-works.md)：JS 和界面在同一个线程上
- [处理页面和它的生命周期](activities.md)：页面来了、走了、进了后台
