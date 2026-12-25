---
type: reference
native: "android.widget.HorizontalScrollView#setRightEdgeEffectColor"
---

# `HorizontalScrollView`：`rightEdgeEffectColor` 属性

**`rightEdgeEffectColor`** 属性是 Android 11 上，滚到最右边再继续拉时，右边亮起的那片光的颜色。

从 Android 12 起，滚到头再拉是内容被拉长，没有这片光，这个属性不起作用。

## 值

[颜色](../colors.md)的字符串。

- 可读：是。读回的是写进去的字符串，比如写 `'rgb(0, 0, 255)'` 读回 `'rgb(0, 0, 255)'`。
- 可写：是。视图自由时也能写。
- 默认值：`'#f5f5f533'`。
- 只改右边，不动[另一边](leftedgeeffectcolor.md)。

### 写错时

不是合法的颜色：值不变，控制台打一条警告，比如：

```
[Nacre] rightEdgeEffectColor: "blue" is not a valid color, ignored
```

## 示例

```js
const scroller = new HorizontalScrollView();
scroller.rightEdgeEffectColor = '#3366cc80';
console.log(scroller.rightEdgeEffectColor);
```

**结果**：控制台输出 `#3366cc80`。在 Android 11 上，滚到最右边再拉时，亮起的是半透明的蓝色。

## 对应的 Android API

`HorizontalScrollView.setRightEdgeEffectColor(int)` 和 `getRightEdgeEffectColor()`。Java 收一个整数的颜色，JS 收颜色的字符串。

## 参见

- [`leftEdgeEffectColor`](leftedgeeffectcolor.md)
- [`overScrollMode`](../view/overscrollmode.md)：有没有到头的效果
- [颜色](../colors.md)
