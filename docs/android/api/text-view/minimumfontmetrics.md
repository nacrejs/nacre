---
type: reference
native: "android.widget.TextView#setMinimumFontMetrics"
---

# `TextView`：`minimumFontMetrics` 属性

**`minimumFontMetrics`** 属性是每行至少要有的高度，用一组字体度量表示。字体度量是一组从基线量起的距离。基线是一行字底下对齐的那条线：拉丁字母坐在它上面，`g`、`p` 这些字母往下伸过它。

> **注意**：从 Android 15 起才有这个属性。Android 11 到 14 上视图没有它，`'minimumFontMetrics' in label` 是 `false`，给它赋值不报错，也不起作用。用之前先判断。

## 值

一个对象 `{ ascent, descent, top, bottom, leading }`，或者 `null`。五个字段都必须写，都是数，单位是 [dp](../units.md)，从基线量起，往上是负数，往下是正数：

| 字段 | 含义 |
| --- | --- |
| `ascent` | 基线往上到一般的字的顶端，负数 |
| `descent` | 基线往下到一般的字的底端，正数 |
| `top` | 基线往上到字体里最高的字形的顶端，负数 |
| `bottom` | 基线往下到字体里最低的字形的底端，正数 |
| `leading` | 行与行之间建议另加的距离 |

- 可读：是。读回的是一份冻结的副本，只有这五个字段。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不自己给下限。这时 [`isLocalePreferredLineHeightForMinimumUsed`](islocalepreferredlineheightforminimumused.md) 是 `true`，每行至少有文字的语言通常需要的高度；是 `false`，没有下限。
- 写了它（不是 `null`）时，每行在基线上面至少留 `ascent` 那么高，下面至少留 `descent` 那么深，不管这一行实际是什么字；`isLocalePreferredLineHeightForMinimumUsed` 不起作用。这一行的字比它高时，按字的算。
- 字段里的数照常转换：`'4'` 得到 4。多余的字段被忽略，读回时没有。
- 它是固定的 dp，不跟着系统的字体大小设置变。放进页面时按页面的密度换成像素，用户改了显示大小时运行时重新换算。

### 写错时

- 不是对象也不是 `null`：抛 `TypeError`，比如 `minimumFontMetrics: expected an object { ascent, descent, top, bottom, leading } or null, got 5`。
- 少了一个字段：抛 `TypeError`，比如 `minimumFontMetrics: leading is required`。
- 有一个字段不是有限的数：抛 `TypeError`，比如 `minimumFontMetrics.ascent: expected a finite number, got NaN`。
- 抛了之后值不变。`undefined` 等于 `null`。

## 示例

```js
const cell = new TextView();
cell.text = 'Price';
cell.textSize = 14;
if ('minimumFontMetrics' in cell) {
  cell.minimumFontMetrics = { ascent: -12, descent: 4, top: -14, bottom: 5, leading: 0 };
  console.log(JSON.stringify(cell.minimumFontMetrics));
}
```

**结果**：Android 15 起控制台输出 `{"ascent":-12,"descent":4,"top":-14,"bottom":5,"leading":0}`，更老的系统上什么都不输出。放进页面后，这一行在基线上面至少留 12 dp，下面至少留 4 dp。

## 对应的 Android API

`TextView.setMinimumFontMetrics(Paint.FontMetrics)` 和 `getMinimumFontMetrics()`（Android 15 起）。`Paint.FontMetrics` 的五个字段写成一个普通的对象，单位是 dp，不是像素。

## 参见

- [`isLocalePreferredLineHeightForMinimumUsed`](islocalepreferredlineheightforminimumused.md)：按语言通常需要的行高留下限
- [`lineHeight`](lineheight.md)：行高
- [单位](../units.md)
