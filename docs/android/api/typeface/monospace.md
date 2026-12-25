---
type: reference
native: "android.graphics.Typeface#MONOSPACE"
---

# `Typeface.MONOSPACE` 静态属性

**`Typeface.MONOSPACE`** 静态属性是系统的等宽字体，不是斜体。等宽字体里每个字符占一样的宽度，适合显示代码、对齐成列的数字。

## 值

一个 [`Typeface`](../typeface.md)。

- 可读：是。每次读到同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- 它在 App 运行期间不变，没有变化通知。
- 每台手机上具体是哪一款等宽字体，由系统决定。

## 示例

```js
const code = new TextView();
code.text = 'let total = 0;';
code.typeface = Typeface.MONOSPACE;
console.log(code.typeface === Typeface.MONOSPACE);
```

**结果**：控制台输出 `true`。放进页面后，每个字符占一样的宽度。

只想让数字等宽、其余字符照常时，不换字体，用 [`fontFeatureSettings`](../text-view/fontfeaturesettings.md) 写 `"'tnum'"`。

## 对应的 Android API

`Typeface.MONOSPACE`。

## 参见

- [`Typeface.create()`](create.md)：以它为基础换粗细、斜体；也可以写 `Typeface.create('monospace')`
- [`Typeface.DEFAULT`](default.md)、[`Typeface.SERIF`](serif.md)：另外两个系统字体
