---
type: reference
native: "android.view.accessibility.AccessibilityManager#addAccessibilityStateChangeListener"
---

# `AccessibilityManager`：`enabledchange` 事件

**`enabledchange`** 事件在 [`isEnabled`](isenabled.md) 变了时派发：第一个无障碍服务打开，或者最后一个无障碍服务关掉。

## 语法

```
application.accessibilityManager.addEventListener('enabledchange', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`target` 是 `application.accessibilityManager`，不能取消，不带别的数据。新的值读 `isEnabled`。

## 什么时候派发

- 无障碍服务从一个都没开变成开着，或者反过来。
- 在稍后派发，不在系统通知的那一刻。
- `removeEventListener` 之后不再收到。

## 示例

```js
const manager = application.accessibilityManager;
manager.addEventListener('enabledchange', () => {
  console.log('无障碍服务', manager.isEnabled ? '开着' : '都关了');
});
```

**效果**：开关无障碍服务时，控制台输出现在的状态。

## 对应的 Android API

`AccessibilityManager.addAccessibilityStateChangeListener()`。JS 里第一次加这个事件的监听器时才向系统注册。

## 参见

- [`isEnabled`](isenabled.md)
- [`touchexplorationenabledchange`](touchexplorationenabledchange-event.md)：读屏开关
