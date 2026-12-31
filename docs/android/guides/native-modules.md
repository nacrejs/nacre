# 写自己的原生模块

有些能力只能用原生代码做：公司自己写的 Android 库，或者只提供 Android SDK 的第三方服务（风控、崩溃收集、支付）。把这样的代码包成一个**原生模块**，JS 就能调它。这一页用 Kotlin 写。

一个原生模块是一个名字，下面有三样东西：

| | Kotlin 这边 | JS 那边 |
| --- | --- | --- |
| 同步方法 | `addMethod`：一个处理函数，返回一个值 | `module.call('方法名', ...参数)`，当场拿到返回值 |
| 异步方法 | `addAsyncMethod`：一个处理函数，做完调 `resolve` 或 `reject` | `module.callAsync('方法名', ...参数)`，是一个 Promise |
| 事件 | `addEvent` 声明，`emit` 发出 | `module.addEventListener('事件名', 回调)` |

这一页按步骤做一个模块，名字叫 `risk`，包着一个假想的第三方 SDK（`RiskSdk`）。做完之后它是一个 npm 包，别的 Nacre 项目装上就能用。JS 那一侧的完整说明见 [`application.nativeModules`](../api/native-modules.md) 和[从 JS 调原生模块](call-native-modules.md)。

## 一个模块的包里有什么

```
risk/                              → 一个 npm 包
├─ package.json
├─ nacre-android.json              清单：告诉 Nacre 这个包带着原生代码
├─ index.js                        包自己的 JS：把模块的方法包成函数
├─ index.d.ts                      类型
├─ maven/                          编好的库，是一个本地的 Maven 仓库
└─ library/                        库的源码：一个 Gradle 工程，不随包发
```

Android 的库编出来是一个 `.aar` 文件。**Maven 仓库**是按「坐标」存放库的目录结构，坐标写成 `group:name:version`（比如 `com.example:risk:1.0.0`）；Android 的构建工具 Gradle 按坐标从仓库里取库。

使用这个包的项目执行 `npm install`，再重新生成一次 `android/`，模块的库就被加进 App 的依赖。项目里不需要写任何原生代码，也不需要手改工程。

## 1. 建一个 Android 库工程

在包的目录里建 `library/`，放一个只有一个库的 Gradle 工程。编译时要用到运行时的类，它们在 `@nacrejs/android` 这个包里，先把它装成开发依赖：

```bash
npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-0.2.0.tgz
```

