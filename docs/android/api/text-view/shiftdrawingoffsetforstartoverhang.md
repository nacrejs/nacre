---
type: reference
native: "android.widget.TextView#setShiftDrawingOffsetForStartOverhang"
---

# `TextView`：`shiftDrawingOffsetForStartOverhang` 属性

**`shiftDrawingOffsetForStartOverhang`** 属性表示第一个字的笔画往开头那边伸出去时，是否把整行文字往里挪，让伸出去的部分也画得出来。开头那边在从左往右写的文字里是左边。

> **注意**：从 Android 15 起才有这个属性。Android 11 到 14 上视图没有它，`'shiftDrawingOffsetForStartOverhang' in label` 是 `false`，给它赋值不报错，也不起作用。用之前先判断。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- `false`：文字从内容区的开头画起，第一个字伸出去的笔画可能被截掉。几个上下排着的 `TextView`，文字的开头对得齐。
- `true`：文字往里挪，伸出去的笔画也画得出来。这时这段文字的开头比别的 `TextView` 靠里一点。
- 只在 [`useBoundsForWidth`](useboundsforwidth.md) 是 `true`（默认）时起作用。

### 写错时

不报错。值按真假值转换：`1` 得到 `true`。

## 示例

```js
const heading = new TextView();
heading.text = 'fjord';
heading.textSize = 40;
heading.typeface = Typeface.create('serif', { italic: true });
if ('shiftDrawingOffsetForStartOverhang' in heading) {
  heading.shiftDrawingOffsetForStartOverhang = true;
  console.log(heading.shiftDrawingOffsetForStartOverhang);
}
```

**结果**：Android 15 起控制台输出 `true`，更老的系统上什么都不输出。放进页面后，开头斜体的 `f` 往左伸出去的笔画完整地画出来。

## 对应的 Android API

`TextView.setShiftDrawingOffsetForStartOverhang(boolean)` 和 `getShiftDrawingOffsetForStartOverhang()`（Android 15 起）。

## 参见

- [`useBoundsForWidth`](useboundsforwidth.md)：按字形画出来的范围量宽度
