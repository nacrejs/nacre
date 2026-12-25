---
type: reference
native: "android.view.accessibility.AccessibilityManager#interrupt"
---

# `AccessibilityManager`：`interrupt()` 方法

**`interrupt()`** 方法让读屏这类无障碍服务停下正在念的内容。

## 语法

```
interrupt()
```

### 参数

无。

### 返回值

`undefined`。

### 异常

无。

## 说明

- 没开任何无障碍服务时什么都不做。
- 开着 TalkBack 时调用不抛。
- 不是视图的方法，任何时候都能调。

## 示例

```js
const manager = application.accessibilityManager;
if (manager.isTouchExplorationEnabled) {
  manager.interrupt();
}
```

**效果**：开着读屏时，读屏停下正在念的内容。

## 对应的 Android API

`AccessibilityManager.interrupt()`。Java 在没开任何无障碍服务时抛 `IllegalStateException`；JS 里这时什么都不做。

## 参见

- [`AccessibilityManager`](../accessibility-manager.md)
- [`accessibilityLiveRegion`](../view/accessibilityliveregion.md)：内容变了时让读屏念出来
