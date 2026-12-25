---
type: reference
native: "android.widget.TextView#setFallbackLineSpacing"
---

# `TextView`：`isFallbackLineSpacing` 属性

**`isFallbackLineSpacing`** 属性表示用到后备字体的那一行是否按后备字体加高。后备字体是当前的字体里没有某个字时，系统改用来画这个字的字体，比如画表情符号、缅甸文、藏文的字体。这些字往往比拉丁字母高或者往下伸得深。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- `true`：用到后备字体的那一行，上下的范围按后备字体算，相邻两行的字不会叠在一起。
- `false`：每行上下的范围只按当前的字体算。后备字体的字比它高时，可能碰到上一行或下一行的字。
- 文字可能是缅甸文、藏文这类比拉丁字母高得多的语言时，保持 `true`。

### 写错时

不报错。值按真假值转换：`0` 得到 `false`。

## 示例

```js
const caption = new TextView();
caption.text = 'Hello 😀 မင်္ဂလာပါ';
caption.isFallbackLineSpacing = false;
console.log(caption.isFallbackLineSpacing);
```

**结果**：控制台输出 `false`。放进页面后，这一行的高度只按默认字体算，表情符号和缅甸文的字可能伸出这一行的上下。

## 对应的 Android API

`TextView.setFallbackLineSpacing(boolean)` 和 `isFallbackLineSpacing()`。

## 参见

- [`isElegantTextHeight`](iseleganttextheight.md)：给伸得很高的文字留够空间
- [`lineHeight`](lineheight.md)：行高
