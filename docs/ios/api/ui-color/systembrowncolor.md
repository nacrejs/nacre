---
type: reference
native: UIColor.systemBrownColor
---

# `UIColor.systemBrownColor` 静态属性

**`UIColor.systemBrownColor`** 静态属性是系统色中的棕色。系统色是 iOS 界面里常用的一组颜色，色值由系统决定，浅色模式和深色模式下略有不同。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.systemBrownColor === UIColor.systemBrownColor` 是 `true`。
- 写入 `UIView.backgroundColor` 等颜色属性后再读回，得到的是同一个 `UIColor` 对象（`===` 相等）。
- 具体色值没有记录。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.systemBrownColor;
console.log(box.backgroundColor === UIColor.systemBrownColor);
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`UIColor.systemBrownColor`。Swift 里的名字是 `UIColor.systemBrown`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
