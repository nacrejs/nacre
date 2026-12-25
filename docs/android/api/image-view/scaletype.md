---
type: reference
native: "android.widget.ImageView#setScaleType"
---

# `ImageView`：`scaleType` 属性

**`scaleType`** 属性表示图和视图的宽高比不一样时，图怎么缩放、在视图里靠哪边放。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'fitCenter'` | 保持宽高比，缩放到整张图正好放进视图，居中。视图有一个方向会留空 |
| `'fitStart'` | 和 `'fitCenter'` 一样缩放，靠视图的左边和上边 |
| `'fitEnd'` | 和 `'fitCenter'` 一样缩放，靠视图的右边和下边 |
| `'fitXY'` | 宽和高分别缩放到正好等于视图，不保持宽高比，图会变形 |
| `'centerCrop'` | 保持宽高比，缩放到铺满整个视图，居中。图有一个方向超出视图，超出的部分不显示 |
| `'centerInside'` | 保持宽高比，居中。图比视图大时缩小到正好放进视图；图比视图小时不放大 |
| `'center'` | 不缩放，按图本来的大小居中。超出视图的部分不显示 |
| `'matrix'` | 不缩放，按图本来的大小画在视图的左上角 |

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`'fitCenter'`。
- 「图本来的大小」由图的像素数和 [`Bitmap`](../bitmap.md) 的 [`density`](../bitmap/density.md) 决定。
- 写 [`adjustViewBounds`](adjustviewbounds.md) 不改变 `scaleType`：读回的还是写进去的值。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，列出全部可用的名字，`scaleType` 保持原来的值：

```
[Nacre] scaleType has no value "cover"; expected one of: matrix / fitXY / fitStart / fitCenter / fitEnd / center / centerCrop / centerInside, ignored
```

## 示例

```js
const avatar = new ImageView();
avatar.layout = { width: 48, height: 48 };
avatar.scaleType = 'centerCrop';
console.log(avatar.scaleType);
```

**结果**：控制台输出 `centerCrop`。放进页面、写好 `drawable` 后，不管头像原来是横的还是竖的，都铺满 48 × 48 dp 的视图，多出的部分裁掉。

```js
const preview = new ImageView();
preview.layout = { width: 'matchParent', height: 240 };
preview.scaleType = 'fitCenter';
```

**效果**：放进页面、写好 `drawable` 后，整张图都看得到，宽高比不变；图比视图扁时上下留空，比视图窄时左右留空。

## 对应的 Android API

`ImageView.setScaleType(ImageView.ScaleType)` 和 `getScaleType()`。`ImageView.ScaleType.CENTER_CROP` 写成 `'centerCrop'`，其余同理。Java 的 `setAdjustViewBounds(true)` 会把 `scaleType` 改成 `FIT_CENTER`，JS 里不会。

## 参见

- [`adjustViewBounds`](adjustviewbounds.md)：让视图的大小按图的比例走
- [`cropToPadding`](croptopadding.md)：图只画在内边距以内
- [枚举](../enums.md)
- [显示图片](../../guides/images.md)
