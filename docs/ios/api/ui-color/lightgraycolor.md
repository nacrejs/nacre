---
type: reference
native: UIColor.lightGrayColor
---

# `UIColor.lightGrayColor` 静态属性

**`UIColor.lightGrayColor`** 静态属性是一个固定色：`rgb(170, 170, 170)`，浅灰色。色值不随浅色、深色模式变化。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.lightGrayColor === UIColor.lightGrayColor` 是 `true`。
- 写入 `UIView.backgroundColor` 等颜色属性后再读回，得到的是同一个 `UIColor` 对象（`===` 相等）。
- 色值来自 Apple 的定义，换算成 0–255 并四舍五入。这个色值和 CSS 的 `lightgray`（`#d3d3d3`）不同。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.lightGrayColor;
console.log(box.backgroundColor === UIColor.lightGrayColor);
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`UIColor.lightGrayColor`。Swift 里的名字是 `UIColor.lightGray`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
