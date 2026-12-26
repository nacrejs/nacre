---
type: reference
native: "android.view.ViewParent#requestDisallowInterceptTouchEvent"
---

# `View`：`requestDisallowInterceptTouchEvent()` 方法

**`requestDisallowInterceptTouchEvent()`** 方法在手势进行期间动态告诉父视图（以及更上层容器）不要拦截这次手势，或重新放行父视图拦截。

## 语法

```
requestDisallowInterceptTouchEvent(disallow)
```

### 参数

**`disallow`**

布尔值，按 `Boolean()` 转换：`true` 表示请求父容器不要拦截当前手势，`false` 表示允许父容器拦截。

### 返回值

无（`undefined`）。

### 异常

- 参数数量不足：抛 `TypeError`。
- 视图自由时调用：抛 `InvalidStateError` `DOMException`。

## 说明

- 与每次按下自动声明一次的 [`disallowsParentIntercept`](disallowsparentintercept.md) 不同，这个方法可以在同步 `touchstart` / `touchmove` 或手势识别回调里按当前方向和位置动态开关。
- 系统会在下一次 `ACTION_DOWN` 到来时自动重置拦截禁止标记。

## 对应的 Android API

`view.getParent()?.requestDisallowInterceptTouchEvent(disallow)`。

## 参见

- [`View`：`disallowsParentIntercept`](disallowsparentintercept.md)
- [`ViewGroup`：`touchintercept` 事件](../view-group/touchintercept-event.md)
