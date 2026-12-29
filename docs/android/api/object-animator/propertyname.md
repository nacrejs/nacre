---
type: reference
native: "android.animation.ObjectAnimator#setPropertyName"
---

# `ObjectAnimator`：`propertyName` 属性

**`propertyName`** 属性是动画要改的目标视图的属性的名字。

## 值

下面的字符串之一：

| 取值 | 改的是 | 单位 |
| --- | --- | --- |
| `'alpha'` | [`alpha`](../view.md#实例属性)：不透明度 | 0 到 1 的比例 |
| `'translationX'` | [`translationX`](../view.md#实例属性)：向右平移 | `px` |
| `'translationY'` | [`translationY`](../view.md#实例属性)：向下平移 | `px` |
| `'translationZ'` | [`translationZ`](../view.md#实例属性)：在 `elevation` 上再抬高 | `px` |
| `'scaleX'` | [`scaleX`](../view.md#实例属性)：横向缩放 | 倍数 |
| `'scaleY'` | [`scaleY`](../view.md#实例属性)：纵向缩放 | 倍数 |
| `'rotation'` | [`rotation`](../view.md#实例属性)：在屏幕平面里顺时针旋转 | 度 |
| `'rotationX'` | [`rotationX`](../view.md#实例属性)：绕横轴旋转 | 度 |
| `'rotationY'` | [`rotationY`](../view.md#实例属性)：绕竖轴旋转 | 度 |
| `'elevation'` | [`elevation`](../view.md#实例属性)：离父视图的高度，带阴影 | `px` |
| `'scrollX'` | [`scrollX`](../view.md#实例属性)：横向滚动位置 | `px` |
| `'scrollY'` | [`scrollY`](../view.md#实例属性)：纵向滚动位置 | `px` |

- 可读：是。
- 可写：是。随时能写。换了属性，下一次播放改的是新的属性。
- 默认值：没有，构造时必须给。
- `scrollX`、`scrollY` 按整数像素设置。

### 写错时

写入表里没有的名字：不抛异常，控制台输出一条警告，值不变：

```
[Nacre] propertyName has no value "nope"; expected one of: alpha / translationX / translationY / translationZ / scaleX / scaleY / rotation / rotationX / rotationY / elevation / scrollX / scrollY, ignored
```

构造时 `options.propertyName` 写错，抛 `TypeError`。

换成 `'alpha'` 时会检查已有的 `values`；`values` 里有不在 0 到 1 之间的数时直接抛 `RangeError`：`alpha must be between 0 and 1`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const box = new TextView(e.activity);
  const move = new ObjectAnimator({ target: box, propertyName: 'translationX', values: [0, 48] });
  move.propertyName = 'translationY';
  console.log(move.propertyName);
});
```

**结果**：控制台输出 `translationY`。放进页面后 `move.start()`，`box` 向下移动 48 px，横向位置不变。

## 对应的 Android API

`ObjectAnimator.setPropertyName(String)` 和 `getPropertyName()`，或者 `setProperty(View.TRANSLATION_X)`。Java 按名字找任何有 setter 的属性；JS 里只认上面的表。

## 参见

- [`values`](values.md)：用这个属性的单位
