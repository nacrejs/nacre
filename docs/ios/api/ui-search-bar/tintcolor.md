---
type: reference
native: UISearchBar.tintColor
---

# `UISearchBar`：`tintColor` 属性

**`tintColor`** 属性是搜索框里光标和按钮的颜色。

## 值

[`UIColor`](../ui-color.md) 对象。

- 可读，可写。写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象。
- 读出来永远有值。没设过时是从外层视图继承来的颜色。
- 写 `null` 恢复成继承来的颜色。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const search = new UISearchBar();
search.tintColor = UIColor.systemOrangeColor;
```

**效果**：在支持染色（或聚焦后显示光标）的控件与光标上生效。注：iOS 27.2 模拟器上未聚焦状态下的圆形 × 取消按钮不会染成橙色；聚焦后的光标颜色**未在模拟器验证**。

## 对应的 iOS API

`UISearchBar.tintColor`。

## 参见

- [`barTintColor`](bartintcolor.md)
