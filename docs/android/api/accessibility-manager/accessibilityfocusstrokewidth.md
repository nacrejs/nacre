---
type: reference
native: "android.view.accessibility.AccessibilityManager#getAccessibilityFocusStrokeWidth"
---

# `AccessibilityManager`：`accessibilityFocusStrokeWidth` 属性

**`accessibilityFocusStrokeWidth`** 只读属性是读屏焦点框的线有多粗。读屏（TalkBack）念到屏幕上的一个东西时，在它四周画一个框，这个框就是读屏焦点框。App 自己画一个表示「读屏正在念这里」的框时，用这个粗细，和系统画的一样。

> **注意**：从 Android 12 起才有这个属性。Android 11 上没有它，用之前先判断 `'accessibilityFocusStrokeWidth' in manager`。

## 值

一个非负整数，单位是原生像素（`px`）。

- 可读：是。每次读都向系统问一次现在的值。
- 可写：否。给它赋值抛 `TypeError`。
- 系统不通知它的变化，所以没有变化事件。要用的时候再读一次。
- 框的颜色是 [`accessibilityFocusColor`](accessibilityfocuscolor.md)。

## 示例

```js
const manager = application.accessibilityManager;
const width = manager.accessibilityFocusStrokeWidth;
if (width !== undefined) {
  console.log('读屏焦点框粗 ' + width + ' px');
}
```

**结果**：Android 12 起，控制台输出框的粗细（单位 `px`）；Android 11 上什么都不输出。

## 对应的 Android API

`AccessibilityManager.getAccessibilityFocusStrokeWidth()`，改成了只读属性，单位与 Java 一致为像素（`px`）。

## 参见

- [`accessibilityFocusColor`](accessibilityfocuscolor.md)：框的颜色
- [单位](../units.md)：单位说明
