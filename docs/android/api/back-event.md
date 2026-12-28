---
type: reference
native: androidx.activity.BackEventCompat
status: partial
---

# `BackEvent`

**`BackEvent`** 是 [`Activity`](activity.md) 上 `backstart` 和 `backprogress` 事件的事件对象（当 `activity.handlesBack === true` 且系统在 Android 14 及以上时派发）。坐标单位均为**原生物理像素（`px`）**。

**继承关系**：[`Event`](event.md) → `BackEvent`

## 构造函数

```js
new BackEvent(type, init?)
```

- `type`：`string`。
- `init`：可选 `{ progress?: number, touchX?: number | null, touchY?: number | null, swipeEdge?: 'left' | 'right' | 'none', cancelable?: boolean }`。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `progress` <small>只读</small> | 手势进度，0 到 1 |
| `touchX` <small>只读</small> | 手指在窗口中的横坐标（原生 `px`）；无触摸触发（如按返回键）时为 `null` |
| `touchY` <small>只读</small> | 手指在窗口中的纵坐标（原生 `px`）；无触摸触发时为 `null` |
| `swipeEdge` <small>只读</small> | 触发边缘：`'left'`、`'right'` 或 `'none'` |

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Activity`](activity.md) | `backstart`、`backprogress` |

返回完成时的 `back` 与取消时的 `backcancel` 是普通 [`Event`](event.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backprogress', (ev) => {
    console.log(ev.swipeEdge, ev.progress, ev.touchX, ev.touchY);
  });
});
```

## 对应的 Android API

`androidx.activity.BackEventCompat`。与 Java 不同之处在于 `touchX`、`touchY` 直接为原生 `px`（无触摸时为 `null`），`swipeEdge` 使用字符串枚举。

## 参见

- [`Activity`](activity.md)：`handlesBack` 与返回事件
- [处理返回键和返回手势](../guides/back.md)
- [单位](units.md)：原生 `px`
