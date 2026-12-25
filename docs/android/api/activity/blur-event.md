---
type: reference
native: "android.app.Activity#onWindowFocusChanged"
---

# `Activity`：`blur` 事件

**`blur`** 事件在页面的窗口失去输入焦点之后派发，比如用户拉下了通知栏。监听器执行时 [`hasWindowFocus`](haswindowfocus.md) 已经是 `false`。

这个事件说的是整个窗口。[`View` 的 `blur` 事件](../view/blur-event.md)是另一个事件：它说的是一个视图不再接收键盘输入，在那个视图上派发，不在页面上派发。

## 语法

```
activity.addEventListener('blur', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)，不带别的字段。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

别的窗口拿走输入焦点之后派发，回调在事情发生之后稍晚一点执行。

- 拉下通知栏再收起：拉下时派发 `blur`，收起时派发 [`focus`](focus-event.md)，先 `blur` 后 `focus`，各一次。
- 系统弹出对话框（比如申请权限）、分屏时用户去操作另一个 App，也派发。
- 失去焦点和离开前台是两件事：要知道页面离没离开前台，用 [`pause`](pause-event.md)。
- 页面销毁之后不再派发。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('blur', () => {
    console.log('窗口失去焦点', activity.hasWindowFocus);
  });
});
```

**效果**：用户拉下通知栏，控制台输出 `窗口失去焦点 false`。

## 对应的 Android API

页面的 `onWindowFocusChanged(hasFocus)`：`hasFocus` 是 `false` 时这里派发 `blur`，是 `true` 时派发 [`focus`](focus-event.md)。Java 覆写页面的这个方法；这里在页面上加监听器。

## 参见

- [`focus`](focus-event.md)：窗口拿到焦点
- [`hasWindowFocus`](haswindowfocus.md)：窗口现在有没有焦点
- [`pause`](pause-event.md)：页面离开前台
- [`View` 的 `blur` 事件](../view/blur-event.md)：一个视图失去焦点
