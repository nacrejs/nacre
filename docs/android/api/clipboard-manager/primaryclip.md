---
type: reference
native: "android.content.ClipboardManager#getPrimaryClip"
---

# `ClipboardManager`：`primaryClip` 属性

**`primaryClip`** 属性是系统剪贴板上现在的内容。写一个 [`ClipData`](../clip-data.md) 把它放上剪贴板，写 `null` 清空剪贴板。

## 值

一个 [`ClipData`](../clip-data.md)，或者 `null`。

- 可读：是。剪贴板是空的时读到 `null`。每次读都向系统取一次，得到一个新的 `ClipData`：`cm.primaryClip !== cm.primaryClip`。
- 可写：是。写一个 `ClipData`，它就成了剪贴板上的内容，原来的内容被换掉；写 `null` 或 `undefined` 清空剪贴板。
- 读到的 `ClipData` 的 [`description.timestamp`](../clip-description/timestamp.md) 是它被放上剪贴板的时刻。
- 剪贴板上的内容可能是别的 App 放的，也可能被别的 App 换掉；变了时派发 [`primaryclipchange`](primaryclipchange-event.md)。
- 从 Android 12 起，读到的内容是别的 App 放上去的时，系统在屏幕底部提示用户这个 App 读了剪贴板。
- App 不在前台、没有焦点时读到 `null`。
- 不是视图的属性，任何时候都能读写，不用等页面。

只想知道剪贴板上有没有内容、是什么类型的时，读 [`primaryClipDescription`](primaryclipdescription.md)：它不取内容，用户看不到提示。

### 写错时

写的不是 `ClipData`、也不是 `null` 或 `undefined` 时抛 `TypeError`，剪贴板不变：

```
TypeError: Failed to set the 'primaryClip' property on 'ClipboardManager': the value is not of type 'ClipData'.
```

长得像 `ClipData` 的普通对象（`{ items: [{ text: 'x' }] }`）也算写错。先用 [`new ClipData()`](../clip-data/constructor.md) 建一个。

## 示例

### 复制一段文字

```js
const cm = application.clipboardManager;
cm.primaryClip = new ClipData({ label: '邀请码', items: [{ text: 'NACRE-2026' }] });
console.log(cm.primaryClip?.items[0].text);
```

**结果**：控制台输出 `NACRE-2026`。在别的 App 里粘贴，得到 `NACRE-2026`。

### 清空剪贴板

```js
const cm = application.clipboardManager;
cm.primaryClip = null;
console.log(cm.primaryClip);
```

**结果**：控制台输出 `null`。

## 对应的 Android API

读是 `ClipboardManager.getPrimaryClip()`，写是 `setPrimaryClip(ClipData)`，写 `null` 是 `clearPrimaryClip()`。

## 参见

- [`ClipData`](../clip-data.md)：放上剪贴板的内容
- [`primaryClipDescription`](primaryclipdescription.md)：不取内容，只看是什么
- [`primaryclipchange`](primaryclipchange-event.md)：内容变了
