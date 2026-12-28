---
type: reference
native: "android.animation.ObjectAnimator#setAutoCancel"
---

# `ObjectAnimator`：`autoCancel` 属性

**`autoCancel`** 属性表示这个 animator 开始播放时，要不要取消同一个视图、同一个属性上正在播放的别的 `ObjectAnimator`。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写。按 `Boolean()` 转换。
- 默认值：`false`。
- `true`：开始播放时，取消目标视图上 [`propertyName`](propertyname.md) 一样、正在播放的别的 `ObjectAnimator`。被取消的那个派发 `cancel` 和 `end`。
- `false`：不取消别的 animator。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const card = new TextView(e.activity);
  const open = new ObjectAnimator({ target: card, propertyName: 'translationX', values: [0, 200], autoCancel: true });
  const close = new ObjectAnimator({ target: card, propertyName: 'translationX', values: [0], autoCancel: true });
  console.log(open.autoCancel, close.autoCancel);
});
```

**结果**：控制台输出 `true true`。放进页面后，`open` 正在播时调 `close.start()`，`open` 被取消，卡片从当前的位置回到 0。

## 对应的 Android API

`ObjectAnimator.setAutoCancel(boolean)`。

## 参见

- [`View.animate()`](../view.md#实例方法)：同一个属性上后调的自动接走先调的
