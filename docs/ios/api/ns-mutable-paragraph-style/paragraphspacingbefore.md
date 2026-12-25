---
type: reference
native: NSMutableParagraphStyle.paragraphSpacingBefore
---

# `NSMutableParagraphStyle`：`paragraphSpacingBefore` 属性

**`paragraphSpacingBefore`** 属性是这一段开始前空出的距离。

## 值

数，单位 [pt](../units.md)。

- 可读，可写。
- 默认值是 `0`。
- 段落样式放进富文本时放的是当时的一份副本。之后再改这个属性，已经建好的富文本不变，要重新建一个富文本再交给视图。

### 写错时

写入的值按 `Number()` 转成数，转不成有限数的抛 `TypeError`。负数抛 `TypeError`：

```
TypeError: paragraphSpacingBefore must be a non-negative number
```

## 示例

```js
const style = new NSMutableParagraphStyle();
style.paragraphSpacingBefore = 8;
console.log(style.paragraphSpacingBefore);
const text = new NSAttributedString('第一行\n第二行', { paragraphStyle: style });
```

**结果**：控制台输出 `8`。第二段的段前间距效果已在模拟器截图中验证。

## 对应的 iOS API

`NSMutableParagraphStyle.paragraphSpacingBefore`。

## 参见

- [`NSMutableParagraphStyle`](../ns-mutable-paragraph-style.md)
- [`NSParagraphStyle.paragraphSpacingBefore`](../ns-paragraph-style/paragraphspacingbefore.md)
