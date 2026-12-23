---
type: reference
native: UISegmentedControl.selectedSegmentTintColor
---

# `UISegmentedControl`：`selectedSegmentTintColor` 属性

**`selectedSegmentTintColor`** 属性是选中的那一段底下那块的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `null`：系统默认的颜色。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 写 `null` 回到系统默认的颜色。
- 颜色在屏幕上的效果**未在模拟器验证**。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，颜色保持原值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const seg = new UISegmentedControl(['日', '周']);
seg.selectedSegmentIndex = 0;
seg.selectedSegmentTintColor = UIColor.systemBlueColor;
console.log(seg.selectedSegmentTintColor === UIColor.systemBlueColor);
```

**结果**：输出 `true`。选中的那一段底下是蓝色。**颜色的样子未在模拟器验证。**

## 对应的 iOS API

`UISegmentedControl.selectedSegmentTintColor`。

## 参见

- [颜色](../ui-color.md)