把 `node_modules/@nacrejs/android/template/` 里的 `gradlew`、`gradlew.bat` 和 `gradle/` 目录复制进 `library/`，这样 Gradle 的版本和生成的 App 工程一样。编库要的 JDK 和 Android SDK 和编 App 一样，见[建一个 Android App](your-own-app.md#需要什么)。

再写下面四个文件：

```
library/
├─ settings.gradle.kts
├─ build.gradle.kts
├─ gradle.properties
└─ risk/
   ├─ build.gradle.kts
   └─ src/main/
      ├─ AndroidManifest.xml       第 3 步
      └─ kotlin/com/example/risk/RiskModules.kt   第 2 步
```

`library/settings.gradle.kts`：

```kotlin
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositories {
        // 运行时和它依赖的库：在 @nacrejs/android 的包里
        maven { url = uri("../node_modules/@nacrejs/android/maven") }
        google()
        mavenCentral()
    }
}

rootProject.name = "risk"
include(":risk")
```

`library/build.gradle.kts`：

```kotlin
plugins {
    id("com.android.library") version "9.5.2" apply false
}
```

`library/gradle.properties`：

```
android.useAndroidX=true
```

`library/risk/build.gradle.kts`：

```kotlin
plugins {
    id("com.android.library")
    `maven-publish`
}

android {
    namespace = "com.example.risk"
    compileSdk = 37

    defaultConfig {
        minSdk = 30
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    publishing {
        singleVariant("release")
    }
}

dependencies {
    // 编译时用运行时的类，库里不带运行时：App 自己带着
    compileOnly("nacre:runtime:0.2.0")
    // 第三方的 SDK（假想的）
    implementation("com.example.risksdk:risksdk:2.1.0")
}

// 第 5 步用它把库编进包的 maven/
publishing {
    publications {
        register<MavenPublication>("release") {
            groupId = "com.example"
            artifactId = "risk"
            version = "1.0.0"
            afterEvaluate { from(components["release"]) }
        }
    }
    repositories {
        maven {
            name = "package"
            url = uri("../../maven")
        }
    }
}
```

几处要照着写：

- **`compileOnly` 的版本写装的 `@nacrejs/android` 的版本。** 第 5 步的清单里还要再写一次，两处要一样。
- **`minSdk` 写 30**，和运行时一样。库的 `minSdk` 比 App 的高时，App 编不过。
- **`groupId` 用你自己的域名倒过来写，不要用 `nacre`。** `nacre` 是运行时的 group，生成的 App 工程只从 `@nacrejs/android` 的包里找这个 group 的库。
- Kotlin 由 Android 的编译插件自己编，不用另加 Kotlin 的插件。

仓库里有一个能直接看的例子：`android/example-module/`（Kotlin）和 `packages/example-module/`（包）。

## 2. 写模块

模块的代码只用到运行时的 `nacre.runtime` 这个包里的几个类：

| 类 | 做什么 |
| --- | --- |
| `NativeModuleProvider` | 把模块交给运行时。第 3 步在清单里登记的就是它 |
| `NativeModuleContext` | 模块拿得到的东西：App 本身、现在的页面 |
| `NativeModule` | 一个模块：名字，加上方法和事件 |
| `NativeModulePromise` | 异步方法的一次调用，做完调 `resolve` 或 `reject` |
| `NativeModuleException` | 交给 JS 的错误：名字、说明、错误码 |

```kotlin
// library/risk/src/main/kotlin/com/example/risk/RiskModules.kt
package com.example.risk

import com.example.risksdk.RiskSdk   // 假想的第三方 SDK
import nacre.runtime.NativeModule
import nacre.runtime.NativeModuleContext
import nacre.runtime.NativeModuleException
import nacre.runtime.NativeModuleProvider

// 第 3 步在清单里写的就是这个类的全名：com.example.risk.RiskModules
object RiskModules : NativeModuleProvider {
    override fun nativeModules(context: NativeModuleContext): List<NativeModule> {
        val module = NativeModule("risk")

        // 同步方法：当场返回一个值
        module.addMethod("sdkVersion") { RiskSdk.version }

        // 同步方法：参数不对时抛 NativeModuleException，JS 那边 call() 把它抛出来
        module.addMethod("setUserId") { args ->
            val userId = args.firstOrNull() as? String
                ?: throw NativeModuleException("TypeError", "setUserId needs a string")
            RiskSdk.setUserId(userId)
        }

        // 异步方法：SDK 做完之后调 resolve 或 reject
        module.addAsyncMethod("collect") { args, promise ->
            val scene = args.firstOrNull() as? String
                ?: throw NativeModuleException("TypeError", "collect needs a scene name")
            RiskSdk.collect(context.application, scene) { token, error ->
                if (error != null) {
                    promise.reject(error)                    // SDK 给的异常可以原样交出去
                } else {
                    promise.resolve(mapOf("token" to token))
                }
            }
        }

        // 事件：先声明名字。JS 调了 watch 之后，SDK 每次回调就发一个事件
        module.addEvent("levelchange")
        module.addMethod("watch") {
            RiskSdk.setLevelListener { level ->
                module.emit("levelchange", mapOf("level" to level))
            }
        }

        return listOf(module)
    }
}
```

提供者可以写成 Kotlin 的 `object`（像上面这样），也可以写成一个类，这个类要有一个公开的、不带参数的构造函数。是 `object` 时运行时用它那唯一的实例，是类时运行时建一个。

几条规矩：

- **方法和事件都要在 `nativeModules()` 返回之前加好。** 模块登记之后再调 `addMethod`、`addAsyncMethod`、`addEvent`，抛 `IllegalStateException`。
- **同步方法报错的方式是抛异常。** 返回 `null`，或者什么都不返回（最后一个表达式是 `Unit`），JS 那边得到 `null`。
- **异步方法在处理函数里抛异常，等于 `reject`。** 处理函数返回之后再出错，调 `promise.reject`。
- **异步方法的 `resolve` 和 `reject` 只调其中一个，只调一次。** 之后再调被忽略，日志里有一条警告。两个都没调、`promise` 也没有被留住时，JS 那边的 Promise 在垃圾回收发现它之后被拒绝，什么时候发生不确定。所以每一条路径都要调。
- **事件名要先用 `addEvent` 声明。** 发一个没声明的事件会被丢掉，日志里有一条警告；JS 那边监听没声明的名字不报错，它只是一个自定义事件，原生不会派发。所以名字写错时只有原生这一侧有警告。事件名是空串或者以 `@` 开头时，`addEvent` 抛 `IllegalArgumentException`。
- **方法名在一个模块里唯一**，同步和异步的算在一起。重名、空的名字抛 `IllegalArgumentException`。
- **模块名在整个 App 里要唯一。** 两个模块用同一个名字时，后登记的那个登记失败，日志里有一条警告，先登记的不受影响。所以名字里带上公司或产品的名字。

### 模块拿得到的东西

`nativeModules()` 收到的 `NativeModuleContext` 有下面这些能力：

| 成员 | 是什么 |
| --- | --- |
| `application` | App 本身（`android.app.Application`）。SDK 初始化要的 `Context` 给它 |
| `currentActivity` | 最后到前台、还没有被销毁的页面（Activity，Android 上一屏界面的单位）。还没有页面到过前台时，是正在建的那个，所以在 JS 的 `activitycreate` 里调的模块也拿得到；没有页面时是 `null`。只算运行时交给 JS 的页面，第三方 SDK 自己打开的页面不算。在主线程上读 |
| `addOnRequestPermissionsResultListener` / `removeOnRequestPermissionsResultListener` | 监听并移除运行时权限申请结果回调（由 `NacreActivity.onRequestPermissionsResult` 转发） |

SDK 要从一个页面打开自己的界面时，用 `currentActivity`：

```kotlin
// 写在 nativeModules() 里
module.addAsyncMethod("verify") { _, promise ->
    val activity = context.currentActivity
        ?: throw NativeModuleException("InvalidStateError", "no activity to show the page in")
    RiskSdk.showVerifyPage(activity) { passed -> promise.resolve(passed) }
}
```

## 3. 登记

在库的清单 `library/risk/src/main/AndroidManifest.xml` 里加一条 `<meta-data>`：`android:name` 是提供者的全名，`android:value` 是 `nacre.module.provider`。

```xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application>
        <meta-data
            android:name="com.example.risk.RiskModules"
            android:value="nacre.module.provider" />
    </application>
</manifest>
```

编 App 时，库的清单被合并进 App 的清单，App 不用写任何代码。

**JS 第一次读 `application.nativeModules` 时**，运行时才在 App 的清单里找这些 `<meta-data>`，按提供者全名的字母顺序，每个提供者取一次、调一次 `nativeModules()`，把返回的模块登记上。这些都在主线程上进行。在这之前，提供者不会被建，`nativeModules()` 里的代码不会执行。所以什么时候第一次调用第三方的代码由 JS 定，比如等用户同意隐私协议之后。SDK 在自己的清单里登记了 `ContentProvider` 这类组件时，这些组件在 App 启动时由系统建，不等 JS。

包的 JS 也照这个来：不要在模块的顶层读 `application.nativeModules`，等函数被调用时再读，见[第 5 步](#包自己的-js)。

提供者出了问题时，运行时跳过它，在日志里写一条警告，App 不退出，别的提供者照常登记：

| 情况 | 日志里的警告 |
| --- | --- |
| 找不到这个类，或者类的初始化抛了 | `could not load the native module provider class <类名>; skipped` |
| 这个类没有实现 `NativeModuleProvider` | `<类名> is named as a native module provider but does not implement nacre.runtime.NativeModuleProvider; skipped` |
| 构造函数抛了 | `the constructor of the native module provider <类名> threw; skipped` |
| 建不出来（不是 `object`，也没有公开的不带参数的构造函数） | `could not create the native module provider <类名> (it needs to be a Kotlin object or have a public constructor without arguments); skipped` |
| `nativeModules()` 抛了 | `<类名>.nativeModules threw; its modules were not registered` |

缺类（`NoClassDefFoundError`）、缺 `.so` 库（`UnsatisfiedLinkError`）这类错误也一样被接住。

## 4. 值、报错和线程

### 值怎么对应

参数、返回值、事件的数据只能是下面这几种，可以互相嵌套：

| JS | Kotlin 里拿到的 | Kotlin 交回去的 |
| --- | --- | --- |
| `null`、`undefined` | `null` | `null`，或者 `Unit` |
| `true` / `false` | `Boolean` | `Boolean` |
| 数 | `Double` | `Double`、`Int`、`Long`、`Float` |
| 字符串 | `String` | `String` |
| 数组 | `List<Any?>` | `List` |
| 对象 | `Map<String, Any?>` | `Map`，键是 `String` |
| `ArrayBuffer`、`Uint8Array` 等 | `ByteArray` | `ByteArray` |

要注意的几处：

- **参数个数不固定。** JS 传几个，`args` 里就有几个。用 `args.firstOrNull()`、`args.getOrNull(1)` 取，不要直接 `args[1]`。
- **JS 传过来的数一律是 `Double`。** `args[0] as? Int` 永远是 `null`；先 `as? Double`，要整数再 `toInt()`。
- **`undefined` 也到不了 Kotlin。** 作为参数或数组的元素，它变成 `null`；作为对象的成员，等于没写这个成员。
- **传 `Uint8Array` 这类视图时，只传它看得到的那一段字节。**
- **不要相信参数的类型。** JS 那边可能传任何能传的值。先判断类型，不对就抛 `NativeModuleException("TypeError", …)`。
- **别的类型交不过去。** 返回 `Date`、`Uri`、自己的类的对象，JS 那边得到一个 `TypeError`，不会被悄悄换成别的值。先转成表里的类型（日期转成毫秒时间戳，`Uri` 转成字符串）。`NaN` 和无穷大也交不过去。`Long` 交过去变成 JS 的数，超过 2<sup>53</sup> 的整数会丢精度，要原样保留时转成字符串。
- **大块的二进制作为异步方法的结果直接交。** `promise.resolve(bytes)` 这种写法不经过编码，运行时只把字节复制一次。JS 拿到的 `ArrayBuffer` 是独立的一份：JS 改它不会改到你手里的 `ByteArray`，同一个 `ByteArray` 可以反复交出去。二进制放在 `Map` 或 `List` 里、作为同步方法的返回值、放在事件的数据里时，每一块都要编码再解码一次。

### 报错

用 `NativeModuleException` 造交给 JS 的错误：

```kotlin
throw NativeModuleException("NotLoggedIn", "log in first")
throw NativeModuleException("Rejected", "too many requests", 429)
```

JS 那边得到一个 `Error`，`name`、`message`、`code` 就是这里给的。没给错误码时错误对象上没有 `code` 这个属性。`name` 写成 `TypeError` 或 `RangeError` 时，JS 那边得到的是对应的那个类的错误。

异步方法也可以直接给名字和说明：`promise.reject("NotLoggedIn", "log in first")`，第三个参数是错误码。

别的异常（系统的、SDK 的）可以原样抛出或者交给 `promise.reject(error)`。JS 那边得到的 `Error`：`name` 是异常的类名，不带包名（比如 `FileNotFoundException`），`message` 是异常的说明，没有说明时是空串。处理函数直接抛出这类异常时，运行时还在日志里写一条警告，带着异常的调用栈。内存不够（`OutOfMemoryError`）时，JS 那边得到的是 `RangeError`。

处理函数里抛出的任何东西都会被运行时接住，App 不退出。你自己开的后台线程里抛出、没有被接住的异常，运行时接不到，App 会退出。

### 线程

- **处理函数一律在主线程上被调用。** 同步方法和异步方法都是。
- **同步方法要快。** 它执行期间 JS 和界面都停着等它。只把马上能答的事做成同步方法。
- **耗时的事做成异步方法，在处理函数里自己切到后台。** 运行时不会替你切线程。

  ```kotlin
  // 文件的顶层（要 import java.io.File 和 java.util.concurrent.Executors）
  private val worker = Executors.newSingleThreadExecutor()

  // 写在 nativeModules() 里
  module.addAsyncMethod("fileSize") { args, promise ->
      val path = args.firstOrNull() as? String
          ?: throw NativeModuleException("TypeError", "fileSize needs a path")
      worker.execute {
          // 这里是后台线程
          val file = File(path)
          if (file.exists()) {
              promise.resolve(file.length())
          } else {
              promise.reject("NotFound", "no such file")
          }
      }
  }
  ```

- **`resolve`、`reject`、`emit` 可以在任何线程调。** 运行时负责把结果送回 JS 所在的主线程。
- **事件在 JS 那边晚一轮收到**，是一个 `CustomEvent`，`detail` 是 `emit` 的第二个参数，没给时是 `null`。
- **在同一个线程上先后发的事件，JS 按同样的先后收到。** 从不同的线程发的事件，先后不保证。
- **JS 那边没有人监听的事件不会被送过去，也不保留。**
- **事件的数据交不过去时，这个事件被丢掉**，日志里有一条警告。

## 5. 做成包

### 编出库

在 `library/` 里执行：

```bash
./gradlew :risk:publishReleasePublicationToPackageRepository
```

**效果**：包的 `maven/` 里多出 `com/example/risk/1.0.0/`，里面是 `risk-1.0.0.aar` 和描述它的 `.pom`、`.module` 文件。第三方 SDK 不在这里面，`.pom` 里记着它的坐标，生成的 App 工程照这个坐标去取，见[第 6 步](#6-带上第三方的-sdk)。

改了 Kotlin 代码，要重新执行一次。

### 清单 `nacre-android.json`

```json
{
  "capability": "risk",
  "requires": { "runtimeVersion": "0.2.0" },
  "dependency": "com.example:risk:1.0.0",
  "maven": "maven"
}
```

| 项 | 必填 | 含义 |
| --- | --- | --- |
| `capability` | 是 | 这个包的名字。有这一项，生成工程时才会把这个包当成带原生代码的包 |
| `requires.runtimeVersion` | 是 | 这个库是照哪个版本的运行时编的，就是第 1 步 `compileOnly` 里写的版本。和项目装的 `@nacrejs/android` 的版本不一样时，生成工程报错 |
| `dependency` | 是 | 库的坐标 `group:name:version`，和第 1 步 `publishing` 里写的一样。生成的工程把它加进 App 的依赖 |
| `maven` | 否 | 包里的本地 Maven 仓库，写包目录里的相对路径。生成的工程从这里取库 |
| `repositories` | 否 | 另外要用的 Maven 仓库，一组 `https://` 开头的网址，见[第 6 步](#6-带上第三方的-sdk) |

`maven` 和 `repositories` 都不写时，库从 Google 的仓库和 Maven Central 取。

一个包可以同时带 iOS 的清单 `nacre-ios.json`，两个平台各认各的。iOS 的模块怎么写见 iOS 文档里的[写自己的原生模块](https://nacrejs.github.io/nacre/ios/zh/guides/native-modules)。

### 包自己的 JS

推荐把模块的方法包成函数再导出。这样用包的人不需要知道模块名和方法名，参数和返回值也有类型。

```js
// index.js
const native = () => application.nativeModules.get('risk');

/** @returns {string} */
export function sdkVersion() {
  return /** @type {string} */ (native().call('sdkVersion'));
}

/** @param {string} userId */
export function setUserId(userId) {
  native().call('setUserId', userId);
}

/**
 * @param {string} scene
 * @returns {Promise<{ token: string }>}
 */
export function collect(scene) {
  return /** @type {Promise<{ token: string }>} */ (native().callAsync('collect', scene));
}

/**
 * 开始监听风险等级的变化。返回一个函数，调用它就停止监听。
 * @param {(level: number) => void} listener
 */
export function onLevelChange(listener) {
  const module = native();
  /** @param {CustomEvent} event */
  const handler = (event) => {
    const detail = /** @type {{ level: number }} */ (event.detail);
    listener(detail.level);
  };
  module.addEventListener('levelchange', handler);
  module.call('watch');
  return () => module.removeEventListener('levelchange', handler);
}
```

这是普通的 npm 包代码，由使用它的项目的打包器打进 App。它能用的只有 `application.nativeModules` 这样公开的 API。`application.nativeModules` 在函数里才读，所以只 `import` 这个包不会让提供者被建。

`package.json` 里用 `exports` 指明入口，用 `files` 列出随包发的文件：

```json
{
  "name": "@example/risk",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    ".": { "types": "./index.d.ts", "default": "./index.js" }
  },
  "files": ["index.js", "index.d.ts", "nacre-android.json", "maven"],
  "peerDependencies": { "@nacrejs/types": "*" },
  "devDependencies": { "@nacrejs/android": "0.2.0" }
}
```

- 要写 `exports`，不能只写 `main`：Nacre 项目的打包配置是 `--platform=neutral`，这种配置下打包器不读 `main`。
- `files` 里要有 `maven`。`library/` 和 `node_modules/` 不用发。

### 在项目里用

```bash
npm install @example/risk
```

装好之后重新生成 `android/` 并重新编译（照[建一个 Android App](your-own-app.md) 的写法跑 `npm start`，它发现装了新的包，会自己重新生成）。生成时多打一行：

```
Native modules: @example/risk
```

然后在 JS 里：

```js
import { collect, onLevelChange, sdkVersion } from '@example/risk';

console.log('SDK 版本', sdkVersion());

const stop = onLevelChange((level) => {
  console.log('风险等级变成', level);
});

collect('login').then(
  (result) => { console.log('拿到令牌', result.token); },
  (/** @type {NativeModuleError} */ err) => { console.log('采集失败', err.name, err.message); },
);
```

**效果**：控制台输出 SDK 的版本号；采集完成后输出令牌，失败时输出错误的名字和说明；风险等级每变一次输出一行。调用 `stop()` 之后不再输出等级（`RiskSdk` 是假想的）。

只有项目**直接依赖**的包才会被接进工程：写在项目 `package.json` 的 `dependencies` 或 `devDependencies` 里。一个包如果是被别的包带进来的，它的库不会被加进 App。

## 6. 带上第三方的 SDK

### SDK 在 Google 的仓库或 Maven Central 上

在第 1 步的 `dependencies` 里写 `implementation("SDK 的坐标")` 就够了。编出来的 `.pom` 记着这个依赖，生成的 App 工程从 Google 的仓库和 Maven Central 取它，清单里不用多写。

### SDK 在它自己的 Maven 仓库里

SDK 的接入文档要求「在工程里添加以下仓库」时，这个仓库要写两处：

- 第 1 步 `library/settings.gradle.kts` 的 `dependencyResolutionManagement` 里加一个 `maven { url = uri("仓库的网址") }`，编库时用。
- 清单的 `repositories` 里写同一个网址，生成的 App 工程取库时用：

  ```json
  {
    "capability": "risk",
    "requires": { "runtimeVersion": "0.2.0" },
    "dependency": "com.example:risk:1.0.0",
    "maven": "maven",
    "repositories": ["https://maven.example.com/releases"]
  }
  ```

生成的 App 工程按这个顺序找库：`@nacrejs/android` 的包；每个模块包的 `maven` 和 `repositories`，按包名排序；Google 的仓库；Maven Central。

### SDK 只给了一个 `.aar` 文件

给它定一个坐标，连同描述它的 `.pom` 文件一起放进包的 `maven/`，第 1 步的 `dependencies` 里照这个坐标写。生成的 App 工程从包的 `maven/` 里取到它。

### 编 Release 包时

生成的 App 工程编 Release 包时，用 R8（Android 的代码压缩工具）去掉没用到的代码，不改类名和方法名。提供者类运行时已经留住了，不用另写规则。SDK 要按名字反射查找的类，SDK 的库没有带保留规则时，写在库的 `consumer-rules.pro` 里，在 `library/risk/build.gradle.kts` 的 `defaultConfig` 里加一行 `consumerProguardFiles("consumer-rules.pro")`，规则随库进 App。

### SDK 要的权限

SDK 在它自己的清单里声明的权限，随清单合并进 App。App 自己要声明的权限写在 `nacre.config.json` 的 `permissions` 里，见[配置 App](project-config.md#声明权限)。

## 生成时的报错

生成 `android/` 时，`nacre generate` 逐个查看项目直接依赖的包。根目录有 `nacre-android.json`、里面有 `capability` 的，才当成模块包；没有的跳过。出错时停下、什么文件都不动，报错以 `nacre:` 开头：

| 情况 | 报错 |
| --- | --- |
| `package.json` 里写了、但没装的包 | `dependency <包名> is not installed. Run npm install in the project first` |
| `capability` 不是非空的字符串 | `<包名>: "capability" in nacre-android.json must be a non-empty string` |
| 没写 `requires.runtimeVersion` | `<包名>: nacre-android.json must have requires.runtimeVersion, the version of the runtime its library is compiled against` |
| 版本和装的运行时不一样 | `<包名> needs runtime <它写的版本>, but the installed @nacrejs/android is <装的版本>` |
| `dependency` 不是坐标 | `<包名>: "dependency" in nacre-android.json must be Maven coordinates group:name:version, such as "com.example:risk:1.0.0"` |
| `maven` 是绝对路径，或者指到了包的外面 | `<包名>: "maven" in nacre-android.json must be a directory inside the package` |
| `maven` 指的目录不存在 | `<包名>: the Maven repository <目录>/ named in nacre-android.json is missing from <包的目录>. The package is incomplete; reinstall it` |
| `repositories` 不是一组 `https://` 网址 | `<包名>: "repositories" in nacre-android.json must be a list of https:// URLs` |
| 两个包带了同一个库（`group:name` 一样） | `<包名> and <包名> both bring <group:name>` |

版本不一样时，升级模块包或者 `@nacrejs/android`，让两边一样。

## 模块没有出现时怎么查

JS 里 `application.nativeModules.get('risk')` 抛 `nativeModules.get: no native module named "risk"; registered modules: …` 时，报错的最后列出了已经登记的模块，一个都没有时是 `none`。按下面的顺序查：

1. **包装了没有。** 包要在项目 `package.json` 的 `dependencies` 或 `devDependencies` 里，根目录有 `nacre-android.json`，里面有 `capability`。生成 `android/` 时输出的 `Native modules:` 那一行里应该有这个包的名字。
2. **重新生成、重新编译了没有。** 装包之后要重新生成 `android/`，再重新编译、安装 App。
3. **清单里的名字对不对。** `<meta-data>` 的 `android:name` 是提供者的全名（带包名），`android:value` 是 `nacre.module.provider`。
4. **看日志里的警告。** 模块相关的警告都以 `native module warning:` 开头，在标签 `Nacre` 下：

   ```bash
   adb logcat -v raw -s Nacre
   ```

   提供者没被建出来时，警告说了原因，见[第 3 步](#3-登记)的表。名字被占时有一条 `a module named "risk" is already registered; the second one was not registered`。

## 参见

- [`application.nativeModules`](../api/native-modules.md)：JS 那一侧的完整说明
- [`NativeModule`](../api/native-module.md)：一个模块的方法和事件
- [从 JS 调原生模块](call-native-modules.md)：在 App 里调已经装好的模块
- [建一个 Android App](your-own-app.md)：生成工程、编译、看日志
