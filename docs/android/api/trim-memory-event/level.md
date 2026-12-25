---
type: reference
native: "android.content.ComponentCallbacks2#onTrimMemory"
---

# `TrimMemoryEvent`：`level` 属性

**`level`** 只读属性说系统的内存有多紧、App 现在处在什么情况。

## 值

字符串，下面七个之一：

| 值 | Java 常量 | 什么时候 |
| --- | --- | --- |
| `'runningModerate'` | `TRIM_MEMORY_RUNNING_MODERATE` | App 在运行，系统的内存开始紧了 |
| `'runningLow'` | `TRIM_MEMORY_RUNNING_LOW` | App 在运行，系统的内存很紧 |
| `'runningCritical'` | `TRIM_MEMORY_RUNNING_CRITICAL` | App 在运行，系统的内存极紧 |
| `'uiHidden'` | `TRIM_MEMORY_UI_HIDDEN` | App 的界面全都看不见了 |
| `'background'` | `TRIM_MEMORY_BACKGROUND` | App 到了后台 |
| `'moderate'` | `TRIM_MEMORY_MODERATE` | App 在后台，系统的内存紧 |
| `'complete'` | `TRIM_MEMORY_COMPLETE` | App 在后台，最先会被系统结束 |

- 只读。给它赋值抛 `TypeError`。
- 名字是 Java 常量去掉 `TRIM_MEMORY_` 前缀、改成小驼峰。
- 系统以后新加的级别，按它落在哪两个常量之间，报成较低的那一个。
- 在 Pixel 6（Android 17）上量到的：App 打开浏览器、自己的界面全看不见时是 `'uiHidden'`；按返回关掉最后一个页面后是 `'background'`。
- 从 Android 14 起，系统一般只发 `'uiHidden'` 和 `'background'`，别的级别要在电脑上用 `adb shell am send-trim-memory` 才发得出来。

## 示例

```js
/** @type {Map<string, ArrayBuffer>} */
const thumbnails = new Map();

application.addEventListener('trimmemory', (e) => {
  if (e.level === 'uiHidden' || e.level === 'background') {
    thumbnails.clear();
  }
});
```

**效果**：用户离开 App、界面全看不见时，缩略图的缓存清空。

## 对应的 Android API

`ComponentCallbacks2.onTrimMemory(int level)` 的参数 `level`。Java 是整数，要和常量比大小；这里是字符串，直接比相等。

## 参见

- [`TrimMemoryEvent`](../trim-memory-event.md)
- [`trimmemory`](../application/trimmemory-event.md)
