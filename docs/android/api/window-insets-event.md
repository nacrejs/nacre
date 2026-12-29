---
type: reference
native: android.view.View.OnApplyWindowInsetsListener
---

# `WindowInsetsEvent`

**`WindowInsetsEvent`** 是 [`View`](view.md) 上 `insetschange` 事件的事件对象，携带最新的 [`WindowInsets`](window-insets.md) 实例。

**继承关系**：[`Event`](event.md) → `WindowInsetsEvent`

## 构造函数

```js
new WindowInsetsEvent(type, init?)
```

- `type`：`string`。
- `init`：可选 `{ insets?: WindowInsets, cancelable?: boolean }`。

## 实例属性

还继承 [`Event`](event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| `insets` <small>只读</small> | 最新的 [`WindowInsets`](window-insets.md) 对象 |

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`View`](view.md) | `insetschange` |

## 示例

```js
root.addEventListener('insetschange', (e) => {
  console.log(e instanceof WindowInsetsEvent, e.insets instanceof WindowInsets);
  const bars = e.insets.getInsets(WindowInsetsType.systemBars());
  root.setPadding(bars.left, bars.top, bars.right, bars.bottom);
});
```

## 对应的 Android API

`View.OnApplyWindowInsetsListener.onApplyWindowInsets(View, WindowInsets)`。

## 参见

- [`WindowInsets`](window-insets.md)
- [`WindowInsetsType`](window-insets-type.md)
- [`View`](view.md)：`rootWindowInsets` 与 `requestApplyInsets()`
- [避开系统栏和刘海](../guides/window-insets.md)
