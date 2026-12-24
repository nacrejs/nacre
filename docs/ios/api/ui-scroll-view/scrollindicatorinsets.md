---
type: reference
native: UIScrollView.scrollIndicatorInsets
---

# `UIScrollView`：`scrollIndicatorInsets` 属性

**`scrollIndicatorInsets`** 属性是两个指示条离滚动视图边缘的距离。iOS 13 起废弃，用 [`verticalScrollIndicatorInsets`](verticalscrollindicatorinsets.md) 和 [`horizontalScrollIndicatorInsets`](horizontalscrollindicatorinsets.md)。

## 值

[`UIEdgeInsets`](../structs.md)，单位是 [pt](../units.md)。

- 可读，可写。写入时可以给普通对象 `{ top, left, bottom, right }`。
- 默认值为全 `0`，写入非零边距（如 `(10, 0, 80, 0)`）可读回相同值（实测）；真实滑动时指示条的位置变化**未在模拟器验证**。
- 每次读出来是一个新对象，字段只读。要改就整个重新赋值，见[结构体](../structs.md)。
- 没有变化事件：改它的只有 App 自己的代码。

## 示例

```js
const scroller = new UIScrollView();
scroller.verticalScrollIndicatorInsets = new UIEdgeInsets(0, 0, 80, 0);
```

**效果**：新代码用不废弃的属性：纵向指示条不进入底部 80 pt 的范围。**未在模拟器验证。**

## 对应的 iOS API

`UIScrollView.scrollIndicatorInsets`，iOS 13 起废弃。

## 参见

- [`verticalScrollIndicatorInsets`](verticalscrollindicatorinsets.md)
