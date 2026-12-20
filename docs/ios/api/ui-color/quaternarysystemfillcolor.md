---
type: reference
native: UIColor.quaternarySystemFillColor
---

# `UIColor.quaternarySystemFillColor` 静态属性

**`UIColor.quaternarySystemFillColor`** 静态属性是一个语义色：填充色，给里面有复杂内容的大块区域打底。半透明。语义色按用途命名，色值由系统决定，跟随浅色模式、深色模式和「增强对比度」设置变化。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.quaternarySystemFillColor === UIColor.quaternarySystemFillColor` 是 `true`。
- 写入 `UIView.backgroundColor` 等颜色属性后再读回，得到的是同一个 `UIColor` 对象（`===` 相等）。
- 具体色值没有量过。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.quaternarySystemFillColor;
console.log(box.backgroundColor === UIColor.quaternarySystemFillColor);
```

**结果**：控制台输出 `true`。屏幕上的颜色**未在模拟器验证**。

## 对应的 iOS API

`UIColor.quaternarySystemFillColor`。Swift 里的名字是 `UIColor.quaternarySystemFill`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
