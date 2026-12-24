---
type: reference
native: NSMutableParagraphStyle.firstLineHeadIndent
---

# `NSMutableParagraphStyle`：`firstLineHeadIndent` 属性

**`firstLineHeadIndent`** 属性是第一行左边缩进多少。

## 值

数，单位 [pt](../units.md)。

- 可读，可写。
- 默认值是 `0`。
- 段落样式放进富文本时放的是当时的一份副本。之后再改这个属性，已经建好的富文本不变，要重新建一个富文本再交给视图。

### 写错时

写入的值按 `Number()` 转成数，转不成有限数的抛 `TypeError`。负数抛 `TypeError`：

```
TypeError: firstLineHeadIndent must be a non-negative number
```

## 示例

```js
const style = new NSMutableParagraphStyle();
style.firstLineHeadIndent = 8;
console.log(style.firstLineHeadIndent);
const text = new NSAttributedString('第一行\n第二行', { paragraphStyle: style });
```

**结果**：控制台输出 `8`。富文本按该首行缩进排版（已在模拟器截图中验证）。

## 对应的 iOS API

`NSMutableParagraphStyle.firstLineHeadIndent`。

## 参见

- [`NSMutableParagraphStyle`](../ns-mutable-paragraph-style.md)
- [`NSParagraphStyle.firstLineHeadIndent`](../ns-paragraph-style/firstlineheadindent.md)
