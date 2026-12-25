---
type: reference
native: "android.widget.TextView#setMaxLines"
---

# `TextView`：`maxLines` 属性

**`maxLines`** 属性是文字最多显示几行。文字排出的行数超过它时，多出来的行不显示。

## 值

整数（0 或更大），或者 `null`。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不限行数。
- 小数向零取整：写 `2.7` 读回 `2`。字符串里的数照常转换：`'3'` 得到 3。
- 多出来的行直接截掉，没有省略号。要在截掉的地方显示 `…`，同时写 [`ellipsize`](ellipsize.md)。
- 实际排出了几行读 [`lineCount`](linecount.md)，不会超过 `maxLines`。
- 写回 `null`，全部的行重新显示。

### 写错时

- 不是有限的数（`'abc'`、`NaN`）：抛 `TypeError`，比如 `maxLines: expected a finite number, got "abc"`。
- 负数：抛 `RangeError`，比如 `maxLines: -1 is negative; expected 0 or more`。
- 抛了之后值不变。`undefined` 等于 `null`。

## 示例

```js
const name = new TextView();
name.text = '一个很长很长、一行肯定放不下的商品名称，后面还有规格说明';
name.maxLines = 1;
name.ellipsize = 'end';
```

**效果**：放进页面后只显示一行，放不下的部分在末尾换成 `…`。

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const summary = new TextView();
  summary.text = '第一行\n第二行\n第三行';
  summary.maxLines = 2;
  summary.addEventListener('layoutchange', () => {
    console.log(summary.lineCount);
  });
  root.addView(summary);
  e.activity.contentView = root;
});
```

**结果**：排版之后控制台输出 `2`。第三行没有显示。

## 对应的 Android API

`TextView.setMaxLines(int)` 和 `getMaxLines()`。Java 用 `Integer.MAX_VALUE` 表示不限，JS 里是 `null`。Java 的 `setLines(n)` 写成 `minLines` 和 `maxLines` 都是 `n`。

## 参见

- [`ellipsize`](ellipsize.md)：放不下时在哪里加省略号
- [`minLines`](minlines.md)：至少占几行的高度
- [`lineCount`](linecount.md)：实际排出了几行
