---
type: reference
native: UITextView.inputView
---

# `UITextView`：`inputView` 属性

**`inputView`** 属性是多行输入开始输入时代替系统键盘弹出的视图。

## 值

[`UIView`](../ui-view.md)，或者 `null`。

- 可读，可写。
- `null` 表示用系统键盘。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const input = new UITextView();
const pad = new UIView();
pad.frame = new CGRect(0, 0, 0, 260);
input.inputView = pad;
```

**效果**：点多行输入时，屏幕底部弹出的是这个 260 pt 高的视图，不是系统键盘。

## 对应的 iOS API

`UITextView.inputView`。

## 参见

- [`inputAccessoryView`](inputaccessoryview.md)
