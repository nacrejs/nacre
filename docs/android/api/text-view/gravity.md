---
type: reference
native: "android.widget.TextView#setGravity"
---

# `TextView`：`gravity` 属性

**`gravity`** 属性表示文字在视图里靠哪边放：视图比文字大时，文字贴着哪条边、或者居中。

## 值

字符串数组。每个方向最多一个名字，另外可以加两个裁切的开关：

| 方向 | 名字 | 效果 |
| --- | --- | --- |
| 水平 | `'start'` | 靠起始的一边。从左往右写的语言里是左边 |
| 水平 | `'end'` | 靠结束的一边。从左往右写的语言里是右边 |
| 水平 | `'left'` | 靠左，不随语言方向变 |
| 水平 | `'right'` | 靠右，不随语言方向变 |
| 水平 | `'centerHorizontal'` | 水平居中 |
| 水平 | `'fillHorizontal'` | 水平方向撑满 |
| 竖直 | `'top'` | 靠上 |
| 竖直 | `'bottom'` | 靠下 |
| 竖直 | `'centerVertical'` | 竖直居中 |
| 竖直 | `'fillVertical'` | 竖直方向撑满 |
| 裁切 | `'clipHorizontal'` | 文字超出视图左右两边的部分裁掉 |
| 裁切 | `'clipVertical'` | 文字超出视图上下两边的部分裁掉 |

- 可读：是。读回的是写进去的数组的冻结副本，顺序和写的一样，没写的方向不会补上。
- 可写：是。视图自由时也能写。写进去之后再改原来的数组，属性不变。
- 默认值：`['start', 'top']`。
- 只写了一个方向时，另一个方向是系统的默认：水平靠起始的一边，竖直靠上。
- `[]` 表示两个方向都用系统的默认。
- 多行文字在行内怎么对齐，还受 [`textAlignment`](../view/textalignment.md) 影响。它是默认的 `'gravity'` 时，跟着这里的水平方向。

### 写错时

- 有不认识的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，整个数组都不生效，属性保持原来的值。比如 `[Nacre] gravity has no value "sideways"; expected one of: left / right / centerHorizontal / fillHorizontal / start / end / top / bottom / centerVertical / fillVertical / clipHorizontal / clipVertical, ignored`。
- 同一个方向写了两个名字：同样输出警告、值不变，比如 `[Nacre] gravity: "left" and "right" are both horizontal; give at most one per direction, ignored`。
- 不收 `'center'`、`'fill'`：两个方向都居中写 `['centerHorizontal', 'centerVertical']`。写了也是警告、值不变。
- 不是数组（比如只写 `'top'`）：抛 `TypeError`。

## 示例

```js
const badge = new TextView();
badge.text = '9';
badge.gravity = ['centerHorizontal', 'centerVertical'];
console.log(badge.gravity.join(', '));
```

**结果**：控制台输出 `centerHorizontal, centerVertical`。视图比文字大时，`9` 显示在视图正中。

## 对应的 Android API

`TextView.setGravity(int)` 和 `getGravity()`。`Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM` 写成 `['centerHorizontal', 'bottom']`。Java 的 `Gravity.CENTER` 写成 `['centerHorizontal', 'centerVertical']`。

## 参见

- [`textAlignment`](../view/textalignment.md)：多行文字在行内怎么对齐
- [枚举](../enums.md#可以同时选多个的字符串数组)：数组写法的规则
