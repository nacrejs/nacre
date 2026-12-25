---
type: reference
native: UIViewPropertyAnimator.scrubsLinearly
---

# `UIViewPropertyAnimator`：`scrubsLinearly` 属性

**`scrubsLinearly`** 属性决定暂停时拖动 [`fractionComplete`](fractioncomplete.md)，视图按直线还是按速度曲线移动。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 进度和视图的位置成正比：拖到 0.5，视图在起点和终点正中间 |
| `false` | 按动画的速度曲线：拖到 0.5，视图在曲线上 0.5 那一点的位置 |

- 可读，可写。
- 默认值是 `true`（实测）。
- 写入时按 `Boolean()` 转换。
- 它只由代码改，变的时候没有事件。
- 两种取值在屏幕上的差别来自 iOS 的定义。在 `'linear'` 曲线上拖到 0.5 时，`alpha` 停在中间。

## 示例

```js
const animator = new UIViewPropertyAnimator(0.3, { curve: 'easeIn' });
animator.scrubsLinearly = false;
console.log(animator.scrubsLinearly);
```

**结果**：输出 `false`。

## 对应的 iOS API

`UIViewPropertyAnimator.scrubsLinearly`。

## 参见

- [`fractionComplete`](fractioncomplete.md)
