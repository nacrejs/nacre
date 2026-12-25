---
type: reference
native: "android.view.WindowInsetsAnimation#getAlpha"
---

# `WindowInsetsAnimation`：`alpha` 属性

**`alpha`** 只读属性是这一次动画里，在动的那几类边衬上的东西（比如键盘）此刻的不透明度，从 0 到 1。0 是完全透明，1 是完全不透明。

## 值

0 到 1 之间的数，没有单位。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每个事件派发之前更新成那一刻的值。拿着动画对象在别处读，读到的是最近一次事件时的值。
- 在 Pixel 6（Android 17，Gboard）上，键盘弹出时 `prepare`、`start` 时是 1。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    console.log(ev.animation?.alpha);
  });
});
```

**结果**：在 Pixel 6 上点输入框弹出键盘，输出 `1`。

## 对应的 Android API

`WindowInsetsAnimation.getAlpha()`。

## 参见

- [`interpolatedFraction`](interpolatedfraction.md)
- [`WindowInsetsAnimation`](../window-insets-animation.md)
