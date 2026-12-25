---
type: reference
native: UISlider.currentThumbImage
---

# `UISlider`：`currentThumbImage` 属性

**`currentThumbImage`** 属性是滑块按当前[状态](../ui-control.md#状态)使用的圆钮的图。

## 值

[`UIImage`](../ui-image.md)，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 没有用 [`setThumbImage()`](setthumbimage.md) 换过图时是 `null`，表示使用系统画的样子。
- 设过圆钮的图之后，无论滑块是否在窗口里，在 iOS 27.2 模拟器上读到的 `currentThumbImage` 仍然是 `null`（即使画面上圆钮已显示为设置的图；已实测）。要知道设的是哪张，用 [`thumbImageForState()`](thumbimageforstate.md)。

它跟着状态变化，没有单独的变化通知。

## 示例

```js
const slider = new UISlider();
console.log(slider.currentThumbImage);
```

**结果**：输出 `null`。没有换过圆钮的图。

## 对应的 iOS API

`UISlider.currentThumbImage`。

## 参见

- [`setThumbImage()`](setthumbimage.md)
- [`thumbImageForState()`](thumbimageforstate.md)
