---
type: reference
native: UIToolbar.barTintColor
---

# `UIToolbar`：`barTintColor` 属性

**`barTintColor`** 属性是工具条自己的底色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 默认值是 `null`，表示用系统的背景。
- 写 `null` 恢复成系统的背景。
- 没有变化事件：改它的只有 App 自己的代码。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const toolbar = new UIToolbar();
toolbar.barTintColor = UIColor.colorWithRed(0.11, { green: 0.11, blue: 0.12, alpha: 1 });
```

**效果**：横条的底色变成深灰。**在 iOS 26 的界面风格下这个属性是否还改变画面，未在模拟器验证。**

## 对应的 iOS API

`UIToolbar.barTintColor`。

## 参见

- [`tintColor`](tintcolor.md)：按钮的颜色
- [`isTranslucent`](istranslucent.md)
