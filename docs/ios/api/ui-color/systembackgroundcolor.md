---
type: reference
native: UIColor.systemBackgroundColor
---

# `UIColor.systemBackgroundColor` 静态属性

**`UIColor.systemBackgroundColor`** 静态属性是一个语义色：页面底色。浅色模式下是白色，深色模式下是黑色（来自 Apple 的定义）。语义色按用途命名，色值由系统决定，跟随浅色模式、深色模式和「增强对比度」设置变化。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.systemBackgroundColor === UIColor.systemBackgroundColor` 是 `true`。
- 写入 `UIView.backgroundColor` 等颜色属性后再读回，得到的是同一个 `UIColor` 对象（`===` 相等）。
- 色值由系统决定。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.systemBackgroundColor;
console.log(box.backgroundColor === UIColor.systemBackgroundColor);
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`UIColor.systemBackgroundColor`。Swift 里的名字是 `UIColor.systemBackground`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
