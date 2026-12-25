---
type: reference
native: "android.widget.TextView#setLetterSpacing"
---

# `TextView`：`letterSpacing` 属性

**`letterSpacing`** 属性是字与字之间额外加的距离，单位是 em，也就是字号的倍数。

## 值

数，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`，字与字之间不加距离。
- 正数让字分开：`0.1` 在每两个字之间多出字号的十分之一，16 dp 的字多出 1.6 dp。
- 负数让字靠紧。
- 单位是字号的倍数，所以改了 [`textSize`](textsize.md)、或者系统的字体大小变了，字间距跟着按比例变，不需要重写。

### 写错时

不是有限的数（`'abc'`、`NaN`、`undefined`）：抛 `TypeError`，值不变。比如 `letterSpacing: expected a finite number, got "abc"`。字符串里的数照常转换：`'0.1'` 得到 0.1。

## 示例

```js
const heading = new TextView();
heading.text = 'NACRE';
heading.textSize = 20;
heading.letterSpacing = 0.2;
console.log(heading.letterSpacing);
```

**结果**：控制台输出 `0.2`。放进页面后，字母之间各多出 4 dp，整行比不加字间距时宽。

```js
const dense = new TextView();
dense.text = '紧凑的标题';
dense.letterSpacing = -0.05;
```

**效果**：放进页面后，字与字靠得更近。

## 对应的 Android API

`TextView.setLetterSpacing(float)` 和 `getLetterSpacing()`。单位一样是 em。

## 参见

- [`textSize`](textsize.md)：字号，字间距按它的倍数算
- [`lineHeight`](lineheight.md)：行与行之间的距离
- [单位](../units.md#没有单位的数)
