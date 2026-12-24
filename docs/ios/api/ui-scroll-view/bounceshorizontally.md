---
type: reference
native: UIScrollView.bouncesHorizontally
---

# `UIScrollView`：`bouncesHorizontally` 属性

**`bouncesHorizontally`** 属性表示横向滚到头之后能不能再拉一段，松手弹回。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 横向可以回弹 |
| `false` | 横向滚到头就停 |

- 可读，可写。
- 默认值是 `true`，设为 `false` 可读回 `false`（实测）；真实横向拖到边界时的回弹手感**未在模拟器验证**。
- 写别的类型的值时按 JS 的真假转换。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const scroller = new UIScrollView();
scroller.bouncesHorizontally = false;
console.log(scroller.bouncesHorizontally);
```

**效果**：控制台输出 `false`。横向滚到头就停，**未在模拟器验证**。

## 对应的 iOS API

`UIScrollView.bouncesHorizontally`。

## 参见

- [`bounces`](bounces.md)
