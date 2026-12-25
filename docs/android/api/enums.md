---
type: concept
---

# 枚举

**枚举**表示只能从一组固定取值里选一个的值，比如 `LinearLayout` 的方向只能是横排或竖排。Java 用整数常量表示这类值（`LinearLayout.VERTICAL`），Nacre 里写成字符串（`'vertical'`）。

```js
const column = new LinearLayout();
column.orientation = 'vertical';
console.log(column.orientation);
```

**结果**：控制台输出 `vertical`。

每个枚举属性和参数有哪些取值、各是什么效果，写在它自己的成员页上。这一页讲所有枚举共同的规则。

## 取值的名字

取值的名字由 Java 的常量名得来：去掉表示类别的前缀，剩下的单词连起来，首字母小写。

| Java 的常量 | JS 的取值 |
| --- | --- |
| `LinearLayout.VERTICAL` | `'vertical'` |
| `View.TEXT_ALIGNMENT_VIEW_START` | `'viewStart'` |
| `ImageView.ScaleType.FIT_CENTER` | `'fitCenter'` |
| `ViewGroup.LayoutParams.WRAP_CONTENT` | `'wrapContent'` |
| `TextUtils.TruncateAt.END` | `'end'` |

名字区分大小写。`'Vertical'`、`'VERTICAL'` 都是写错。

## 写错了会怎样

写错的处理方式看值写在哪里。

### 属性：输出警告，值不变

给枚举属性写了不认识的名字，不抛异常。控制台输出一条警告，列出全部可用的名字，属性保持原来的值：

```js
const column = new LinearLayout();
column.orientation = 'vertical';
// @ts-expect-error 拼错的方向
column.orientation = 'diagonal';
console.log(column.orientation);
```

**结果**

- 控制台先输出警告：`[Nacre] orientation has no value "diagonal"; expected one of: horizontal / vertical, ignored`。
- 再输出 `vertical`。

视图自由时写错，同样当场输出警告，不用等放进页面。

### 方法参数、options、构造参数：抛 `TypeError`

方法的参数、options 对象的成员、构造函数的参数里写了不认识的名字，抛 `TypeError`，报错里列出全部可用的名字。返回 `Promise` 的方法，`Promise` 以这个 `TypeError` 被拒绝：

```js
try {
  // @ts-expect-error 拼错的分配方式
  await AImageDecoder.decodeBitmap('images/logo.png', { allocator: 'gpu' });
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `TypeError: allocator has no value "gpu"; expected one of: default / software / sharedMemory / hardware`。

### 为什么分两种

属性常常在一大段配置里一起写，一个拼错的名字只影响这一项，其余照常生效，界面还能看。方法参数写错时，这次调用做不成，抛出来让调用方知道。

## 在写代码时就发现错误

装上 `@nacrejs/types` 之后，每个枚举都是一个字符串的联合类型，编辑器会列出可选的名字，写错时在那一行报错：

```js
const label = new TextView();
label.textAlignment = 'center';
```

**效果**：在编辑器里输入 `label.textAlignment = '` 时，提示列出 `'inherit'`、`'gravity'`、`'textStart'`、`'textEnd'`、`'center'`、`'viewStart'`、`'viewEnd'`。

## 可以同时选多个的：字符串数组

Java 里用 `|` 组合的几个标志，写成字符串数组：

```js
const label = new TextView();
label.gravity = ['centerHorizontal', 'bottom'];
console.log(label.gravity.join(', '));
```

**结果**：控制台输出 `centerHorizontal, bottom`。文字在视图里水平居中、贴着底边。

- 读回的是写进去的数组的冻结副本，顺序和写的一样。写进去之后再改原来的数组，属性不变。
- 空数组表示一个都不选。
- 数组里有一个不认识的名字，整次赋值都不生效，输出一条警告。
- 不是数组的值（比如只写一个字符串 `'bottom'`）抛 `TypeError`。

## 「没有」写成 `null`

Java 用一个特殊的常量表示「不设」的，JS 里写 `null`。比如文字放不下时不显示省略号，[`ellipsize`](text-view/ellipsize.md) 写 `null`，不是某个叫 `'none'` 的名字。可以写 `null` 的属性在成员页上写明。

## 与 Android 原生写法的对照

| Java | JS |
| --- | --- |
| `layout.setOrientation(LinearLayout.VERTICAL)` | `layout.orientation = 'vertical'` |
| `tv.setGravity(Gravity.CENTER_HORIZONTAL \| Gravity.BOTTOM)` | `tv.gravity = ['centerHorizontal', 'bottom']` |
| `tv.setEllipsize(TextUtils.TruncateAt.END)` | `tv.ellipsize = 'end'` |
| `tv.setEllipsize(null)` | `tv.ellipsize = null` |
| `layout.getOrientation() == LinearLayout.VERTICAL` | `layout.orientation === 'vertical'` |

## 参见

- [运行时怎么工作](how-it-works.md#写错了会怎样)：别的写错情况
- [原生类](native-classes.md)：类名和成员名怎么来的
