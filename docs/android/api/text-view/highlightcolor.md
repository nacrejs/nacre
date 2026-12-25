---
type: reference
native: "android.widget.TextView#setHighlightColor"
---

# `TextView`：`highlightColor` 属性

**`highlightColor`** 属性是选中的文字底下的颜色。用户在能选中的文字（[`isTextSelectable`](istextselectable.md) 是 `true`）或[输入框](../edit-text.md)里选中一段文字时，那段文字的背后涂上这个颜色。

## 值

[颜色](../colors.md)字符串。

- 可读：是。读回的是写进去的字符串，大小写和空格都不变。
- 可写：是。视图自由时也能写。
- 默认值：`'#00857766'`，不透明度 40% 的青绿色。
- 用半透明的颜色，选中的文字透过它还看得清。
- 颜色是固定的值，不随系统的深色模式变化。

### 写错时

不是合法的颜色：不抛异常，控制台输出一条警告，值不变。比如：

```
[Nacre] highlightColor: "#GGG" is not a valid color, ignored
```

## 示例

```js
const orderNo = new TextView();
orderNo.text = '订单号 2026120500123';
orderNo.isTextSelectable = true;
orderNo.highlightColor = 'rgba(51, 102, 204, 0.3)';
console.log(orderNo.highlightColor);
```

**结果**：控制台输出 `rgba(51, 102, 204, 0.3)`。放进页面后，用户长按选中的那段文字背后是半透明的蓝色。

## 对应的 Android API

`TextView.setHighlightColor(int)` 和 `getHighlightColor()`。JS 里颜色是字符串，读回写进去的那个字符串，不是 Java 的整数。

## 参见

- [`isTextSelectable`](istextselectable.md)：让用户能选中文字
- [`textColor`](textcolor.md)：文字的颜色
- [颜色](../colors.md)：颜色的写法
