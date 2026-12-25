---
type: reference
native: "android.view.View#setLayoutDirection"
---

# `View`：`layoutDirection` 属性

**`layoutDirection`** 属性表示视图按哪个方向排版：从左往右，还是从右往左。阿拉伯语、希伯来语这类从右往左写的语言，整个界面也从右往左排。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'inherit'` | 和父视图一样。最上层的视图跟着系统语言 |
| `'ltr'` | 从左往右，不管父视图和系统语言 |
| `'rtl'` | 从右往左，不管父视图和系统语言 |
| `'locale'` | 按系统语言：从右往左写的语言是从右往左，其余从左往右。不管父视图 |

- 可读：是。读回的是写进去的名字，`'inherit'`、`'locale'` 也原样读回，不换成算出来的方向。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`'inherit'`。
- 只有 JS 自己会改它，所以没有变化事件。

方向决定这些地方：

- 横排的 [`LinearLayout`](../linear-layout.md) 里子视图的顺序：从右往左时，第一个子视图排在最右边。
- 自己写了 `'ltr'` 的视图不跟父视图的 `'rtl'`；写 `'inherit'` 的跟着父视图。
- start 和 end 是哪一边：[`paddingStart`](paddingstart.md)、[`paddingEnd`](paddingend.md)、[`layout`](layout.md) 里的外边距和 `gravity`。从右往左时 start 是右边。
- [`textAlignment`](textalignment.md) 的 `'viewStart'`、`'viewEnd'`。
- [`isAutoMirrored`](../bitmap-drawable/isautomirrored.md) 是 `true` 的 `Drawable` 左右翻过来画。

一段文字本身从哪边开始排，由 [`textDirection`](textdirection.md) 决定。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] layoutDirection has no value "right"; expected one of: ltr / rtl / inherit / locale, ignored
```

## 示例

```js
const row = new LinearLayout();
const first = new TextView();
first.text = '一';
const second = new TextView();
second.text = '二';
row.addView(first);
row.addView(second);
row.layoutDirection = 'rtl';
console.log(row.layoutDirection);
```

**结果**：控制台输出 `rtl`。`row` 放进页面后，「一」排在最右边，「二」在它的左边。

```js
const page = new LinearLayout();
page.orientation = 'vertical';
page.layoutDirection = 'rtl';
const phone = new LinearLayout();
phone.layoutDirection = 'ltr';
const code = new TextView();
code.text = '+86';
const digits = new TextView();
digits.text = '138 0000 0000';
phone.addView(code);
phone.addView(digits);
page.addView(phone);
```

**效果**：`page` 放进页面后，`phone` 这一行不跟 `page` 的 `'rtl'`，还是从左往右：`+86` 在左边，号码在右边。`page` 里以后加进来、没写过 `layoutDirection` 的横排从右往左排。

## 对应的 Android API

`View.setLayoutDirection(int)`。`View.LAYOUT_DIRECTION_RTL` 写成 `'rtl'`，其余同理。Java 的 `getLayoutDirection()` 读到的是算出来的方向，只有从左往右和从右往左两种；这里读回写进去的值。

## 参见

- [`textDirection`](textdirection.md)：一段文字按哪个方向排
- [`textAlignment`](textalignment.md)：文字在一行里靠哪边
- [单位](../units.md#左右和起止)：start 和 end
- [`BitmapDrawable`：`isAutoMirrored`](../bitmap-drawable/isautomirrored.md)：从右往左时把图翻过来
