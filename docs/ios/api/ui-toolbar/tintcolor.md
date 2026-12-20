---
type: reference
native: UIToolbar.tintColor
---

# `UIToolbar`：`tintColor` 属性

**`tintColor`** 属性是工具条上按钮的文字和图标的颜色。

## 值

[颜色](../ui-color.md)字符串。

- 可读，可写。
- 读出来永远有值。没设过时是从外层视图继承来的颜色。
- 写 `null` 恢复成继承来的颜色。
- 对工具条上所有的按钮生效。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const toolbar = new UIToolbar();
toolbar.items = [UIBarButtonItem.systemItem('add')];
toolbar.tintColor = 'systemRed';
```

**效果**：加号变成红色。**未在模拟器验证。**

## 对应的 iOS API

`UIToolbar.tintColor`。颜色写成字符串，见[颜色](../ui-color.md)。

## 参见

- [`barTintColor`](bartintcolor.md)：条自己的底色
