---
type: reference
native: UIColor.systemYellowColor
---

# `UIColor.systemYellowColor` 静态属性

**`UIColor.systemYellowColor`** 静态属性是系统色中的黄色。系统色是 iOS 界面里常用的一组颜色，色值由系统决定，浅色模式和深色模式下略有不同。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.systemYellowColor === UIColor.systemYellowColor` 是 `true`。
- 写入颜色属性后再读回，得到的是 `UIColor` 对象（同组通用路径，**未在模拟器逐个单独验证**）。
- 具体色值没有记录。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.systemYellowColor;
console.log(box.backgroundColor === UIColor.systemYellowColor);
```

**结果**：控制台输出 `true`。屏幕上的颜色**未在模拟器验证**。

## 对应的 iOS API

`UIColor.systemYellowColor`。Swift 里的名字是 `UIColor.systemYellow`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
