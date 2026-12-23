---
type: reference
native: UISwitch.onTintColor
---

# `UISwitch`：`onTintColor` 属性

**`onTintColor`** 属性是开关开着的时候轨道的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `null`，表示使用系统的绿色。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 写 `null` 回到系统默认的颜色。
- 关着的时候轨道的颜色不受它影响。

这个属性没有变化通知，只有你的代码会改它。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，属性保持原来的值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const sw = new UISwitch();
sw.isOn = true;
sw.onTintColor = UIColor.systemIndigoColor;
```

**效果**：开关的轨道是紫色。**未在模拟器验证。**

## 对应的 iOS API

`UISwitch.onTintColor`。

## 参见

- [`thumbTintColor`](thumbtintcolor.md)：圆钮的颜色
- [颜色](../ui-color.md)
