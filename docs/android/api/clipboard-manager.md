---
type: reference
native: android.content.ClipboardManager
status: partial
---

# `ClipboardManager`

**`ClipboardManager`** 表示手机的系统剪贴板：用户复制、粘贴时用的那一块地方。手机上所有 App 共用一个剪贴板，App 放上去的内容别的 App 也能粘贴，别的 App 复制的内容这个 App 也能读到。整个 App 只有一个 `ClipboardManager`，从 [`application.clipboardManager`](application/clipboardmanager.md) 拿到。

剪贴板上的内容是一个 [`ClipData`](clip-data.md)：一段说明（[`ClipDescription`](clip-description.md)）加上一项或几项内容，每项是文字、HTML 或者网址。

**继承关系**：`EventTarget` → `ClipboardManager`

## 构造函数

不能用 `new` 创建。`new ClipboardManager()` 抛 `TypeError`。用 [`application.clipboardManager`](application/clipboardmanager.md)，每次读到的是同一个对象。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`primaryClip`](clipboard-manager/primaryclip.md) | 剪贴板上的内容；写一个 `ClipData` 放上去，写 `null` 清空 |
| [`primaryClipDescription`](clipboard-manager/primaryclipdescription.md) <small>只读</small> | 剪贴板上的内容是什么，不取内容本身 |

## 事件

| 事件 | 什么时候派发 |
| --- | --- |
| [`primaryclipchange`](clipboard-manager/primaryclipchange-event.md) | 剪贴板上的内容变了，不管是这个 App 还是别的 App 改的 |

## 读剪贴板时用户会看到提示

从 Android 12 起，读 [`primaryClip`](clipboard-manager/primaryclip.md) 取到的内容是别的 App 放上去的时，系统在屏幕底部提示用户「这个 App 读了剪贴板」。只想知道剪贴板上有没有文字（比如决定显不显示「粘贴」按钮）时，读 [`primaryClipDescription`](clipboard-manager/primaryclipdescription.md)，它不取内容，不会有提示。

App 不在前台、没有焦点时，读 `primaryClip` 得到 `null`。

## 示例

### 复制订单号，再读回来

从空白 App 开始，把一段文字放上剪贴板，再读出来。

```js
const cm = application.clipboardManager;
cm.addEventListener('primaryclipchange', () => {
  console.log('剪贴板变了');
});

cm.primaryClip = new ClipData({ label: '订单号', items: [{ text: 'A-1024' }] });

const clip = cm.primaryClip;
if (clip !== null) {
  console.log(clip.description.label, clip.items[0].text);
}
```

**效果**

- 控制台输出 `订单号 A-1024`。
- 接着输出 `剪贴板变了`。
- 在别的 App 里长按输入框选「粘贴」，粘贴出来的是 `A-1024`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(ClipboardManager.class)` | `application.clipboardManager` |
| `cm.getPrimaryClip()` | `cm.primaryClip` |
| `cm.setPrimaryClip(clip)` | `cm.primaryClip = clip` |
| `cm.clearPrimaryClip()` | `cm.primaryClip = null` |
| `cm.getPrimaryClipDescription()` | `cm.primaryClipDescription` |
| `cm.hasPrimaryClip()` | `cm.primaryClipDescription !== null` |
| `cm.addPrimaryClipChangedListener(l)` | `cm.addEventListener('primaryclipchange', …)` |

## 参见

- [`ClipData`](clip-data.md)：剪贴板上的内容
- [`ClipDescription`](clip-description.md)：内容的说明
- [`Application`](application.md)：`clipboardManager` 挂在它上面
