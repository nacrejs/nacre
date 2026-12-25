---
type: reference
native: "androidx.activity.BackEventCompat#getSwipeEdge"
---

# `BackEvent`：`swipeEdge` 属性

**`swipeEdge`** 只读属性是返回手势从屏幕的哪条边滑进来。

## 值

字符串：

| 值 | 含义 |
| --- | --- |
| `'left'` | 从左边缘往右滑 |
| `'right'` | 从右边缘往左滑 |
| `'none'` | 没有边，按的是返回键 |

- 只读。给它赋值抛 `TypeError`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (ev) => {
    console.log(ev.swipeEdge === 'none' ? '按了返回键' : '从' + ev.swipeEdge + '边滑进来');
  });
});
```

**效果**：按返回键时输出 `按了返回键`；从左边缘往里滑时输出 `从left边滑进来`。

## 对应的 Android API

`BackEventCompat.getSwipeEdge()`。Java 是整数常量：`EDGE_LEFT` 写成 `'left'`，`EDGE_RIGHT` 写成 `'right'`，`EDGE_NONE` 写成 `'none'`。

## 参见

- [`BackEvent`](../back-event.md)
- [`backstart`](../activity/backstart-event.md)
