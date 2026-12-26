---
type: reference
native: "android.content.ComponentCallbacks2#onTrimMemory"
---

# `Application`：`trimmemory` 事件

**`trimmemory`** 事件在系统要 App 释放内存时派发。

## 语法

```
application.addEventListener('trimmemory', (event) => { })
```

## 事件对象

[`TrimMemoryEvent`](../trim-memory-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`level`](../trim-memory-event/level.md) | 字符串 | 内存有多紧，取值见 [`TrimMemoryEvent`](../trim-memory-event.md) |

`target` 是 `application`。`cancelable` 是 `false`。

## 什么时候派发

系统觉得该让 App 释放内存时派发，回调在事情发生之后稍晚一点执行。

- 它是整个 App 的事：一个页面都没有时也会来。
- 在 Pixel 6（Android 17）上量到的：App 打开浏览器、自己的界面全看不见时，来一次 `'uiHidden'`；按返回关掉最后一个页面后，来一次 `'background'`。
- 从 Android 14 起，系统一般只发 `'uiHidden'` 和 `'background'` 两种。

回调里适合释放能重新取回来的东西：解码好的图片、列表的数据、网络请求的缓存。收到 `'uiHidden'` 以外的内存告警时，等监听器都执行完（未添加监听器时也会），运行时会让 JS 引擎主动回收一次内存：监听器里放掉、不再有人引用的对象和脱离界面的原生视图，这时就会被回收。

在电脑上可以用 adb 给 App 发一次，试监听器有没有生效：

```bash
adb shell am send-trim-memory com.example.shop RUNNING_LOW
```

同一个进程收过某一级之后，再发同一级或者更低的，系统会拒绝。

## 示例

```js
/** @type {Map<string, ArrayBuffer>} */
const imageCache = new Map();

application.addEventListener('trimmemory', (e) => {
  console.log('内存告警', e.level);
  imageCache.clear();
});
```

**效果**：执行上面那条 adb 命令后，控制台输出 `内存告警 runningLow`，缓存清空。

## 对应的 Android API

`ComponentCallbacks2`（`onTrimMemory(int level)` 与 `onLowMemory()`）注册在 `Application` 上（`registerComponentCallbacks`），所以没有页面时也收得到。`level` 的整数常量 `TRIM_MEMORY_RUNNING_LOW` 写成 `'runningLow'`，其余同理。

## 参见

- [`TrimMemoryEvent`](../trim-memory-event.md)
- [处理页面和它的生命周期](../../guides/activities.md)：收到内存告警时释放缓存
