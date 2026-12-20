---
type: reference
native: UISlider.maximumTrackTintColor
---

# `UISlider`：`maximumTrackTintColor` 属性

**`maximumTrackTintColor`** 属性是滑块圆钮右边那一段轨道的颜色。表示还没选中的那一段。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `null`，表示使用系统默认的颜色。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 写 `null` 回到系统默认的颜色。

这个属性没有变化通知，只有你的代码会改它。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，属性保持原来的值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const slider = new UISlider();
slider.maximumTrackTintColor = UIColor.systemGrayColor;
```

**效果**：圆钮右边那一段轨道是灰色。**未在模拟器验证。**

## 对应的 iOS API

`UISlider.maximumTrackTintColor`。

## 参见

- [`minimumTrackTintColor`](minimumtracktintcolor.md)：圆钮左边那一段轨道的颜色
- [颜色](../ui-color.md)
