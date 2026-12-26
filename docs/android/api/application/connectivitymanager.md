---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`：`connectivityManager` 属性

**`connectivityManager`** 只读属性是 App 的 [`ConnectivityManager`](../connectivity-manager.md)，用来读取当前默认网络的能力，以及订阅网络连接与能力变化事件。

## 值

一个 `ConnectivityManager` 单例。

- 可读：是。每次读到的是同一个对象，`application.connectivityManager === application.connectivityManager` 为 `true`。
- 可写：否。
- 在 `main.js` 最外层就能读，无需等待页面。

## 对应的 Android API

`Context.getSystemService(ConnectivityManager.class)`。

## 参见

- [`ConnectivityManager`](../connectivity-manager.md)
- [`NetworkCapabilities`](../network-capabilities.md)
