---
type: reference
native: "android.graphics.drawable.RippleDrawable#setEffectColor"
---

# `RippleDrawable`：`effectColor` 属性

**`effectColor`** 属性是水波里那层闪烁的颗粒的颜色。从 Android 12 起，水波扩散时，在水波的颜色上面还画一层闪烁的颗粒纹理。

> **注意**：从 Android 12 起才有这个属性。Android 11 上 `RippleDrawable` 没有 `effectColor`，用之前先判断 `'effectColor' in RippleDrawable.prototype`。

## 值

[颜色](../colors.md)字符串。

- 可读：是。读回的是写进去的字符串，空格和大小写都不变。
- 可写：是。随时能写；用着它的每个视图都跟着变。
- 默认值：`'#ffffff8d'`，半透明的白色。
- 写 `'transparent'` 不画颗粒，水波只剩 [`color`](color.md) 一种颜色。
- 只有 JS 自己会改它，所以没有变化事件。

### 写错时

不抛异常。控制台输出一条警告，值不变：

```
[Nacre] effectColor: "#GGG" is not a valid color, ignored
```

## 示例

```js
const ripple = new RippleDrawable('#3366cc40');
if ('effectColor' in RippleDrawable.prototype) {
  ripple.effectColor = 'transparent';
  console.log(ripple.effectColor);
}
```

**结果**：Android 12 起控制台输出 `transparent`，按下时的水波只有半透明的蓝色、没有颗粒；Android 11 上什么都不输出。

## 对应的 Android API

`RippleDrawable.setEffectColor(ColorStateList)` 和 `getEffectColor()`。这里写一个颜色字符串，不用 `ColorStateList`。

## 参见

- [`color`](color.md)：水波的颜色
- [颜色](../colors.md)：颜色的写法
