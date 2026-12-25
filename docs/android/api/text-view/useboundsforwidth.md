---
type: reference
native: "android.widget.TextView#setUseBoundsForWidth"
---

# `TextView`：`useBoundsForWidth` 属性

**`useBoundsForWidth`** 属性表示量文字的宽度时，按字形实际画出来的范围算，还是按每个字排版时占的宽度算。

排版时每个字占一个固定的宽度，下一个字接着它往后排。有些字形画出来比它占的宽度宽：斜体的字往后倒，有些字体的字往前或往后伸出去。按占的宽度量时，伸出去的笔画可能落在视图外面，被截掉。

> **注意**：从 Android 15 起才有这个属性。Android 11 到 14 上视图没有它，`'useBoundsForWidth' in label` 是 `false`，给它赋值不报错，也不起作用。用之前先判断。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- `true`：按字形画出来的范围量宽度、定在哪里换行，给伸出去的笔画留出位置。视图按内容决定宽度时，视图的宽度也按它算。
- `false`：按每个字占的宽度相加。伸出去的笔画可能被截掉。
- 它是 `false` 时，[`shiftDrawingOffsetForStartOverhang`](shiftdrawingoffsetforstartoverhang.md) 不起作用。

### 写错时

不报错。值按真假值转换：`0` 得到 `false`。

## 示例

```js
const title = new TextView();
title.text = 'Staff';
title.textSize = 32;
title.typeface = Typeface.create('serif', { italic: true });
if ('useBoundsForWidth' in title) {
  title.useBoundsForWidth = false;
  console.log(title.useBoundsForWidth);
}
```

**结果**：Android 15 起控制台输出 `false`，更老的系统上什么都不输出。放进页面后，视图的宽度按每个字占的宽度算，末尾斜体的 `f` 往右伸出去的笔画可能被截掉。

## 对应的 Android API

`TextView.setUseBoundsForWidth(boolean)` 和 `getUseBoundsForWidth()`（Android 15 起）。Java 的文档说 App 的目标版本是 Android 15 及以上时默认是 `true`，Nacre 生成的 App 满足这个条件。

## 参见

- [`shiftDrawingOffsetForStartOverhang`](shiftdrawingoffsetforstartoverhang.md)：开头伸出去的笔画也画出来
- [`textScaleX`](textscalex.md)：把字横向拉伸
