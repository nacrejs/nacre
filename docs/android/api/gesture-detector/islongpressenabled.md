---
type: reference
native: "android.view.GestureDetector#setIsLongpressEnabled"
---

# `GestureDetector`：`isLongpressEnabled` 属性

**`isLongpressEnabled`** 属性表示按住不动算不算长按：是 `true` 时，按住够久派发 [`longpress`](longpress-event.md)。

## 值

布尔值。

- 可读：是。
- 可写：是。任何时候都能写，识别器没挂在视图上时也能写。
- 默认值：`true`。
- `true`：手指按下后不动，过了 [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md)，派发 `longpress`。
- `false`：按住多久都不派发 `longpress`。[`showpress`](showpress-event.md) 照常派发。
- 写进去的值按真假转换：`0` 得到 `false`，`'false'` 得到 `true`。

在 Pixel 6（Android 17）上，按住 1 秒：`true` 时依次是 `down`、`showpress`、`longpress`；`false` 时只有 `down`、`showpress`。

## 示例

```js
const row = new TextView();
row.text = '只认点和拖，不认长按';
const detector = new GestureDetector();
detector.isLongpressEnabled = false;
detector.addEventListener('pan', (e) => {
  console.log('拖动', e.deltaX.toFixed(1), e.deltaY.toFixed(1));
});
detector.view = row;
```

**效果**：`row` 放进页面后，按住不动再开始拖，识别器不会先认成长按，拖动时照常派发 `pan`。

## 对应的 Android API

`GestureDetector.setIsLongpressEnabled(boolean)` 和 `isLongpressEnabled()`。

## 参见

- [`longpress`](longpress-event.md)
- [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md)
