---
type: reference
native: UIButton.currentImage
---

# `UIButton`：`currentImage` 属性

**`currentImage`** 属性是按钮此刻显示的图标，也就是按当前[状态](../ui-button.md#状态)选出来的那一个。

## 值

[`UIImage`](../ui-image.md)，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 当前状态没有单独设过时，读出的是 `normal` 状态的那一个。
- 没有变化通知。它跟着按钮的[状态](../ui-button.md#状态)变：手指按下和松开（系统派发 `touchdown`、`touchupinside` 这类[控件事件](../ui-control.md#事件)），或者代码改了 `isEnabled`、`isSelected`。状态本身没有变化事件，所以要在这些时机重新读。
- 任何状态都没设过图标时是 `null`。

## 示例

```js
const button = UIButton.buttonWithType('system');
button.setImage(UIImage.systemImageNamed('heart'), { forState: ['normal'] });
console.log(button.currentImage !== null);
```

**结果**：输出 `true`。

## 对应的 iOS API

`UIButton.currentImage`。

## 参见

- [状态](../ui-button.md#状态)：按钮什么时候处于哪个状态
