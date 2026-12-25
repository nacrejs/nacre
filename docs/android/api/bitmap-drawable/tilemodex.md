---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setTileModeX"
---

# `BitmapDrawable`：`tileModeX` 属性

**`tileModeX`** 属性表示图比画的区域小时，横向是否把图重复铺满、怎么铺。

## 值

下面的字符串之一，或者 `null`：

| 取值 | 效果 |
| --- | --- |
| `null` | 不平铺：图拉伸到画的区域的大小 |
| `'repeat'` | 把图一张接一张地重复铺满 |
| `'mirror'` | 重复铺满，相邻的两张互为镜像 |
| `'clamp'` | 图按本来的大小画一次，左右剩下的地方用图最左边一列和最右边一列的像素填满 |
| `'decal'` | 图按本来的大小画一次，剩下的地方透明。从 Android 12 起才有 |

- 可读：是。
- 可写：是。
- 默认值：`null`。
- 只管横向。纵向看 [`tileModeY`](tilemodey.md)。
- 图按本来的大小平铺：本来的大小由 [`Bitmap`](../bitmap.md) 的 [`density`](../bitmap/density.md) 决定。
- 用在视图的 [`background`](../view/background.md) 上时，画的区域是整个视图。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，`tileModeX` 保持原来的值：

```
[Nacre] tileModeX has no value "tile"; expected one of: clamp / repeat / mirror / decal, ignored
```

在 Android 11 上 `'decal'` 也是不认识的名字：写它同样输出警告、值不变，警告里列出的是 `clamp / repeat / mirror`。

## 示例

```js
const tile = await AImageDecoder.decodeBitmap('images/pattern.png');
const pattern = new BitmapDrawable(tile);
pattern.tileModeX = 'repeat';
pattern.tileModeY = 'repeat';
console.log(pattern.tileModeX);
```

**结果**：控制台输出 `repeat`。`pattern` 写进视图的 `background` 后，图在两个方向上重复铺满整个视图。

## 对应的 Android API

`BitmapDrawable.setTileModeX(Shader.TileMode)` 和 `getTileModeX()`。`Shader.TileMode.REPEAT` 写成 `'repeat'`，其余同理；`null` 和 Java 的 `null` 一样表示不平铺。Java 的 `setTileModeXY(x, y)` 写成分别给 `tileModeX`、`tileModeY` 赋值。

## 参见

- [`tileModeY`](tilemodey.md)：另一个方向
- [`BitmapDrawable`](../bitmap-drawable.md)
