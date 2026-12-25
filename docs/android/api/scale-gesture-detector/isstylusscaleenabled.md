---
type: reference
native: "android.view.ScaleGestureDetector#setStylusScaleEnabled"
---

# `ScaleGestureDetector`：`isStylusScaleEnabled` 属性

**`isStylusScaleEnabled`** 属性表示认不认用手写笔缩放：按住手写笔上的按钮拖动。

## 值

布尔值。

- 可读：是。
- 可写：是。任何时候都能写，识别器没挂在视图上时也能写。
- 默认值：`true`。
- `true`：按住手写笔的按钮拖动，派发缩放的事件。
- `false`：不认手写笔的缩放。
- 写进去的值按真假转换：`''` 得到 `false`。

## 示例

```js
const canvas = new FrameLayout();
const scaler = new ScaleGestureDetector();
scaler.isStylusScaleEnabled = false;
scaler.view = canvas;
console.log(scaler.isStylusScaleEnabled);
```

**结果**：控制台输出 `false`。在画画的视图上，按着手写笔的按钮拖动时不会缩放画布。

## 对应的 Android API

`ScaleGestureDetector.setStylusScaleEnabled(boolean)` 和 `isStylusScaleEnabled()`。

## 参见

- [`isQuickScaleEnabled`](isquickscaleenabled.md)
