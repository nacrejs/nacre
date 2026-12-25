---
type: reference
native: "android.view.View#setPivotX"
---

# `View`：`pivot` 属性

**`pivot`** 属性是缩放和旋转的中心点：[`scaleX`](scalex.md)、[`scaleY`](scaley.md) 以它为中心缩放，[`rotation`](rotation.md) 绕它转，[`rotationX`](rotationx.md)、[`rotationY`](rotationy.md) 的轴穿过它。

## 值

`null`，或者一个对象 `{ x, y }`：

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `x` | 数 | 离视图左边的距离，dp |
| `y` | 数 | 离视图上边的距离，dp |

- 可读：是。读回的是一份冻结的副本，不是写进去的那个对象；写进去之后再改原来的对象，属性不变。没有再写时，每次读到同一个对象。
- 可写：是。视图自由时也能写。
- 默认值：`null`，中心点在视图的正中，视图大小变了也跟着在正中。
- `x`、`y` 可以是小数和负数，也可以在视图外面。

### 写错时

抛 `TypeError`，值不变：

- 不是对象也不是 `null`：`pivot: expected an object { x, y } or null, got 5`。
- 少了一项：`pivot: required member y is undefined.`。
- 某一项不是有限的数：`pivot: expected a finite number, got "x"`。

成员里的字符串照常转换成数：`{ x: '5', y: 6 }` 读回 `{ x: 5, y: 6 }`。`undefined` 得到 `null`。

## 示例

```js
const needle = new View();
needle.pivot = { x: 0, y: 0 };
needle.rotation = 30;
console.log(JSON.stringify(needle.pivot));
```

**结果**：控制台输出 `{"x":0,"y":0}`。放进页面后，`needle` 绕自己的左上角顺时针转 30°。

```js
const needle2 = new View();
needle2.pivot = { x: 10, y: 10 };
needle2.pivot = null;
console.log(needle2.pivot);
```

**结果**：控制台输出 `null`。中心点回到视图的正中。

## 对应的 Android API

`View.setPivotX(float)`、`setPivotY(float)`、`resetPivot()`、`getPivotX()`、`getPivotY()`、`isPivotSet()` 合成这一个属性：两个坐标一起写；`resetPivot()` 写成 `null`；`isPivotSet()` 就是 `pivot !== null`。Java 收像素，这里是 dp。

## 参见

- [`rotation`](rotation.md)、[`scaleX`](scalex.md)：以它为中心变换
