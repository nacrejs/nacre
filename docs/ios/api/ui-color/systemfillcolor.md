---
type: reference
native: UIColor.systemFillColor
---

# `UIColor.systemFillColor` 静态属性

**`UIColor.systemFillColor`** 静态属性是一个语义色：填充色，给细小的形状打底，比如开关的轨道、进度条的底。半透明。语义色按用途命名，色值由系统决定，跟随浅色模式、深色模式和「增强对比度」设置变化。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.systemFillColor === UIColor.systemFillColor` 是 `true`。
- 写入 `UIView.backgroundColor` 等颜色属性后再读回，得到的是同一个 `UIColor` 对象（`===` 相等）。
- 具体色值没有量过。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.systemFillColor;
console.log(box.backgroundColor === UIColor.systemFillColor);
```

**结果**：控制台输出 `true`。屏幕上的颜色**未在模拟器验证**。

## 对应的 iOS API

`UIColor.systemFillColor`。Swift 里的名字是 `UIColor.systemFill`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
