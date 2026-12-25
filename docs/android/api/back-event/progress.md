---
type: reference
native: "androidx.activity.BackEventCompat#getProgress"
---

# `BackEvent`：`progress` 属性

**`progress`** 只读属性是返回手势走了多远，从 0 到 1。

## 值

数，0 到 1。

- 只读。给它赋值抛 `TypeError`。
- 按返回键时，[`backstart`](../activity/backstart-event.md) 的 `progress` 是 `0`，之后直接是 [`back`](../activity/back-event.md)，没有 `backprogress`。
- 从边缘滑时，`backstart` 和每个 [`backprogress`](../activity/backprogress-event.md) 的 `progress` 都在 0 到 1 之间，手指往里走它变大。
- 在 Pixel 6（Android 17）上，从左边缘往里滑过去一次再松手，来了 16 个 `backprogress`，`progress` 从 0 走到 0.435。松手时 `progress` 不一定到 1。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const panel = new TextView();
  panel.text = '详情';
  panel.paddingTop = 80;
  activity.contentView = panel;
  activity.handlesBack = true;

  activity.addEventListener('backprogress', (ev) => {
    panel.alpha = 1 - ev.progress * 0.5;
  });
  activity.addEventListener('backcancel', () => {
    panel.alpha = 1;
  });
});
```

**效果**：从边缘往里滑时，「详情」跟着手指变淡；滑回边缘松手，恢复不透明。

## 对应的 Android API

`BackEventCompat.getProgress()`。

## 参见

- [`BackEvent`](../back-event.md)
- [`backprogress`](../activity/backprogress-event.md)
- [处理返回键和返回手势](../../guides/back.md)
