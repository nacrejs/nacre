---
type: reference
native: "android.view.View#setNestedScrollingEnabled"
---

# `View`：`isNestedScrollingEnabled` 属性

**`isNestedScrollingEnabled`** 属性决定视图参不参与嵌套滚动。

嵌套滚动是一个能滚的视图放在另一个能滚的视图里时，里外两层按系统的规则配合着滚，分一次拖动的距离。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- 写入时按 `Boolean()` 转换。

## 示例

```js
const scroller = new ScrollView();
scroller.isNestedScrollingEnabled = true;
console.log(scroller.isNestedScrollingEnabled);
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`View.setNestedScrollingEnabled(boolean)` 和 `isNestedScrollingEnabled()`。

## 参见

- [`ScrollView`](../scroll-view.md)
- [`disallowsParentIntercept`](disallowsparentintercept.md)：不让外层的视图抢走手指
