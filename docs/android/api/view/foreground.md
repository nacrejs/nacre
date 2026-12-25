---
type: reference
native: "android.view.View#setForeground"
---

# `View`：`foreground` 属性

**`foreground`** 属性是画在视图内容上面的 [`Drawable`](../drawable.md)：盖在文字、图片和子视图之上，比如一层半透明的遮罩，或者按下时的水波。

## 值

一个 `Drawable`，或者 `null`。

- 可读：是。读回的是写进去的那个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`，没有前景。
- 前景铺满视图的整个范围。同一个 `Drawable` 可以同时用在几个视图上，改了它的属性，每个视图都跟着变。

### 写错时

不是 `Drawable` 也不是 `null` 时抛 `TypeError`，值不变，比如 `foreground: expected a Drawable, got Object`。`undefined` 得到 `null`。

## 示例

```js
const photo = new ImageView();
photo.foreground = new ColorDrawable('#00000040');
console.log(photo.foreground instanceof ColorDrawable);
```

**结果**：控制台输出 `true`。放进页面后，图片上盖着一层 25% 不透明的黑色，看起来变暗了。

```js
const row = new TextView();
row.text = '设置';
row.foreground = new RippleDrawable('#00000020');
row.addEventListener('click', () => {
  console.log('点了设置');
});
```

**效果**：放进页面后，按下 `row` 时，文字上面出现灰色的水波。

## 对应的 Android API

`View.setForeground(Drawable)` 和 `getForeground()`。

## 参见

- [`background`](background.md)：画在内容后面的 `Drawable`
- [`RippleDrawable`](../ripple-drawable.md)：按下时的水波
