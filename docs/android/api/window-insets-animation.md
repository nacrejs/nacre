---
type: reference
native: android.view.WindowInsetsAnimation
status: partial
---

# `WindowInsetsAnimation`

**`WindowInsetsAnimation`** 表示一次窗口边衬的动画，例如软键盘弹出或收起。边界值 `lowerBound` 和 `upperBound` 使用**原生物理像素（`px`）**。

一次动画由系统创建，JS 从 [`Activity`](activity.md) 的四个事件里拿到它：

| 事件 | 什么时候 | 事件对象 |
| --- | --- | --- |
| `windowinsetsanimationprepare` | 动画准备开始 | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |
| `windowinsetsanimationstart` | 动画开始，上下界确定 | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |
| `windowinsetsanimationprogress` | 动画逐帧推进 | [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) |
| `windowinsetsanimationend` | 动画结束 | [`WindowInsetsAnimationEvent`](window-insets-animation-event.md) |

同一次动画在这四个事件里是同一个对象，可以用 `===` 比较。

**继承关系**：`WindowInsetsAnimation` 不继承其他类。

详见指南[跟着键盘移动界面](../guides/keyboard.md)。

## 构造函数

不能用 `new` 创建。`new WindowInsetsAnimation()` 抛 `TypeError`。请从上述四个事件中获取实例。

## 实例属性

所有属性均只读。

| 属性 | 说明 |
| --- | --- |
| `typeMask` <small>只读</small> | 参与动画的 [`WindowInsetsType`](window-insets-type.md) 位掩码（例如 `WindowInsetsType.ime()`） |
| `durationMillis` <small>只读</small> | 动画时长（毫秒） |
| `lowerBound` <small>只读</small> | 动画下界 [`Insets`](insets.md)（原生 `px`）；`windowinsetsanimationstart` 之前为 `null` |
| `upperBound` <small>只读</small> | 动画上界 [`Insets`](insets.md)（原生 `px`）；`windowinsetsanimationstart` 之前为 `null` |
| `fraction` <small>只读</small> | 原始时间进度，0 到 1 |
| `interpolatedFraction` <small>只读</small> | 经插值器计算后的进度，0 到 1 |
| `alpha` <small>只读</small> | 动画中系统窗口的不透明度，0 到 1 |

## 示例

```js
activity.addEventListener('windowinsetsanimationstart', (e) => {
  const anim = e.animation;
  if (!anim) return;
  const hasIme = (anim.typeMask & WindowInsetsType.ime()) !== 0;
  console.log('ime animation:', hasIme, 'duration:', anim.durationMillis, 'upper bottom px:', anim.upperBound?.bottom);
});
```

## 对应的 Android API

`android.view.WindowInsetsAnimation` 与 `WindowInsetsAnimation.Bounds`。

## 参见

- [`WindowInsetsAnimationEvent`](window-insets-animation-event.md)
- [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md)
- [`WindowInsetsType`](window-insets-type.md)
- [`Insets`](insets.md)
- [跟着键盘移动界面](../guides/keyboard.md)
