---
type: reference
native: "android.view.View#setRotation"
---

# `View`：`rotation` 属性

**`rotation`** 属性是视图在屏幕平面里转过的角度，单位是度，正数顺时针，以 [`pivot`](pivot.md) 为中心旋转。

## 值

数，度，可以是小数和负数。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`0`。
- 只改视图画出来的样子，不改排版：父视图和别的子视图的位置不受影响。
- 动画也会改它：[`animate()`](animate.md) 和 [`ObjectAnimator`](../object-animator.md)。视图在页面上时读到的是系统现在的值，动画跑到一半读到的是中间值；视图拿下来时，那一刻的值留在 JS 里。

### 写错时

不是有限的数（`'x'`、`NaN`、`undefined`）：抛 `TypeError`，比如 `rotation: expected a finite number, got "x"`，值不变。字符串里的数照常转换。

## 示例

```js
const arrow = new TextView();
arrow.text = '→';
arrow.rotation = 45;
console.log(arrow.rotation);
```

**结果**：控制台输出 `45`。放进页面后，箭头绕自己的中心顺时针转 45°，指向右下。

```js
const chevron = new TextView();
chevron.text = '›';
let open = false;
chevron.addEventListener('click', () => {
  open = !open;
  chevron.animate({ rotation: open ? 90 : 0 }, { duration: 200 });
});
```

**效果**：每点一下，`chevron` 在 200 毫秒里转到朝下或转回朝右。

## 对应的 Android API

`View.setRotation(float)` 和 `getRotation()`。

## 参见

- [`rotationX`](rotationx.md)、[`rotationY`](rotationy.md)：绕水平轴、竖直轴翻转
- [`pivot`](pivot.md)：旋转的中心
- [单位](../units.md#角度度)
