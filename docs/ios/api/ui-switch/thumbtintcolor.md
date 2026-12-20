---
type: reference
native: UISwitch.thumbTintColor
---

# `UISwitch`：`thumbTintColor` 属性

**`thumbTintColor`** 属性是开关上圆钮的颜色。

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
const sw = new UISwitch();
sw.thumbTintColor = UIColor.systemYellowColor;
```

**效果**：圆钮是黄色。**未在模拟器验证。**

## 对应的 iOS API

`UISwitch.thumbTintColor`。

## 参见

- [`onTintColor`](ontintcolor.md)：开着时轨道的颜色
- [颜色](../ui-color.md)
