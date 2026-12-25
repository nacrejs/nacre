---
type: reference
native: "android.webkit.WebView#clearCache"
---

# `Session`：`clearCache()` 方法

**`clearCache()`** 方法清掉网页的 HTTP 缓存：网页加载过的文件在内存里和手机上存的副本。cookie 和网页存的数据（`localStorage`、IndexedDB 这些）不动。

## 语法

```
clearCache()
```

### 参数

无。

### 返回值

一个 `Promise`，清完时兑现成 `undefined`。

不需要先建 `WebView`：`session.defaultSession.clearCache()` 和 `session.fromPartition()` 拿到的分区上都能直接调。

### 异常

无。

## 说明

> **注意**：清掉的可能不只是这个分区的缓存。Android 的说明里，网页的 HTTP 缓存是整个 App 共用的，所以在一个分区上调 `clearCache()`，别的分区的缓存也可能一起清掉。

要连 cookie 和网页存的数据一起清，用 [`clearStorageData()`](clearstoragedata.md)。

## 示例

```js
await session.defaultSession.clearCache();
console.log('缓存清掉了');
```

**效果**：控制台输出 `缓存清掉了`。之后网页再加载时，之前缓存过的文件重新从服务器取。

## 对应的 Android API

`WebView.clearCache(true)`。Java 只能在一个 `WebView` 上调，参数 `true` 表示连手机上存的文件一起清；这里在分区上调，不需要网页，总是连手机上存的一起清。名字照 Electron 的 `ses.clearCache()`。

## 参见

- [`clearStorageData()`](clearstoragedata.md)：清 cookie、缓存和网页存的数据
- [`Session`](../session.md)
