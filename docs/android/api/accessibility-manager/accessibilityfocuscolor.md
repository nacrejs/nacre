---
type: reference
native: "android.view.accessibility.AccessibilityManager#getAccessibilityFocusColor"
---

# `AccessibilityManager`：`accessibilityFocusColor` 属性

**`accessibilityFocusColor`** 只读属性是读屏焦点框的颜色。读屏（TalkBack）念到屏幕上的一个东西时，在它四周画一个框，这个框就是读屏焦点框。App 自己画一个表示「读屏正在念这里」的框时，用这个颜色，和系统画的一样。

> **注意**：从 Android 12 起才有这个属性。Android 11 上没有它，用之前先判断 `'accessibilityFocusColor' in manager`。

## 值

一个 32 位 ARGB 整数（和 `Color`、[`GradientDrawable.setStroke()`](../gradient-drawable.md) 收的颜色整数一致）。

- 可读：是。每次读都向系统问一次现在的值。
- 可写：否。给它赋值抛 `TypeError`。
- 系统不通知它的变化，所以没有变化事件。要用的时候再读一次。
- 框的粗细是 [`accessibilityFocusStrokeWidth`](accessibilityfocusstrokewidth.md)。

## 示例

```js
const manager = application.accessibilityManager;
const box = new GradientDrawable();
const color = manager.accessibilityFocusColor;
const width = manager.accessibilityFocusStrokeWidth;
if (color !== undefined && width !== undefined) {
  box.setStroke(width, color);
}
console.log(color);
```

**效果**

- Android 12 起，`box` 的边框和读屏焦点框的颜色、粗细一样，控制台输出这个 32 位 ARGB 整数。
- Android 11 上 `box` 没有边框，控制台输出 `undefined`。

## 对应的 Android API

`AccessibilityManager.getAccessibilityFocusColor()`，改成了只读属性。返回值与 Java 一致，为 32 位 ARGB 整数。

## 参见

- [`accessibilityFocusStrokeWidth`](accessibilityfocusstrokewidth.md)：框的粗细
- [`Color`](../color.md)：ARGB 颜色整数的构造与读取
