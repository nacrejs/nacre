---
type: reference
native: "android.view.accessibility.AccessibilityManager#addHighContrastTextStateChangeListener"
---

# `AccessibilityManager`：`highcontrasttextenabledchange` 事件

**`highcontrasttextenabledchange`** 事件在 [`isHighContrastTextEnabled`](ishighcontrasttextenabled.md) 变了时派发：用户在系统设置里打开或关掉了高对比度文字。

> **注意**：从 Android 16 起才有这个事件。Android 11 到 15 上加它的监听器不报错，它是一个自定义事件，运行时不会派发。

## 语法

```
application.accessibilityManager.addEventListener('highcontrasttextenabledchange', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)。`target` 是 `application.accessibilityManager`，不能取消，不带别的数据。新的值读 `isHighContrastTextEnabled`。

## 什么时候派发

- 用户打开或关掉高对比度文字。
- 在稍后派发，不在系统通知的那一刻。监听器里读 `isHighContrastTextEnabled` 已经是新的值。
- 打开高对比度文字时派发，`isHighContrastTextEnabled` 变成 `true`；关掉时又派发，变回 `false`。
- `removeEventListener` 之后不再收到。

## 示例

```js
const manager = application.accessibilityManager;
manager.addEventListener('highcontrasttextenabledchange', () => {
  if (!('isHighContrastTextEnabled' in manager)) return;
  console.log(manager.isHighContrastTextEnabled ? '高对比度文字打开了' : '高对比度文字关掉了');
});
```

**效果**：Android 16 起，用户打开高对比度文字时控制台输出 `高对比度文字打开了`，关掉时输出 `高对比度文字关掉了`。

## 对应的 Android API

`AccessibilityManager.addHighContrastTextStateChangeListener(executor, listener)`。JS 里第一次加这个事件的监听器时才向系统注册。

## 参见

- [`isHighContrastTextEnabled`](ishighcontrasttextenabled.md)
- [`audiodescriptionrequestedchange`](audiodescriptionrequestedchange-event.md)：口述影像的开关
