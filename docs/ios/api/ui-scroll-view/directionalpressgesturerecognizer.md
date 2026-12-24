---
type: reference
native: UIScrollView.directionalPressGestureRecognizer
---

# `UIScrollView`：`directionalPressGestureRecognizer` 属性

**`directionalPressGestureRecognizer`** 属性是识别方向键按下的手势识别器。按 Apple 的文档，它用于 tvOS 的遥控器。

## 值

[`UIGestureRecognizer`](../ui-gesture-recognizer.md)，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 在 iOS 模拟器（iPhone 18 Pro，iOS 27.2）上读取为 `null`。

## 示例

```js
const scroller = new UIScrollView();
console.log(scroller.directionalPressGestureRecognizer === null);
```

**结果**：在 iOS 上输出 `true`（读取为 `null`）。

## 对应的 iOS API

`UIScrollView.directionalPressGestureRecognizer`。
