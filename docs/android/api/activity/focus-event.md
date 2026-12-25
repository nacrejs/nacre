---
type: reference
native: "android.app.Activity#onWindowFocusChanged"
---

# `Activity`：`focus` 事件

**`focus`** 事件在页面的窗口拿到输入焦点之后派发，比如用户收起了拉下来的通知栏。监听器执行时 [`hasWindowFocus`](haswindowfocus.md) 已经是 `true`。

这个事件说的是整个窗口。[`View` 的 `focus` 事件](../view/focus-event.md)是另一个事件：它说的是窗口里哪个视图接收键盘输入，在那个视图上派发，不在页面上派发。

## 语法

```
activity.addEventListener('focus', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)，不带别的字段。`target` 是页面。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

系统把输入焦点交给页面的窗口之后派发，回调在事情发生之后稍晚一点执行。

- 拉下通知栏再收起：拉下时派发 [`blur`](blur-event.md)，收起时派发 `focus`，先 `blur` 后 `focus`，各一次。
- 系统对话框（比如申请权限）关掉、窗口拿回焦点时也派发。
- 页面打开、窗口第一次拿到焦点时，已经加了的监听器也收到。
- 页面销毁之后不再派发。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('focus', () => {
    console.log('窗口拿到焦点', activity.hasWindowFocus);
  });
});
```

**效果**：用户拉下通知栏再收起，收起之后控制台输出 `窗口拿到焦点 true`。

## 对应的 Android API

页面的 `onWindowFocusChanged(hasFocus)`：`hasFocus` 是 `true` 时这里派发 `focus`，是 `false` 时派发 [`blur`](blur-event.md)。Java 覆写页面的这个方法；这里在页面上加监听器。

## 参见

- [`blur`](blur-event.md)：窗口失去焦点
- [`hasWindowFocus`](haswindowfocus.md)：窗口现在有没有焦点
- [`View` 的 `focus` 事件](../view/focus-event.md)：一个视图拿到焦点
