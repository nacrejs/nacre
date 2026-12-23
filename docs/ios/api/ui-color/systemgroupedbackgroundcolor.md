---
type: reference
native: UIColor.systemGroupedBackgroundColor
---

# `UIColor.systemGroupedBackgroundColor` 静态属性

**`UIColor.systemGroupedBackgroundColor`** 静态属性是一个语义色：分组样式的页面底色：页面一层底色，上面放一块块分组，像系统「设置」那样。语义色按用途命名，色值由系统决定，跟随浅色模式、深色模式和「增强对比度」设置变化。


## 值

`UIColor`。

- 只读。给它赋值抛 `TypeError`。
- 每次取到的是同一个对象：`UIColor.systemGroupedBackgroundColor === UIColor.systemGroupedBackgroundColor` 是 `true`。
- 写入 `UIView.backgroundColor` 等颜色属性后再读回，得到的是同一个 `UIColor` 对象（`===` 相等）。
- 具体色值没有量过。

## 示例

```js
const box = new UIView();
box.backgroundColor = UIColor.systemGroupedBackgroundColor;
console.log(box.backgroundColor === UIColor.systemGroupedBackgroundColor);
```

**结果**：控制台输出 `true`。屏幕上的颜色**未在模拟器验证**。

## 对应的 iOS API

`UIColor.systemGroupedBackgroundColor`。Swift 里的名字是 `UIColor.systemGroupedBackground`。

## 参见

- [能用的颜色名](../ui-color.md#能用的颜色名)
