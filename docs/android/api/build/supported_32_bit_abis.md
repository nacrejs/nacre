---
type: reference
native: "android.os.Build#SUPPORTED_32_BIT_ABIS"
---

# `Build.SUPPORTED_32_BIT_ABIS` 静态属性

**`Build.SUPPORTED_32_BIT_ABIS`** 静态属性是这台手机支持的 32 位 ABI，最优先的排第一。

## 值

一个冻结的字符串数组。

- 可读：是。每次读到同一个数组。
- 可写：否。给它赋值抛 `TypeError`。数组是冻结的，不能往里加、删、改。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 只支持 64 位的手机上是空数组。

## 示例

```js
console.log(Build.SUPPORTED_32_BIT_ABIS.join(', '));
```

**结果**：控制台输出数组里的 ABI，用逗号隔开。

## 对应的 Android API

`Build.SUPPORTED_32_BIT_ABIS`。Java 得到 `String[]`，这里是冻结的数组。

## 参见

- [`Build.SUPPORTED_ABIS`](supported_abis.md)：全部的
- [`Build`](../build.md)
