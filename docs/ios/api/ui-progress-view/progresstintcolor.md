---
type: reference
native: UIProgressView.progressTintColor
---

# `UIProgressView`：`progressTintColor` 属性

**`progressTintColor`** 属性是进度条填满的那一段的颜色。

## 值

[`UIColor`](../ui-color.md) 对象，或者 `null`。

- 可读，可写。
- 默认值是 `null`：没有单独设，用系统默认的颜色。
- 写入时只接受 `UIColor` 对象或 `null`；读出来是 `UIColor` 对象或 `null`。
- 写 `null` 恢复系统默认的颜色。
- 和 [`progressImage`](progressimage.md) 二选一：写入一个颜色时，`progressImage` 变成 `null`。把颜色写成 `null` 不影响图片，见[颜色和图片二选一](../ui-progress-view.md#颜色和图片二选一)。
- 颜色在屏幕上的样子**未在模拟器验证**。
- 没有变化事件。只有 App 自己的代码会改它。

### 写错时

写入非 `UIColor`（且非 `null`）：抛 `TypeError`，见[颜色](../ui-color.md#类型校验)。

## 示例

```js
const bar = new UIProgressView();
bar.progressTintColor = UIColor.systemGreenColor;
console.log(bar.progressTintColor === UIColor.systemGreenColor);
```

**结果**：输出 `true`。进度条填满的那一段变成这个颜色。

## 对应的 iOS API

`UIProgressView.progressTintColor`。

## 参见

- [`progressImage`](progressimage.md)：用图片代替颜色
- [颜色](../ui-color.md)：可用颜色与类型校验
