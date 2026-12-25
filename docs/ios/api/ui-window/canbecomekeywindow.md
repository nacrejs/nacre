---
type: reference
native: UIWindow.canBecomeKeyWindow
---

# `UIWindow`：`canBecomeKeyWindow` 属性

**`canBecomeKeyWindow`** 属性表示这个窗口能不能成为 key window。

## 值

布尔值。

| 取值 | 含义 |
| --- | --- |
| `true` | 可以成为 key window |
| `false` | 不可以，对它调 [`makeKeyWindow()`](makekeywindow.md) 不起作用 |

- 只读。给它赋值抛 `TypeError`。
- 这个值由系统决定，不会变化，所以没有变化事件。
- 普通 `UIWindow` 在模拟器上读到 `true`（实测）。

## 示例

```js
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  console.log(win.canBecomeKeyWindow);
});
```

**结果**：输出 `true`（这个窗口可以成为 key window）。

## 对应的 iOS API

`UIWindow.canBecomeKeyWindow`。

## 参见

- [`isKeyWindow`](iskeywindow.md)
