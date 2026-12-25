---
type: reference
native: "android.widget.LinearLayout#setGravity"
---

# `LinearLayout`：`gravity` 属性

**`gravity`** 属性决定子视图作为一个整体，在 `LinearLayout` 里靠哪边。比如一行按钮整体靠右、一列文字整体竖直居中。

## 值

一个字符串数组：每个方向最多一个名字，另外可以加两个裁切的开关。

| 方向 | 名字 | 效果 |
| --- | --- | --- |
| 水平 | `'start'` | 靠起始的一边。从左往右写的语言里是左边 |
| 水平 | `'end'` | 靠结束的一边。从左往右写的语言里是右边 |
| 水平 | `'centerHorizontal'` | 水平居中 |
| 水平 | `'fillHorizontal'` | 水平方向撑满 |
| 竖直 | `'top'` | 靠上 |
| 竖直 | `'bottom'` | 靠下 |
| 竖直 | `'centerVertical'` | 竖直居中 |
| 竖直 | `'fillVertical'` | 竖直方向撑满 |
| 裁切 | `'clipHorizontal'` | 超出左右两边的部分裁掉 |
| 裁切 | `'clipVertical'` | 超出上下两边的部分裁掉 |

- 可读：是。读回的是写进去的数组的冻结副本，顺序和写的一样。写进去之后再改原来的数组，`gravity` 不变。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`['start', 'top']`。
- 只写了一个方向时，另一个方向按默认的来：只写 `['centerHorizontal']`，竖直方向靠上。读回来还是 `['centerHorizontal']`。

和子视图自己的 [`layout.gravity`](../view/layout.md#gravity) 的分工：

- 排列方向上（横排的水平方向、竖排的竖直方向），子视图挨着排，只能整体挪，由这个 `gravity` 定。实测：240 dp 宽的横排里只有一个 48 dp 宽的子视图，写 `['end']`，子视图排到最右边。
- 另一个方向上，子视图写了 `layout.gravity` 的听它自己的，没写的跟着这个 `gravity`。
- 排列方向上分剩余空间用 `weight` 时，没有剩余空间，这个方向的 `gravity` 看不出效果。

写错时（这一次赋值整个不生效，值不变）：

- 不认识的名字（包括 `'left'`、`'right'`、`'center'`），输出一条警告：`[Nacre] gravity has no value "left"; expected one of: centerHorizontal / fillHorizontal / start / end / top / bottom / centerVertical / fillVertical / clipHorizontal / clipVertical, ignored`。
- 同一个方向写了两个名字，输出一条警告：`[Nacre] gravity: "top" and "bottom" are both vertical; give at most one per direction, ignored`。
- 不是数组（比如只写 `'top'`）抛 `TypeError`：`gravity: expected an array of names, got "top"`。

## 示例

```js
const actions = new LinearLayout();
actions.gravity = ['end', 'centerVertical'];
actions.layout = { width: 'matchParent', height: 56 };
const cancel = new TextView();
const ok = new TextView();
cancel.text = '取消';
ok.text = '确定';
actions.addView(cancel);
actions.addView(ok);
console.log(actions.gravity.join(','));
```

**效果**：控制台输出 `end,centerVertical`。`actions` 放进页面后，「取消」「确定」两个字挨着排在右边，在 56 dp 高的一行里竖直居中。

```js
const bar = new LinearLayout();
try {
  // @ts-expect-error 类型检查要求写数组
  bar.gravity = 'end';
} catch (err) {
  console.log(err instanceof TypeError, bar.gravity.join(','));
}
```

**结果**：控制台输出 `true start,top`：只写一个字符串抛 `TypeError`，值还是默认的。

## 对应的 Android API

`LinearLayout.setGravity(int)` 和 `getGravity()`。Java 的位掩码 `Gravity.END | Gravity.CENTER_VERTICAL` 在这里写成数组 `['end', 'centerVertical']`。水平方向只有跟着书写方向的 `'start'`、`'end'`，没有 `Gravity.LEFT`、`Gravity.RIGHT`；两个方向合起来的 `Gravity.CENTER` 写成 `['centerHorizontal', 'centerVertical']`。Java 读回来的是补全了另一个方向的值；这里读回写进去的。

## 参见

- [`View`：`layout`](../view/layout.md#gravity)：子视图自己靠哪边
- [`orientation`](orientation.md)：排成一行还是一列
- [`FrameLayout`](../frame-layout.md)：没有整体的 `gravity`，每个子视图各自定
