---
type: reference
native: "android.widget.ImageView#setColorFilter"
---

# `ImageView`：`colorFilter` 属性

**`colorFilter`** 属性用一种颜色给 `ImageView` 里的图上色：颜色按一种混合模式和图的每个像素混合。常用来把单色图标画成想要的颜色。

## 值

一个对象 `{ color, mode }`，或者 `null`。

**`color`**

字符串，上色用的颜色。写法见[颜色](../colors.md)。必须写。

**`mode`**

字符串，颜色和图怎么混合。可以不写，不写是 `'srcAtop'`。常用的几种：

| 取值 | 效果 |
| --- | --- |
| `'srcAtop'` | 图不透明的地方画成这个颜色，透明的地方还是透明。图的形状不变 |
| `'srcIn'` | 只在图不透明的地方显示这个颜色，透明度按图的透明度 |
| `'multiply'` | 颜色和图的颜色相乘，结果更暗。白色的部分变成这个颜色，黑色的部分还是黑色 |
| `'screen'` | 和 `'multiply'` 相反，结果更亮 |
| `'src'` | 整个图的范围画成这个颜色，不管图本来是什么 |
| `'dst'` | 不上色，只显示图 |

全部取值：`'clear'`、`'src'`、`'dst'`、`'srcOver'`、`'dstOver'`、`'srcIn'`、`'dstIn'`、`'srcOut'`、`'dstOut'`、`'srcAtop'`、`'dstAtop'`、`'xor'`、`'darken'`、`'lighten'`、`'multiply'`、`'screen'`、`'add'`、`'overlay'`。这是 Porter-Duff 的合成模式和几种混合模式：「src」是上色的颜色，「dst」是图。

- 可读：是。读回的是一个冻结的对象，`color` 是写进去的字符串原样，没写 `mode` 时补上 `'srcAtop'`。没改过时每次读到同一个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`，不上色。
- 写 `null` 去掉上色。
- 只作用于 [`drawable`](drawable.md)，不影响视图的背景。
- 同一个动图用在好几个 `ImageView` 上时，每个 `ImageView` 的 `colorFilter` 各管各的。

### 写错时

- `color` 不是合法的颜色：不抛异常，控制台输出一条警告，`colorFilter` 保持原来的值，比如 `[Nacre] colorFilter: "#GGG" is not a valid color, ignored`。
- `mode` 写了不认识的名字：同样输出警告、值不变，警告列出全部可用的名字，比如 `[Nacre] colorFilter.mode has no value "tint"; expected one of: clear / src / dst / srcOver / dstOver / srcIn / dstIn / srcOut / dstOut / srcAtop / dstAtop / xor / darken / lighten / multiply / screen / add / overlay, ignored`。
- 少了 `color`：抛 `TypeError`，`colorFilter: required member color is undefined.`。
- 不是对象也不是 `null`（比如只写一个颜色字符串 `'#ff0000'`）：抛 `TypeError`，`colorFilter: expected an object { color, mode } or null, got "#ff0000"`。
- 抛了之后值不变。`undefined` 等于 `null`。

## 示例

```js
const icon = new ImageView();
icon.colorFilter = { color: '#FF0000' };
console.log(JSON.stringify(icon.colorFilter));
```

**结果**：控制台输出 `{"color":"#FF0000","mode":"srcAtop"}`。放进页面、显示一个图标后，图标不透明的部分画成红色。

```js
const photo = new ImageView();
photo.colorFilter = { color: 'rgba(0, 0, 255, 0.5)', mode: 'multiply' };
photo.colorFilter = null;
console.log(photo.colorFilter);
```

**结果**：控制台输出 `null`。上色去掉了。

## 对应的 Android API

`ImageView.setColorFilter(int color, PorterDuff.Mode mode)`、`setColorFilter(int color)`、`clearColorFilter()` 合成这一个属性。`PorterDuff.Mode.SRC_ATOP` 写成 `'srcAtop'`，其余同理。Java 的一个参数的 `setColorFilter(color)` 对应只写 `color`。

## 参见

- [颜色](../colors.md)：颜色的写法
- [`imageAlpha`](imagealpha.md)：图的不透明度
- [显示图片](../../guides/images.md)
