---
type: reference
native: UIScrollView.bouncesVertically
---

# `UIScrollView`：`bouncesVertically` 属性

**`bouncesVertically`** 属性表示纵向滚到头之后能不能再拉一段，松手弹回。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 纵向可以回弹 |
| `false` | 纵向滚到头就停 |

- 可读，可写。
- 默认值是 `true`，设为 `false` 可读回 `false`（实测）；真实纵向拖到边界时的回弹手感**未在模拟器验证**。
- 写别的类型的值时按 JS 的真假转换。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const scroller = new UIScrollView();
scroller.bouncesVertically = false;
console.log(scroller.bouncesVertically);
```

**效果**：控制台输出 `false`。纵向滚到头就停，**未在模拟器验证**。

## 对应的 iOS API

`UIScrollView.bouncesVertically`。

## 参见

- [`bounces`](bounces.md)
