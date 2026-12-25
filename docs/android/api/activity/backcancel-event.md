---
type: reference
native: "androidx.activity.OnBackPressedCallback#handleOnBackCancelled"
---

# `Activity`：`backcancel` 事件

**`backcancel`** 事件在用户放弃一次返回手势时派发：从屏幕边缘往里滑了，又滑回边缘松手。只在页面的 [`handlesBack`](handlesback.md) 是 `true` 时派发。

## 语法

```
activity.addEventListener('backcancel', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)，不带别的字段。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

一次返回手势从 [`backstart`](backstart-event.md) 开始，放弃时以 `backcancel` 结束，没有 [`back`](back-event.md)。回调在事情发生之后稍晚一点执行。跟着 [`backprogress`](backprogress-event.md) 改过的界面，在这里恢复原样。

Android 13 及以前没有这个事件。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const screen = new TextView();
  screen.text = '详情';
  screen.paddingTop = 80;
  activity.contentView = screen;
  activity.handlesBack = true;

  activity.addEventListener('backprogress', (ev) => {
    screen.alpha = 1 - ev.progress * 0.5;
  });
  activity.addEventListener('backcancel', () => {
    screen.alpha = 1;
    console.log('放弃了返回');
  });
});
```

**效果**：从边缘往里滑，「详情」变淡；滑回边缘松手，恢复不透明，控制台输出 `放弃了返回`。

## 对应的 Android API

AndroidX 的 `OnBackPressedCallback.handleOnBackCancelled()`。

## 参见

- [`backstart`](backstart-event.md)、[`backprogress`](backprogress-event.md)、[`back`](back-event.md)
- [处理返回键和返回手势](../../guides/back.md)
