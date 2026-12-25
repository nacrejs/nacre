---
type: reference
native: uname
---

# `uname()` 全局函数

**`uname()`** 全局函数读出操作系统内核和这台设备硬件的标识。其中的 `machine` 是具体的型号，比如 iPhone 14 上是 `'iPhone14,7'`。

## 语法

```
uname()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个普通对象，有五个字段，都是字符串。字段的顺序就是下表的顺序。

| 字段 | 含义 | iOS 27.2 的 iPhone 14 上读到的 |
| --- | --- | --- |
| `sysname` | 内核的名字。iOS 的内核叫 Darwin，它是 iOS 最底下管进程、内存和硬件的那一层 | `'Darwin'` |
| `nodename` | 主机名 | `'localhost'` |
| `release` | 内核的版本号，用点隔开的数字 | `'27.2.0'` |
| `version` | 内核的完整版本说明，带内核的编译时间和构建号 | `'Darwin Kernel Version 27.2.0: Tue Oct 13 21:26:30 PDT 2026; root:xnu-13432.42.3~28/RELEASE_ARM64_T8110'` |
| `machine` | 硬件的型号标识 | `'iPhone14,7'` |

- `machine` 是 Apple 给每一款硬件定的标识，写法是 `iPhone` 加两个用逗号隔开的数。它不是商品名：`'iPhone14,7'` 是 iPhone 14。
- `nodename` 不是用户给手机起的名字。
- 判断 iOS 的版本读 [`systemVersion`](ui-device/systemversion.md)，不读 `release`：`release` 是内核的版本号。
- 每次调用返回一个新对象。改它不影响下一次调用的结果。
- 这几个值在 App 运行期间不变，所以没有变化通知。
- 在模拟器上，`machine` 是运行模拟器的 Mac 的处理器架构 `'arm64'`，不是模拟的那款 iPhone。

### 异常

**`TypeError`**

用 `new` 调用：`uname is not a constructor`。

## 示例

### 读具体的型号

```js
const { machine } = uname();
console.log(machine);
```

**结果**：在 iPhone 14 上输出 `iPhone14,7`。

### 拼进 User-Agent

```js
const device = UIDevice.currentDevice;
const userAgent = `MyApp/1.0 (${uname().machine}; iOS ${device.systemVersion})`;
console.log(userAgent);
```

**结果**：在 iPhone 14 上输出形如 `MyApp/1.0 (iPhone14,7; iOS 27.2)` 的一行，系统版本是这台设备实际的版本。

## 对应的 iOS API

C 的 `uname()`，声明在 `<sys/utsname.h>`。C 里要先准备一个 `struct utsname`，把它的地址传进去，由函数填好；JS 里直接返回结果。

| C | JS |
| --- | --- |
| `struct utsname info; uname(&info);` | `const info = uname();` |
| `info.machine`（定长的字符数组） | `info.machine`（字符串） |

## 参见

- [`UIDevice`](ui-device.md)：设备的种类、系统的名字和版本
- [读设备和系统的信息](../guides/device-info.md)：比较系统版本、读具体的型号
