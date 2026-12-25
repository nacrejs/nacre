---
type: reference
native: "android.graphics.Typeface#SERIF"
---

# `Typeface.SERIF` 静态属性

**`Typeface.SERIF`** 静态属性是系统的衬线字体，不是斜体。衬线字体的笔画末端带有装饰性的小角，常用于长篇正文和标题。

## 值

一个 [`Typeface`](../typeface.md)。

- 可读：是。每次读到同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- 它在 App 运行期间不变，没有变化通知。
- 每台手机上具体是哪一款衬线字体，由系统决定。

## 示例

```js
const quote = new TextView();
quote.text = '路漫漫其修远兮';
quote.typeface = Typeface.SERIF;
console.log(quote.typeface === Typeface.SERIF);
```

**结果**：控制台输出 `true`。放进页面后，文字用衬线字体显示。

```js
const serifItalic = Typeface.create(Typeface.SERIF, { italic: true });
console.log(serifItalic.isItalic);
```

**结果**：控制台输出 `true`。`serifItalic` 是衬线字体的斜体。

## 对应的 Android API

`Typeface.SERIF`。

## 参见

- [`Typeface.create()`](create.md)：以它为基础换粗细、斜体；也可以写 `Typeface.create('serif')`
- [`Typeface.DEFAULT`](default.md)、[`Typeface.MONOSPACE`](monospace.md)：另外两个系统字体
