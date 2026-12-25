---
type: reference
native: UIViewPropertyAnimator.userInteractionEnabled
---

# `UIViewPropertyAnimator`：`isUserInteractionEnabled` 属性

**`isUserInteractionEnabled`** 属性决定动画进行中，正在动的视图响不响应触摸。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 正在动的视图照常响应触摸 |
| `false` | 动画进行中，这些视图不响应触摸 |

- 可读，可写。
- 默认值是 `true`（实测）。
- 写入时按 `Boolean()` 转换。
- 它只由代码改，变的时候没有事件。

### 写错时

动画不在 `'inactive'` 时写它，抛 [`DOMException`](../dom-exception.md)，`name` 是 `'InvalidStateError'`（实测），值不变。信息是 `isUserInteractionEnabled needs an inactive animator; the animator is active`，末尾是动画此刻的 [`state`](state.md)。

## 示例

```js
const animator = new UIViewPropertyAnimator(0.3);
animator.isUserInteractionEnabled = false;
console.log(animator.isUserInteractionEnabled);
```

**结果**：输出 `false`。

## 对应的 iOS API

`UIViewPropertyAnimator.userInteractionEnabled`（ObjC 的 getter 是 `isUserInteractionEnabled`）。ObjC 里在动画进行中写它会抛 ObjC 的异常，这里抛 `InvalidStateError`。

## 参见

- [`isManualHitTestingEnabled`](ismanualhittestingenabled.md)
- [`UIView`](../ui-view.md) 的 `isUserInteractionEnabled`：视图自己的开关
