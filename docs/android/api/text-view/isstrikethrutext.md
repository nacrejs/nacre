---
type: reference
native: "android.widget.TextView#setPaintFlags"
---

# `TextView`：`isStrikeThruText` 属性

**`isStrikeThruText`** 属性表示是否在文字中间画一条删除线。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- `true`：每一行文字的中间横穿一条线。
- `false`：没有删除线。
- 可以和 [`isUnderlineText`](isunderlinetext.md) 同时是 `true`。

### 写错时

不报错。值按真假值转换：`0` 得到 `false`，`'yes'` 得到 `true`。

## 示例

```js
const oldPrice = new TextView();
oldPrice.text = '¥ 199';
oldPrice.textColor = '#999999';
oldPrice.isStrikeThruText = true;
console.log(oldPrice.isStrikeThruText);
```

**结果**：控制台输出 `true`。放进页面后，灰色的原价中间有一条删除线。

## 对应的 Android API

`TextView.setPaintFlags(int)` 里的 `Paint.STRIKE_THRU_TEXT_FLAG`。JS 里一个标志是一个布尔属性，不用按位或。

## 参见

- [`isUnderlineText`](isunderlinetext.md)：下划线
- [`textColor`](textcolor.md)：文字的颜色
