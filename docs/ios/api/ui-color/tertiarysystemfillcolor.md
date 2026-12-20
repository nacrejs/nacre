---
type: reference
native: UIColor.tertiarySystemFillColor
---

# `UIColor.tertiarySystemFillColor` 静态属性

**`UIColor.tertiarySystemFillColor`** 静态属性是一个语义色：填充色，给大一些的形状打底，比如输入框、搜索框、按钮。半透明。语义色按用途命名，色值由系统决定，跟随浅色模式、深色模式和「增强对比度」设置变化。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.tertiarySystemFillColor === UIColor.tertiarySystemFillColor` 是 `true`。
- 写入 `UIView.backgroundColor` 等颜色属性后再读回，得到的是同一个 `UIColor` 对象（`===` 相等）。
- 具体色值没有量过。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.tertiarySystemFillColor;
console.log(box.backgroundColor === UIColor.tertiarySystemFillColor);
```

**结果**：控制台输出 `true`。屏幕上的颜色**未在模拟器验证**。

## 对应的 iOS API

`UIColor.tertiarySystemFillColor`。Swift 里的名字是 `UIColor.tertiarySystemFill`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
