---
type: reference
native: android.view.WindowInsetsAnimation.Callback
status: partial
---

# `WindowInsetsAnimationProgressEvent`

**`WindowInsetsAnimationProgressEvent`** 是 [`Activity`](activity.md) 上 `windowinsetsanimationprogress` 事件的事件对象，携带当前帧的边衬快照 [`windowInsets`](#实例属性) 与正在进行的动画列表 [`animations`](#实例属性)。

**继承关系**：[`Event`](event.md) → `WindowInsetsAnimationProgressEvent`

## 构造函数

```js
new WindowInsetsAnimationProgressEvent(type, init?)
```

- `type`：`string`。
- `init`：可选 `{ windowInsets?: WindowInsets | null, animations?: readonly WindowInsetsAnimation[], cancelable?: boolean }`。未传入时 `windowInsets` 为 `null`，`animations` 为冻结空数组 `[]`。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `windowInsets` <small>只读</small> | 这一帧的 [`WindowInsets`](window-insets.md) 快照（原生 `px`），或 `null` |
| `animations` <small>只读</small> | 这一帧正在进行的 [`WindowInsetsAnimation`](window-insets-animation.md) 只读数组 |

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Activity`](activity.md) | `windowinsetsanimationprogress` |

系统派发时不可取消（`cancelable` 为 `false`）。

## 示例

```js
activity.addEventListener('windowinsetsanimationprogress', (ev) => {
  if (!ev.windowInsets) return;
  const imeBottom = ev.windowInsets.getInsets(WindowInsetsType.ime()).bottom;
  console.log('ime bottom px:', imeBottom, 'active animations:', ev.animations.length);
});
```

## 对应的 Android API

`WindowInsetsAnimation.Callback.onProgress(insets, runningAnimations)`。

## 参见

- [`WindowInsetsAnimation`](window-insets-animation.md)
- [`WindowInsetsAnimationEvent`](window-insets-animation-event.md)
- [`WindowInsets`](window-insets.md)
- [跟着键盘移动界面](../guides/keyboard.md)
