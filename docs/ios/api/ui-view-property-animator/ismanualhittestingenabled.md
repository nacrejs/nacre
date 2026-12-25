---
type: reference
native: UIViewPropertyAnimator.manualHitTestingEnabled
---

# `UIViewPropertyAnimator`：`isManualHitTestingEnabled` 属性

**`isManualHitTestingEnabled`** 属性决定动画进行中，触摸按视图在屏幕上此刻的位置判断落在谁身上。

## 值

布尔。

| 取值 | 效果 |
| --- | --- |
| `true` | 触摸按视图在屏幕上此刻的位置判断。用于点中正在移动的视图 |
| `false` | 触摸按视图的终点位置判断：动画一开始，属性就已经是终点值 |

- 可读，可写。
- 默认值是 `false`（实测）。
- 写入时按 `Boolean()` 转换。
- 它只由代码改，变的时候没有事件。

## 示例

```js
const animator = new UIViewPropertyAnimator(0.3);
animator.isManualHitTestingEnabled = true;
console.log(animator.isManualHitTestingEnabled);
```

**结果**：输出 `true`。

## 对应的 iOS API

`UIViewPropertyAnimator.manualHitTestingEnabled`（ObjC 的 getter 是 `isManualHitTestingEnabled`）。

## 参见

- [`isUserInteractionEnabled`](isuserinteractionenabled.md)
