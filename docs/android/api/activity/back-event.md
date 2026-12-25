---
type: reference
native: "androidx.activity.OnBackPressedCallback#handleOnBackPressed"
---

# `Activity`：`back` 事件

**`back`** 事件在用户完成一次返回时派发：按了返回键，或者返回手势滑过去松了手。只在页面的 [`handlesBack`](handlesback.md) 是 `true` 时派发。

## 语法

```
activity.addEventListener('back', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)，不带别的字段。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

`handlesBack` 是 `true` 时，系统不返回，改成派发这个事件，回调在事情发生之后稍晚一点执行。页面不离开，生命周期不变，接下来做什么由回调决定。

| 用户做了什么 | 依次派发 |
| --- | --- |
| 按返回键 | [`backstart`](backstart-event.md)、`back` |
| 从屏幕边缘往里滑，滑过去松手 | `backstart`、若干个 [`backprogress`](backprogress-event.md)、`back` |
| 从屏幕边缘往里滑，又滑回边缘松手 | 从 `backstart` 开始，以 [`backcancel`](backcancel-event.md) 结束，没有 `back` |

Android 13 及以前没有 `backstart`、`backprogress`、`backcancel`，只派发 `back`。

`handlesBack` 是 `false` 时不派发，系统按它自己的方式返回，见 [`handlesBack`](handlesback.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  /** @type {View[]} */
  const stack = [];
  const root = new FrameLayout();
  activity.contentView = root;

  /** @param {View} screen */
  const push = (screen) => {
    root.addView(screen);
    stack.push(screen);
    activity.handlesBack = stack.length > 1;
  };

  activity.addEventListener('back', () => {
    const top = stack.pop();
    if (top !== undefined) root.removeView(top);
    activity.handlesBack = stack.length > 1;
  });

  const home = new TextView();
  home.text = '首页';
  home.paddingTop = 80;
  push(home);

  const detail = new TextView();
  detail.text = '详情';
  detail.paddingTop = 80;
  detail.background = new ColorDrawable('#ffffff');
  push(detail);
});
```

**效果**：页面显示「详情」。按返回，「详情」拿掉，露出「首页」，App 不离开；再按返回，`handlesBack` 已经是 `false`，系统按它自己的方式返回。

## 对应的 Android API

AndroidX 的 `OnBackPressedCallback.handleOnBackPressed()`。回调开没开就是 `handlesBack`。

## 参见

- [`handlesBack`](handlesback.md)
- [`backstart`](backstart-event.md)、[`backprogress`](backprogress-event.md)、[`backcancel`](backcancel-event.md)
- [处理返回键和返回手势](../../guides/back.md)
