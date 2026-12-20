---
type: reference
native: UIColor.systemGray3Color
---

# `UIColor.systemGray3Color` 静态属性

**`UIColor.systemGray3Color`** 静态属性是系统色中的第 3 档灰。从 `systemGray2` 到 `systemGray6` 越来越接近底色：浅色模式下越来越浅，深色模式下越来越深。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.systemGray3Color === UIColor.systemGray3Color` 是 `true`。
- 写入 `UIView.backgroundColor` 等颜色属性后再读回，得到的是同一个 `UIColor` 对象（`===` 相等）。
- 具体色值没有量过。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.systemGray3Color;
console.log(box.backgroundColor === UIColor.systemGray3Color);
```

**结果**：控制台输出 `true`。屏幕上的颜色**未在模拟器验证**。

## 对应的 iOS API

`UIColor.systemGray3Color`。Swift 里的名字是 `UIColor.systemGray3`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
