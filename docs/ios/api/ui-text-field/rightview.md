---
type: reference
native: UITextField.rightView
---

# `UITextField`：`rightView` 属性

**`rightView`** 属性是显示在框里右端的视图，比如一个图标。什么时候显示由 [`rightViewMode`](rightviewmode.md) 决定。

## 值

[`UIView`](../ui-view.md)，或者 `null`。

- 可读，可写。
- 写进去读回来是同一个对象。
- 默认值是 `null`；配合 `rightViewMode` 可在输入框右侧留出位置（已测 `rightViewRectForBounds()`）；右侧图标不同模式下的真实外观**未在模拟器单独截图验证**。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写了不是视图且非 `null` 的值：抛 `TypeError`。

## 示例

```js
const field = new UITextField();
const icon = new UIImageView();
icon.image = UIImage.systemImageNamed('magnifyingglass');
field.rightView = icon;
field.rightViewMode = 'always';
console.log(field.rightView === icon);
```

**效果**：输入框右端一直显示一个放大镜。控制台输出 `true`。图标的位置**未在模拟器验证**。

## 对应的 iOS API

`UITextField.rightView`。

## 参见

- [`rightViewMode`](rightviewmode.md)
- [`rightViewRectForBounds()`](rightviewrectforbounds.md)
