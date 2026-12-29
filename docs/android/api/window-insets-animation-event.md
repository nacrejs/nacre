---
type: reference
native: android.view.WindowInsetsAnimation.Callback
status: partial
---

# `WindowInsetsAnimationEvent`

**`WindowInsetsAnimationEvent`** 是 [`Activity`](activity.md) 上 `windowinsetsanimationprepare`、`windowinsetsanimationstart` 和 `windowinsetsanimationend` 三个事件的事件对象，携带关联的 [`animation`](#实例属性)。

**继承关系**：[`Event`](event.md) → `WindowInsetsAnimationEvent`

## 构造函数

```js
new WindowInsetsAnimationEvent(type, init?)
```

- `type`：`string`。
- `init`：可选 `{ animation?: WindowInsetsAnimation | null, cancelable?: boolean }`。未传入 `animation` 时默认为 `null`。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `animation` <small>只读</small> | 关联的 [`WindowInsetsAnimation`](window-insets-animation.md) 对象，或 `null` |

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Activity`](activity.md) | `windowinsetsanimationprepare`、`windowinsetsanimationstart`、`windowinsetsanimationend` |

系统派发时不可取消（`cancelable` 为 `false`）。

## 示例

```js
activity.addEventListener('windowinsetsanimationstart', (ev) => {
  const anim = ev.animation;
  if (!anim) return;
  console.log(anim.typeMask, anim.durationMillis, anim.upperBound?.bottom);
});
```

## 对应的 Android API

`WindowInsetsAnimation.Callback` 的 `onPrepare(animation)`、`onStart(animation, bounds)` 与 `onEnd(animation)`。

## 参见

- [`WindowInsetsAnimation`](window-insets-animation.md)
- [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md)
- [跟着键盘移动界面](../guides/keyboard.md)
