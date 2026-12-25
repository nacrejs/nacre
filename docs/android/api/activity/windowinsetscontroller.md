---
type: reference
native: "android.view.Window#getInsetsController"
---

# `Activity`：`windowInsetsController` 属性

**`windowInsetsController`** 只读属性是这个页面的 [`WindowInsetsController`](../window-insets-controller.md)：用它把状态栏、导航条藏起来或显示出来，设它们的外观。

## 值

一个 [`WindowInsetsController`](../window-insets-controller.md)。

- 可读：是。同一个页面每次读到的是同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- 一个页面一个，不同的页面是不同的对象。
- 页面销毁之后读出的还是原来那个对象。它的 [`systemBarsBehavior`](../window-insets-controller/systembarsbehavior.md)、[`systemBarsAppearance`](../window-insets-controller/systembarsappearance.md) 照样能读能写，不再起作用；[`hide()`](../window-insets-controller/hide.md)、[`show()`](../window-insets-controller/show.md) 抛 `InvalidStateError`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const controller = activity.windowInsetsController;
  console.log(controller === activity.windowInsetsController);
  controller.hide(['systemBars']);
});
```

**效果**

- 控制台输出 `true`。
- 状态栏和导航条藏起来。

## 对应的 Android API

`Window.getInsetsController()`，Java 里写成 `getWindow().getInsetsController()`；这里直接挂在页面上。

## 参见

- [`WindowInsetsController`](../window-insets-controller.md)
- [`windowInsets`](windowinsets.md)：栏占了窗口的多少、显没显示
