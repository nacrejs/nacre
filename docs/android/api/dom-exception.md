---
type: reference
web: DOMException
---

# `DOMException`

**`DOMException`** 表示一个按名字分类的错误。[`name`](dom-exception/name.md) 说是哪一种错误，名字取自 Web 标准，比如 `'AbortError'`（被取消了）、`'NotFoundError'`（找不到）、`'NotAllowedError'`（没有权限）；[`message`](dom-exception/message.md) 是一句说明；[`code`](dom-exception/code.md) 是这个名字在 Web 标准里的老数字码。

运行时的 API 出错时，只要出错的含义在 Web 标准里有名字，抛出的或者 Promise 拒绝的就是 `DOMException`。错误来自系统时，系统给的原值挂在 `cause` 上，是一个 `Error`，`name` 是系统给的异常名，见[系统给的原值](#系统给的原值)。

它是运行时提供的全局类。App 的代码也可以自己创建 `DOMException`，或者写它的子类。

**继承关系**：`Error` → `DOMException`

## 构造函数

[`DOMException()`](dom-exception/constructor.md)

创建一个错误，给出说明和名字。

## 静态属性

[错误码常量](dom-exception/constants.md)

`DOMException.ABORT_ERR` 等 25 个常量，每个是一个老数字码。实例上也有同样的 25 个。

## 实例属性

还继承 `Error` 的 `stack`（调用栈）和 `cause`（原因）。运行时给出的错误来自系统时，`cause` 是一个 `Error`，`name` 是系统给的异常名。

| 属性 | 说明 |
| --- | --- |
| [`name`](dom-exception/name.md) <small>只读</small> | 错误的分类，比如 `'AbortError'` |
| [`message`](dom-exception/message.md) <small>只读</small> | 一句说明 |
| [`code`](dom-exception/code.md) <small>只读</small> | 这个名字的老数字码，没有老数字码的名字是 0 |

## 概念

### 运行时抛哪种错误

运行时的 API 出错时，抛出的或者 Promise 拒绝的是下面四种之一：

| 情况 | 抛出的 | 例子 |
| --- | --- | --- |
| 参数的类型不对 | `TypeError` | 该传视图的地方传了别的值；网络请求没能完成（`fetch()` 照 Web 标准拒绝成 `TypeError`） |
| 参数的类型对，但超出了允许的范围 | `RangeError` | [`addView()`](view-group.md) 的 `index` 超出了子视图的个数 |
| 出错的含义在 Web 标准里有名字 | `DOMException` | 请求被取消、文件不存在、没有权限 |
| 参数通过了检查，系统还是不接受 | `Error`，`name` 是系统给的异常名 | [`AImageDecoder.decodeBitmap()`](a-image-decoder.md) 读一个不存在的文件，错误的 `name` 是 `'FileNotFoundException'` |

判断出了什么错，看 `name`。四种都是 `Error` 的实例，`name` 都是字符串：`TypeError` 和 `RangeError` 的 `name` 是它们自己的类名，`DOMException` 的 `name` 是分类的名字，第四种的 `name` 是系统给的异常名，`message` 是系统给的原因。要分清是不是 `DOMException`，用 `instanceof DOMException`。

### 运行时给出的名字

运行时给出的 `DOMException` 只有下面这些名字：

| `name` | `code` | 什么时候出现 |
| --- | --- | --- |
| `'AbortError'` | 20 | 请求被 [`AbortController`](abort-controller.md) 取消；[`AbortSignal`](abort-signal.md) 默认的取消原因，比如 [`getCurrentLocation()`](location-manager/getcurrentlocation.md) 的 `signal` 被中止；用户还没选完，打开照片选择器的页面就销毁了（[`pickVisualMedia()`](activity.md)）；系统取消了[生物识别验证](biometric-manager.md)：App 离开前台，或者页面销毁了 |
| `'TimeoutError'` | 23 | [`AbortSignal.timeout()`](abort-signal/timeout.md) 到时间时的取消原因；[生物识别验证](biometric-manager.md)等了太久没有结果 |
| `'HierarchyRequestError'` | 3 | 视图的树会成环：加进来的子视图是这个视图自己或它的祖先 |
| `'NotFoundError'` | 8 | [`application.fileSystem`](file-system.md) 找不到文件或目录；[`removeView()`](view-group.md) 移除的不是子视图；[`ContentResolver`](content-resolver.md) 的地址上什么都没有；[`notify()`](notification-manager/notify.md) 的通知指的渠道还没建 |
| `'NotAllowedError'` | 0 | 文件读写没有权限；[`ContentResolver`](content-resolver.md) 不让这个 App 做，比如改一条已经删了的记录；用户取消了[生物识别验证](biometric-manager.md)、点了关掉按钮，或者失败的次数太多被锁住了；没有定位权限时用 [`LocationManager`](location-manager.md) 取位置 |
| `'NotSupportedError'` | 9 | [`WebSocket`](websocket.md) 的 [`ping()`](websocket/ping.md)；手机上没有能选照片的 App（[`pickVisualMedia()`](activity.md)）；[生物识别验证](biometric-manager.md)在这台手机上做不了，比如没有录入指纹、没有要的传感器；Android 11 上给 [`LocationManager`](location-manager.md) 传 Android 12 起才有的选项；[`crypto.subtle`](subtle-crypto.md) 不支持的算法、密钥格式或参数组合，比如 RSA、`'spki'` 格式、少于 12 字节的 AES-GCM 初始向量 |
| `'InvalidStateError'` | 11 | 现在这个状态做不了：视图或页状态不合法时调用相应方法；`WebSocket` 没连上就发消息；用一个已经回收的 [`Bitmap`](bitmap.md)；在已经销毁的页面上打开照片选择器或者生物识别的对话框；同一个页面上的照片选择器或 [`BiometricManager`](biometric-manager.md) 的验证对话框还开着又打开一次 |
| `'NetworkError'` | 19 | 网页加载失败；`WebSocket` 的消息放不进发送队列（连接正在关闭，或者队列已满） |
| `'InvalidModificationError'` | 13 | 文件读写：目标位置已经有东西 |
| `'QuotaExceededError'` | 22 | 设备存储空间已满，比如文件读写、[`ContentResolver`](content-resolver.md) 写内容的时候；[`crypto.getRandomValues()`](crypto/getrandomvalues.md) 一次要的超过 65536 字节 |
| `'NoModificationAllowedError'` | 7 | 文件读写：所在的存储只读，比如 `assets` |
| `'TypeMismatchError'` | 17 | 文件读写：路径的种类不对，比如把文件当目录列，或者文件名不合法；`crypto.getRandomValues()` 传了浮点数组或 `DataView` |
| `'OperationError'` | 0 | 文件读写里没有更具体的名字可给的失败；[`ContentResolver`](content-resolver.md) 的增、改、删、写里没有更具体的名字可给的失败；系统的随机数来源失败；[`crypto.subtle`](subtle-crypto.md) 的运算失败，比如解密时密文被改过、密钥不对 |
| `'SyntaxError'` | 12 | [`crypto.subtle`](subtle-crypto.md)：密钥的用途不是这种密钥能有的，或者用途是空的 |
| `'InvalidAccessError'` | 15 | [`crypto.subtle`](subtle-crypto.md)：密钥的算法和要做的运算对不上、用途里没有这个运算，或者导出不可导出的密钥 |
| `'DataError'` | 0 | [`crypto.subtle`](subtle-crypto.md)：导入的密钥字节或 JWK 不对，比如 AES 密钥长度不是 16、24、32 字节 |
| `'UnknownError'` | 0 | [生物识别验证](biometric-manager.md)因为别的原因失败：传感器处理不了读到的东西、系统没有空间、手机厂商自己定义的错误，或者运行时不认识的错误 |
| `'InvalidCharacterError'` | 5 | [`atob()`、`btoa()`](web-globals.md) 遇到不能处理的字符 |
| `'DataCloneError'` | 25 | [`structuredClone()`](web-globals/structuredclone.md) 遇到不能复制的值；把数据交给系统的几处遇到交不过去的值：[`application.storage`](shared-preferences.md) 的 `set()`、[原生模块](native-module.md)的 `call()` 和 `callAsync()`、[`ANotification`](a-notification.md) 的 [`data`](a-notification/data.md) |

每个名字具体在哪种情况下出现，以及 `message` 的原文，写在各个 API 的页面上。

### 系统给的原值

错误来自系统时，`DOMException` 的 `cause` 是一个 `Error`，代表系统给的那个错误：`name` 是系统给的异常名，`message` 是系统给的说明文字。

- [`application.fileSystem`](file-system.md) 的错误：`cause` 的 `name` 是文件操作的异常名，比如找不到文件是 `'NoSuchFileException'`，目标已经存在是 `'FileAlreadyExistsException'`。
- [`ContentResolver`](content-resolver.md) 的错误：`cause` 的 `name` 是系统给的异常名，比如不让这个 App 做是 `'SecurityException'`，地址上什么都没有是 `'FileNotFoundException'`。
- [生物识别验证](biometric-manager.md)被拒绝：`cause` 的 `name` 是 `'BiometricPromptError'`，它还多一个 `code`，是失败的原因，比如 `'userCanceled'`。

`name` 管的是「出了哪一类错」，大多数情况看它就够了。要分清同一个名字下面的不同原因，或者要把系统的错误码记进日志，读 `cause`。

运行时自己判断出来的错误没有 `cause`，比如请求被 `AbortController` 取消、`WebSocket` 没连上就发消息。读 `cause` 之前先判断它是不是 `Error`。

## 示例

### 分辨读文件时出的错

```js
async function main() {
  const fs = application.fileSystem;
  try {
    await fs.readText(fs.files + '/missing.txt');
  } catch (err) {
    if (err instanceof DOMException && err.name === 'NotFoundError') {
      console.log('文件不存在', err.code);
      if (err.cause instanceof Error) {
        console.log(err.cause.name);
      }
    } else {
      throw err;
    }
  }
}
main();
```

**结果**（真机实测）：

- 第一行输出 `文件不存在 8`。
- 第二行输出 `NoSuchFileException`：系统给的异常名。

### 自己给一个取消的原因

```js
const controller = new AbortController();
controller.abort(new DOMException('用户离开了页面', 'AbortError'));
const reason = controller.signal.reason;
console.log(String(reason), reason instanceof DOMException);
```

**结果**：输出 `AbortError: 用户离开了页面 true`。

## 和 Web 的差别

- 构造函数的 `message` 或 `name` 传 `null` 时得到空串。Web 上得到字符串 `'null'`。
- 运行时给出的错误来自系统时带 `cause`。

## 参见

- [`AbortSignal`](abort-signal.md)：取消的原因默认是 `'AbortError'`，超时是 `'TimeoutError'`
- [`application.fileSystem`](file-system.md)：文件读写的每种错误
- [运行时怎么工作](how-it-works.md#写错了会怎样)：写错了会得到哪种错误
