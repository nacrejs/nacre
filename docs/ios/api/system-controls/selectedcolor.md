---
type: reference
native: UIColorWell.selectedColor
---

# `UIColorWell`：`selectedColor` 属性

**`selectedColor`** 属性是取色控件选中的颜色。控件和取色面板都显示这个颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `null`：没有选中的颜色。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 写 `null` 去掉选中的颜色，读回 `null`。
- 写进去的颜色在点开的取色面板上显示为当前颜色（在模拟器上看过）。
- 代码写这个属性不派发 [`change`](../ui-control/change-event.md)。
- 用户在面板里选了颜色之后，这个属性变成用户选的 `UIColor` 对象，并派发 `change`。**未在模拟器验证。**

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const well = new UIColorWell();
well.selectedColor = UIColor.systemOrangeColor;
console.log(well.selectedColor === UIColor.systemOrangeColor);
well.addEventListener('change', () => {
  console.log('用户选了', well.selectedColor);
});
```

**结果**：先输出 `true`。用户在面板里选了颜色之后输出 `用户选了` 和选中的 `UIColor` 对象，**未在模拟器验证**。

## 对应的 iOS API

`UIColorWell.selectedColor`。

## 参见

- [`change` 事件](../ui-control/change-event.md)
- [颜色](../ui-color.md)：可用颜色与类型校验
