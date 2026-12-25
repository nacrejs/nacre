---
type: reference
native: "android.widget.ImageView#setCropToPadding"
---

# `ImageView`：`cropToPadding` 属性

**`cropToPadding`** 属性表示图是否只画在视图的内边距以内：超出内边距、落进内边距那一圈的部分不显示。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- `true`：图只画在内边距以内。[`scaleType`](scaletype.md) 是 `'centerCrop'`、`'center'` 这类会让图超出的取值时，超出的部分不会画进内边距。
- `false`：图超出内边距时，超出的部分画进内边距，直到视图的边。
- 内边距是 [`View`](../view.md) 的 `paddingTop`、`paddingBottom`、`paddingStart`、`paddingEnd`。

### 写错时

不报错。值按真假值转成布尔：`1` 得到 `true`，`'false'` 也得到 `true`。

## 示例

```js
const framed = new ImageView();
framed.layout = { width: 160, height: 120 };
framed.paddingTop = 8;
framed.paddingBottom = 8;
framed.paddingStart = 8;
framed.paddingEnd = 8;
framed.scaleType = 'centerCrop';
framed.cropToPadding = true;
console.log(framed.cropToPadding);
```

**结果**：控制台输出 `true`。放进页面、写好 `drawable` 后，图铺满内边距以内的 144 × 104 dp，四周 8 dp 的一圈不画图，露出视图的背景。

## 对应的 Android API

`ImageView.setCropToPadding(boolean)` 和 `getCropToPadding()`。

## 参见

- [`scaleType`](scaletype.md)：图怎么放进视图
- [`View`](../view.md)：内边距
