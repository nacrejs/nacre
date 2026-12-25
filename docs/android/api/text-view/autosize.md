---
type: reference
native: "android.widget.TextView#setAutoSizeTextTypeUniformWithConfiguration"
---

# `TextView`：`autoSize` 属性

**`autoSize`** 属性让文字放不下时自动缩小字号：从给定的一组字号里，挑放得下的最大的那个来画。

## 值

下面三种之一：

| 写法 | 效果 |
| --- | --- |
| `null` | 不自动缩放，字号就是 [`textSize`](textsize.md) |
| `{ min, max, step }` | 从 `min` 到 `max`、每隔 `step` 一档的字号里挑，单位都是 dp |
| `{ sizes }` | 从数组 `sizes` 列出的几个字号里挑，单位是 dp |

- 可读：是。读回的是一份冻结的副本，只有写的那几项，`sizes` 数组也是冻结的。写进去之后再改原来的对象，属性不变。
- 可写：是。视图自由时也能写。
- 默认值：`null`。
- `min` 大于 0，`max` 大于 `min`，`step` 大于 0。三项都要写。
- `sizes` 至少有一个字号，每个都大于 0。
- 不是 `null` 时，`textSize` 不起作用，字号由它决定。`textSize` 读回的还是写进去的数，这期间也能写，写的值记着。
- 写回 `null`，字号回到 `textSize`，包括开着时写进去的值。
- 实际画字用的字号读 [`resolvedTextSize`](resolvedtextsize.md)。字号换成屏幕像素时取整，读到的数和给的字号可能差零点几 dp。
- 跟着 [`fontScaling`](fontscaling.md)：它是 `true`（默认）时，这些字号跟着系统的字体大小放大；是 `false` 时是固定的 dp。

### 什么时候算放不下

按视图的大小算。常用的写法是 [`maxLines`](maxlines.md) 写 `1`、宽度跟着父视图：一行放不下时缩小，放得下时用最大的字号。在 Pixel 6（Android 17）上，一句一行放不下的长英文从 40 dp 缩到了 11.8 dp。

### 写错时

写错时抛异常，值不变。

**`TypeError`**

- 不是对象也不是 `null`：`autoSize: expected null, { min, max, step } or { sizes }, got "uniform"`。
- 少了一项：`autoSize: required member step is missing; expected { min, max, step } or { sizes }`。写空对象 `{}` 时报的是 `min`。
- 同时写了 `sizes` 和 `min`、`max`、`step`：`autoSize: give either sizes or min, max and step, not both`。
- 某一项不是有限的数：`autoSize.min: expected a finite number, got "abc"`。
- `sizes` 不是数组：`autoSize.sizes: expected an array of numbers, got 12`。

**`RangeError`**

- `min` 不大于 0：`autoSize.min: 0 is not greater than 0`。
- `max` 不大于 `min`：`autoSize.max: 8 is not greater than min (40)`。
- `step` 不大于 0：`autoSize.step: 0 is not greater than 0`。
- `sizes` 是空数组：`autoSize.sizes: expected at least one size`。
- `sizes` 里有不大于 0 的数：`autoSize.sizes: -1 is not greater than 0`。

## 示例

```js
const amount = new TextView();
amount.text = '¥ 12,345,678.90';
amount.maxLines = 1;
amount.layout = { width: 'matchParent' };
amount.autoSize = { min: 12, max: 40, step: 1 };
```

**效果**：放进页面后，`amount` 在一行里放得下时用 40 dp，放不下时一档一档往下缩，最小 12 dp。

```js
const badge = new TextView();
badge.text = '99+';
badge.maxLines = 1;
badge.autoSize = { sizes: [12, 16, 20] };
const size = badge.autoSize;
if (size !== null && 'sizes' in size) console.log(size.sizes.join(', '));
```

**结果**：控制台输出 `12, 16, 20`。放进页面后，字号只会是这三个之一。

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const line = new TextView();
  line.text = 'autosize autosize autosize autosize autosize autosize autosize autosize';
  line.maxLines = 1;
  line.textSize = 40;
  line.autoSize = { min: 6, max: 40, step: 1 };
  root.addView(line);
  e.activity.contentView = root;

  setTimeout(() => {
    console.log(line.textSize, line.resolvedTextSize);
    line.textSize = 30;
    line.autoSize = null;
    setTimeout(() => {
      console.log(line.resolvedTextSize);
    }, 500);
  }, 500);
});
```

**结果**：先输出 `40` 和一个比 40 小的数，那是缩过的字号；再输出 `30`：关掉之后用的是开着时写进去的 `textSize`。

## 对应的 Android API

`TextView.setAutoSizeTextTypeUniformWithConfiguration(min, max, step, unit)`、`setAutoSizeTextTypeUniformWithPresetSizes(sizes, unit)` 和 `setAutoSizeTextTypeWithDefaults(AUTO_SIZE_TEXT_TYPE_NONE)`。Java 的几个设置方法和读取方法在 JS 里合成这一个属性；单位是 dp，`fontScaling` 是 `true` 时相当于用 `COMPLEX_UNIT_SP`。Java 在开着自动缩放时忽略 `setTextSize()`，关掉后字号停在缩过的那个；Nacre 里关掉后回到 `textSize`。

## 参见

- [`textSize`](textsize.md)：不自动缩放时的字号
- [`resolvedTextSize`](resolvedtextsize.md)：实际画字用的字号
- [`maxLines`](maxlines.md)：限制行数
- [显示文字](../../guides/text.md)
