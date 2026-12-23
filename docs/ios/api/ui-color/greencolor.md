---
type: reference
native: UIColor.greenColor
---

# `UIColor.greenColor` 静态属性

**`UIColor.greenColor`** 静态属性是一个固定色：`rgb(0, 255, 0)`，绿色。色值不随浅色、深色模式变化。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.greenColor === UIColor.greenColor` 是 `true`。
- 写入颜色属性后再读回，得到的是 `UIColor` 对象（同组通用路径，**未在模拟器逐个单独验证**）。
- 色值来自 Apple 的定义，换算成 0–255 并四舍五入。这个色值和 CSS 的 `green`（`#008000`）不同，等于 CSS 的 `lime`。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.greenColor;
console.log(box.backgroundColor === UIColor.greenColor);
```

**结果**：控制台输出 `true`。屏幕上的颜色**未在模拟器验证**。

## 对应的 iOS API

`UIColor.greenColor`。Swift 里的名字是 `UIColor.green`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
