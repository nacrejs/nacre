---
type: reference
native: "android.view.View#setTextAlignment"
---

# `View`：`textAlignment` 属性

**`textAlignment`** 属性表示文字在一行里水平方向怎么对齐：靠起始的一边、靠结束的一边，还是居中。它对 [`TextView`](../text-view.md) 和它的子类（比如 [`EditText`](../edit-text.md)）里的文字起作用；写在容器上时，影响写了 `'inherit'` 的子视图。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'gravity'` | 跟着 `TextView` 的 [`gravity`](../text-view/gravity.md) 的水平方向 |
| `'inherit'` | 和父视图的 `textAlignment` 一样 |
| `'textStart'` | 靠这段文字的起始一边。中文、英文这类从左往右写的文字靠左，阿拉伯文、希伯来文这类从右往左写的文字靠右 |
| `'textEnd'` | 靠这段文字的结束一边，和 `'textStart'` 相反 |
| `'center'` | 居中 |
| `'viewStart'` | 靠视图的起始一边：系统语言从左往右写时靠左，从右往左写时靠右，和文字本身是什么语言无关 |
| `'viewEnd'` | 靠视图的结束一边，和 `'viewStart'` 相反 |

- 可读：是。读回的是写进去的名字，`'inherit'` 也原样读回。
- 可写：是。视图自由时也能写。
- 默认值：`'gravity'`。所有视图都是，包括 `View`、`LinearLayout` 这类不显示文字的视图。
- 默认值不是 `'inherit'`，所以给容器写 `textAlignment` 不会影响没写过的子视图。要让子视图跟着容器，子视图写 `'inherit'`。
- 竖直方向的位置还是 `gravity` 定的。
- App 不需要另外设置。系统语言是阿拉伯语、希伯来语这类从右往左写的语言时，「起始的一边」是右边。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，值不变。比如：

```
[Nacre] textAlignment has no value "justify"; expected one of: inherit / gravity / textStart / textEnd / center / viewStart / viewEnd, ignored
```

## 示例

```js
const title = new TextView();
title.text = '居中的标题';
title.layout = { width: 'matchParent' };
title.textAlignment = 'center';
console.log(title.textAlignment);
```

**结果**：控制台输出 `center`。放进页面后，`title` 撑满父视图的宽度，文字在里面水平居中。

```js
const form = new LinearLayout();
form.orientation = 'vertical';
form.textAlignment = 'viewEnd';
const amount = new TextView();
amount.text = '¥ 1,280.00';
amount.layout = { width: 'matchParent' };
amount.textAlignment = 'inherit';
form.addView(amount);
console.log(amount.textAlignment);
```

**结果**：控制台输出 `inherit`。放进页面后，`amount` 跟着 `form` 靠视图结束的一边：中文系统里靠右。

## 对应的 Android API

`View.setTextAlignment(int)` 和 `getTextAlignment()`。`View.TEXT_ALIGNMENT_VIEW_START` 写成 `'viewStart'`，其余同理。

## 参见

- [`TextView`：`gravity`](../text-view/gravity.md)：文字在视图里靠哪边，`'gravity'` 时由它决定水平方向
- [枚举](../enums.md)：字符串取值和写错时的处理
- [单位](../units.md#左右和起止)：start 和 end 在从右往左的语言里怎么换
