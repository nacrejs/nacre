---
type: reference
native: UIViewPropertyAnimator.flushUpdates
---

# `UIViewPropertyAnimator`：`flushUpdates` 属性

**`flushUpdates`** 属性决定动画开始和结束时，系统是否先把还没生效的改动生效：布局（比如刚改的约束）和外观特征的变化（iOS 26 起）。

## 值

`boolean | undefined`。在 iOS 26 及以上系统为布尔值；低于 iOS 26 时读取返回 `undefined`（写入不会产生原生效果）。

| 取值 | 效果 |
| --- | --- |
| `true` | 进入和离开动画时，先让还没生效的布局和外观改动生效，再开始或结束动画 |
| `false` | 不额外处理 |

- 可读，可写。
- 默认值是 `false`（实测）。
- 写入时按 `Boolean()` 转换。
- 它只由代码改，变的时候没有事件。
- 两种取值的差别来自 iOS 的定义，**未在模拟器验证**。

## 示例

```js
const animator = new UIViewPropertyAnimator(0.3);
animator.flushUpdates = true;
console.log(animator.flushUpdates);
```

**结果**：输出 `true`。

## 对应的 iOS API

`UIViewPropertyAnimator.flushUpdates`（iOS 26 起）。

## 参见

- [`UIView`](../ui-view.md) 的 `layoutIfNeeded()`：自己让布局改动生效
