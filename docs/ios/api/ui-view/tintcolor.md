---
type: reference
native: UIView.tintColor
---

# `UIView`：`tintColor` 属性

**`tintColor`** 属性是视图的强调色：系统按钮的文字、模板图片、开关这类控件用它着色。子视图没有自己设时继承父视图的。

## 值

[`UIColor`](../ui-color.md) 对象。

- 可读，可写。
- 写入时接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象。
- 写 `null` 表示不自己设，用父视图的。新建视图读出来是系统默认的非空 `UIColor` 对象。
- 子类（[`UIButton`](../ui-button.md)、[`UITextField`](../ui-text-field.md) 等）上一样能用（实测）。
- 子视图未单独设置时，读 `child.tintColor` 会直接继承父视图的强调色。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，颜色保持原值，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const parent = new UIView();
const child = UIButton.buttonWithType('system');
child.setTitle('提交', { forState: ['normal'] });
parent.addSubview(child);

parent.tintColor = UIColor.systemRedColor;
console.log(parent.tintColor === UIColor.systemRedColor);
```

**效果**：`child` 的文字显示成红色。控制台输出 `true`。

## 对应的 iOS API

`UIView.tintColor`。

## 参见

- [`tintAdjustmentMode`](tintadjustmentmode.md)
- [颜色](../ui-color.md)
