---
type: reference
native: "android.view.View#setTextDirection"
---

# `View`：`textDirection` 属性

**`textDirection`** 属性表示视图里的一段文字按哪个方向排：从左往右，还是从右往左。方向决定一行从哪边开始，也决定中文、英文和阿拉伯文这类从右往左写的文字混在一起时，词和标点的先后。它对 [`TextView`](../text-view.md) 和它的子类（比如 [`EditText`](../edit-text.md)）里的文字起作用；写在容器上时，里面写了 `'inherit'` 的视图跟着它。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'inherit'` | 和父视图一样。一直往上都是 `'inherit'` 时，按 `'firstStrong'` 排 |
| `'firstStrong'` | 看第一个有方向的字：是阿拉伯文、希伯来文这类从右往左写的字母，整段从右往左；是中文、英文这类，从左往右。一个有方向的字都没有时（比如只有数字和标点），跟着视图的 [`layoutDirection`](layoutdirection.md) |
| `'anyRtl'` | 只要有一个从右往左写的字母，整段从右往左；否则有从左往右的字时从左往右；两种都没有时，跟着视图的 `layoutDirection` |
| `'ltr'` | 从左往右 |
| `'rtl'` | 从右往左 |
| `'locale'` | 按系统语言的方向 |
| `'firstStrongLtr'` | 和 `'firstStrong'` 一样，只是一个有方向的字都没有时从左往右 |
| `'firstStrongRtl'` | 和 `'firstStrong'` 一样，只是一个有方向的字都没有时从右往左 |

- 可读：是。读回的是写进去的名字，`'inherit'` 也原样读回。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`'inherit'`。`View` 和 `TextView` 都是。
- 只有 JS 自己会改它，所以没有变化事件。
- [`textAlignment`](textalignment.md) 是 `'textStart'`、`'textEnd'` 时，起始的一边按这里的方向算。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] textDirection has no value "auto"; expected one of: inherit / firstStrong / anyRtl / ltr / rtl / locale / firstStrongLtr / firstStrongRtl, ignored
```

## 示例

```js
const phone = new EditText();
phone.textDirection = 'ltr';
console.log(phone.textDirection);
```

**结果**：控制台输出 `ltr`。系统语言是阿拉伯语时，输入的电话号码也从左往右排。

```js
const quote = new TextView();
quote.text = 'Hello!';
quote.textDirection = 'rtl';
```

**效果**：放进页面后，这一段从右往左排，感叹号显示在 `Hello` 的左边。

## 对应的 Android API

`View.setTextDirection(int)`。`View.TEXT_DIRECTION_FIRST_STRONG` 写成 `'firstStrong'`，其余同理。Java 的 `getTextDirection()` 读到的是算出来的方向，读不到 `'inherit'`；这里读回写进去的值。

## 参见

- [`layoutDirection`](layoutdirection.md)：视图按哪个方向排版
- [`textAlignment`](textalignment.md)：文字在一行里靠哪边
- [`TextView`](../text-view.md)
