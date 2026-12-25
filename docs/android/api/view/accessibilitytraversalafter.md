---
type: reference
native: "android.view.View#setAccessibilityTraversalAfter"
---

# `View`：`accessibilityTraversalAfter` 属性

**`accessibilityTraversalAfter`** 属性调整读屏（TalkBack）的**阅读顺序**：读屏先念它指向的那个视图，再念这个视图。

读屏默认按视图在屏幕上的位置排顺序。两栏的排版、叠在一起的视图这类按位置排不对的地方，用它和 [`accessibilityTraversalBefore`](accessibilitytraversalbefore.md) 改。

## 值

一个视图，或者 `null`。

- 可读：是。读回的是写进去的那个视图对象。
- 可写：是。视图自由时也能写，被指向的视图也可以是自由的。
- 默认值：`null`，按默认顺序。
- 两个视图在同一个页面里才生效。被指向的视图不在这个页面上时不报错，也不起作用。

### 写错时

不是视图也不是 `null` 时抛 `TypeError`，值不变，比如 `accessibilityTraversalAfter: expected a View or null, got 3`。`undefined` 得到 `null`。

## 示例

```js
const question = new TextView();
question.text = '是否开启通知？';
const answer = new TextView();
answer.text = '已开启';
answer.accessibilityTraversalAfter = question;
console.log(answer.accessibilityTraversalAfter === question);
```

**结果**：控制台输出 `true`。两个视图放进同一个页面后，读屏先念「是否开启通知？」，再念「已开启」。

## 对应的 Android API

`View.setAccessibilityTraversalAfter(int)` 和 `getAccessibilityTraversalAfter()`。Java 收的是另一个视图的 id；这里直接收视图。

## 参见

- [`accessibilityTraversalBefore`](accessibilitytraversalbefore.md)：反方向
- [让读屏念对你的界面](../../guides/accessibility.md)
