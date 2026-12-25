---
type: reference
native: "android.widget.TextView#setTextScaleX"
---

# `TextView`：`textScaleX` 属性

**`textScaleX`** 属性是把字横向拉伸的倍数：大于 1 把字拉宽，小于 1 把字压窄，字高不变。

## 值

数，倍数，没有单位。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`1`，不拉伸。
- `2` 让每个字宽一倍。视图按内容决定宽度时，视图也跟着宽一倍：在 Pixel 6（Android 17）上，同样是 `'MMMMMMMM'`，写 `2` 的视图排出来的宽度约是写 `1` 的两倍。
- 它改的是字本身的宽度。[`letterSpacing`](letterspacing.md) 加的是字与字之间的距离，字本身不变。
- 字符串里的数照常转换：`'1.5'` 得到 1.5。
- `0` 和负数不报错。

### 写错时

不是有限的数（`'abc'`、`NaN`、`undefined`）：抛 `TypeError`，值不变。比如 `textScaleX: expected a finite number, got "abc"`。

## 示例

```js
const plain = new TextView();
plain.text = 'MMMMMMMM';
const wide = new TextView();
wide.text = 'MMMMMMMM';
wide.textScaleX = 2;

const row = new LinearLayout();
row.addView(plain);
row.addView(wide);
```

**效果**：`row` 放进页面后，`wide` 里的字约是 `plain` 里的两倍宽，`wide` 这个视图也约是 `plain` 的两倍宽。

```js
const compact = new TextView();
compact.text = '2026-12-07 15:30:00';
compact.textScaleX = 0.8;
```

**效果**：放进页面后，字比默认窄，一行占的宽度是原来的约 80%。

## 对应的 Android API

`TextView.setTextScaleX(float)` 和 `getTextScaleX()`。

## 参见

- [`letterSpacing`](letterspacing.md)：字与字之间的距离
- [`textSize`](textsize.md)：字号
- [单位](../units.md#没有单位的数)
