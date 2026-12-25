---
type: reference
native: "android.view.accessibility.AccessibilityEvent#TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED"
---

# `View`：`accessibilityblur` 事件

**`accessibilityblur`** 事件在读屏（TalkBack）的焦点离开视图之后派发。

## 语法

```
view.addEventListener('accessibilityblur', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`type` 是 `'accessibilityblur'`，`target` 是读屏离开的视图。不能取消，不带别的字段。

## 什么时候派发

- 用读屏的用户滑到别的视图，读屏的焦点离开这个视图之后。
- 代码调 [`performAccessibilityAction('clearAccessibilityFocus')`](performaccessibilityaction.md) 并且返回 `true` 之后。
- 不在焦点离开的当场派发：当前正在执行的代码结束之后，才执行监听器。监听器执行时 [`isAccessibilityFocused`](isaccessibilityfocused.md) 已经是 `false`。
- 只派发给读屏离开的那个视图，不派发给它的父视图。读屏没开时不会派发。
- 视图自由时就能加监听器，放进页面后开始收到。

## 示例

```js
const player = new View();
player.contentDescription = '正在播放的音乐';
player.addEventListener('accessibilityblur', () => {
  console.log('读屏离开了播放器');
});
```

**效果**：放进页面后，读屏的用户从这个视图滑走时，控制台输出「读屏离开了播放器」。

## 对应的 Android API

读屏的焦点离开时，系统在视图上发一个 `AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUS_CLEARED`。Java 要装一个 `View.AccessibilityDelegate`、覆写 `sendAccessibilityEvent()` 才看得到它。

## 参见

- [`accessibilityfocus`](accessibilityfocus-event.md)：读屏的焦点来了
- [`isAccessibilityFocused`](isaccessibilityfocused.md)
