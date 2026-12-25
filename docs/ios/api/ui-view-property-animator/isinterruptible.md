---
type: reference
native: UIViewPropertyAnimator.interruptible
---

# `UIViewPropertyAnimator`：`isInterruptible` 属性

**`isInterruptible`** 属性决定动画能不能中途控制：暂停、拖动进度、反向、停下。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 能中途控制 |
| `false` | 只能从头播到尾。播完之前调暂停、停下或写 `isReversed`，系统会抛 `InvalidStateError`（实测） |

- 可读，可写。
- 默认值是 `true`（实测）。
- 写入时按 `Boolean()` 转换。
- 它只由代码改，变的时候没有事件。

### 写错时

动画不在 `'inactive'` 时写它，抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`（实测），值不变。信息是 `isInterruptible needs an inactive animator; the animator is active`，末尾是动画此刻的 [`state`](state.md)。

## 示例

```js
const animator = new UIViewPropertyAnimator(0.3);
animator.isInterruptible = false;
console.log(animator.isInterruptible);
```

**结果**：输出 `false`。

## 对应的 iOS API

`UIViewPropertyAnimator.interruptible`（ObjC 的 getter 是 `isInterruptible`）。ObjC 里在动画进行中写它会抛 ObjC 的异常，这里抛 `InvalidStateError`。

## 参见

- [`state`](state.md)
