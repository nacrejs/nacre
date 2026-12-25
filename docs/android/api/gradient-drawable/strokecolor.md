---
type: reference
native: "android.graphics.drawable.GradientDrawable#setStroke"
---

# `GradientDrawable`：`strokeColor` 属性

**`strokeColor`** 属性是形状边框的颜色。

## 值

[颜色](../colors.md)字符串。

- 可读：是。读回的是写进去的字符串，空格和大小写都不变。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`'#000000'`，黑色。
- [`strokeWidth`](strokewidth.md) 是 0 时没有边框，这个颜色不起作用。

### 写错时

不抛异常。控制台输出一条警告，值不变：

```
[Nacre] strokeColor: "black" is not a valid color, ignored
```

## 示例

```js
const selected = new GradientDrawable();
selected.cornerRadius = 8;
selected.strokeWidth = 2;
selected.strokeColor = '#3366cc';
const option = new TextView();
option.text = '标准配送';
option.background = selected;
console.log(selected.strokeColor);
```

**结果**：控制台输出 `#3366cc`。放进页面后，`option` 四周有一圈 2 dp 的蓝色圆角边框，中间透明。

## 对应的 Android API

`GradientDrawable.setStroke(int width, int color, …)` 的第二个参数。颜色写成 CSS 的字符串，见[颜色](../colors.md)。

## 参见

- [`strokeWidth`](strokewidth.md)：边框的粗细
