---
type: reference
native: UIColor.tertiaryLabelColor
---

# `UIColor.tertiaryLabelColor` 静态属性

**`UIColor.tertiaryLabelColor`** 静态属性是一个语义色：更次要的文字的颜色，比 `secondaryLabel` 淡。语义色按用途命名，色值由系统决定，跟随浅色模式、深色模式和「增强对比度」设置变化。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.tertiaryLabelColor === UIColor.tertiaryLabelColor` 是 `true`。
- 写入颜色属性后再读回，得到的是 `UIColor` 对象（同组通用路径，**未在模拟器逐个单独验证**）。
- 具体色值没有量过。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.tertiaryLabelColor;
console.log(box.backgroundColor === UIColor.tertiaryLabelColor);
```

**结果**：控制台输出 `true`。屏幕上的颜色**未在模拟器验证**。

## 对应的 iOS API

`UIColor.tertiaryLabelColor`。Swift 里的名字是 `UIColor.tertiaryLabel`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
