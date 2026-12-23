---
type: reference
native: UIColor.purpleColor
---

# `UIColor.purpleColor` 静态属性

**`UIColor.purpleColor`** 静态属性是一个固定色：`rgb(128, 0, 128)`，紫色。色值不随浅色、深色模式变化。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.purpleColor === UIColor.purpleColor` 是 `true`。
- 写入颜色属性后再读回，得到的是 `UIColor` 对象（同组通用路径，**未在模拟器逐个单独验证**）。
- 色值来自 Apple 的定义，换算成 0–255 并四舍五入。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.purpleColor;
console.log(box.backgroundColor === UIColor.purpleColor);
```

**结果**：控制台输出 `true`。屏幕上的颜色**未在模拟器验证**。

## 对应的 iOS API

`UIColor.purpleColor`。Swift 里的名字是 `UIColor.purple`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
