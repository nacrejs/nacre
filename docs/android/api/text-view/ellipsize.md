---
type: reference
native: "android.widget.TextView#setEllipsize"
---

# `TextView`：`ellipsize` 属性

**`ellipsize`** 属性表示文字放不下时，在哪里用省略号 `…` 代替放不下的部分。

## 值

下面的字符串之一，或者 `null`：

| 取值 | 效果 |
| --- | --- |
| `'end'` | 省略号放在末尾，保留开头 |
| `'start'` | 省略号放在开头，保留末尾 |
| `'middle'` | 省略号放在中间，保留开头和末尾 |
| `'marquee'` | 不加省略号，文字在一行里来回滚动 |
| `null` | 不加省略号，放不下的部分直接截掉 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`null`。
- 文字只有在行数受限时才会放不下：配合 [`maxLines`](maxlines.md) 用。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，`ellipsize` 保持原来的值。

## 示例

```js
const name = new TextView();
name.text = '一个很长很长、一行肯定放不下的商品名称，后面还有规格说明';
name.maxLines = 1;
name.ellipsize = 'end';
```

**效果**：放进页面后只显示一行，末尾是 `…`。

```js
const path = new TextView();
path.text = '/storage/emulated/0/Download/reports/2026/annual-summary.pdf';
path.maxLines = 1;
path.ellipsize = 'middle';
```

**效果**：只显示一行，中间的部分换成 `…`，开头的目录和末尾的文件名都看得到。

## 对应的 Android API

`TextView.setEllipsize(TextUtils.TruncateAt)` 和 `getEllipsize()`。`TextUtils.TruncateAt.END` 写成 `'end'`，其余同理；`setEllipsize(null)` 写成 `null`。

## 参见

- [`maxLines`](maxlines.md)：最多显示几行
- [`lineCount`](linecount.md)：实际排出了几行
