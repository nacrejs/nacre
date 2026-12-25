---
type: reference
native: "android.app.Activity#hasWindowFocus"
---

# `Activity`：`hasWindowFocus` 属性

**`hasWindowFocus`** 只读属性表示页面的窗口现在有没有输入焦点。有输入焦点的窗口接收用户的触摸和按键。

页面还在屏幕上，窗口却可能没有焦点：别的窗口挡到它前面，拿走了焦点。比如用户拉下了通知栏。游戏、视频这类页面常在失去焦点时暂停，拿回焦点时继续。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：页面的窗口有输入焦点。页面在前台、前面没有别的窗口时是 `true`。
- `false`：没有。拉下通知栏时是 `false`。系统弹出对话框（比如申请权限）、分屏时用户在操作另一个 App，也是 `false`。
- 由系统改。拿到焦点时页面派发 [`focus`](focus-event.md)，失去焦点时派发 [`blur`](blur-event.md)。
- 页面在前台时读到 `true`；拉下通知栏之后读到 `false`，收起之后又是 `true`。
- 页面销毁之后读出 `false`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('blur', () => {
    console.log('暂停', activity.hasWindowFocus);
  });
  activity.addEventListener('focus', () => {
    console.log('继续', activity.hasWindowFocus);
  });
});
```

**效果**：用户拉下通知栏，控制台输出 `暂停 false`；收起通知栏，输出 `继续 true`。

## 对应的 Android API

`Activity.hasWindowFocus()`，改成了只读属性。Java 覆写页面的 `onWindowFocusChanged(hasFocus)` 得知它变了；这里是页面上的 `focus`、`blur` 事件。

## 参见

- [`focus`](focus-event.md)、[`blur`](blur-event.md)：窗口拿到、失去焦点
- [`lifecycleState`](lifecyclestate.md)：页面在不在前台
- [`View` 的 `isFocused`](../view/isfocused.md)：窗口里哪个视图接收键盘输入，和这个属性是两回事
