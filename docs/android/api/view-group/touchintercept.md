---
type: reference
native: "android.view.ViewGroup#onInterceptTouchEvent"
---

# `ViewGroup`：`touchIntercept` 属性

**`touchIntercept`** 属性设定容器按哪种规则自动从子视图手里拦截触摸。写上非 `'none'` 的模式后，达到条件时原生层当场拦截，不需要每次移动都跨回 JS 判断。

## 值

一个字符串枚举（`TouchIntercept`），有以下取值：

| 值 | 什么时候拦截 |
| --- | --- |
| `'none'` | 默认值。不按声明式规则拦截（仍可由 [`touchintercept`](touchintercept-event.md) 事件决定） |
| `'always'` | 连同手指按下一起拦截，子视图收不到触摸 |
| `'vertical'` | 手指纵向移动超过 [`touchSlop`](../view-configuration/touchslop.md) 且纵向位移大于横向位移时拦截 |
| `'horizontal'` | 手指横向移动超过 `touchSlop` 且横向位移大于纵向位移时拦截 |
| `'drag'` | 手指移动直线距离超过 `touchSlop` 时拦截（不限方向） |

- 可读：是。读回的是写进去的值。
- 可写：是。容器自由时就能写，放进页面之后生效。
- 默认值：`'none'`。
- 如果命中的后代视图设了 [`disallowsParentIntercept`](../view/disallowsparentintercept.md)` = true`，当次手势从移动阶段起不会再进入父容器的拦截判断，`'vertical'`、`'horizontal'`、`'drag'` 都拦不住它。

### 写错时

- 写入不在上表里的字符串（或经过 `String()` 转换后不在表里的值，包括 `Symbol`）时，控制台打一条警告，值保持不变，不抛错。

## 示例

```js
const container = new LinearLayout();
container.orientation = 'vertical';
container.touchIntercept = 'vertical';
container.addEventListener('touchmove', (e) => {
  console.log('父视图接管移动:', e.pointers[0].y.toFixed(1));
});
```

**效果**：轻点子视图时子视图正常触发点击；按住子视图上下滑动时，子视图收到 `touchcancel`，后续移动由 `container` 接管。

## 对应的 Android API

`ViewGroup.onInterceptTouchEvent(MotionEvent ev)` 加 [`ViewConfiguration.getScaledTouchSlop()`](../view-configuration/touchslop.md) 的常见拦截模式封装。

## 参见

- [`touchintercept` 事件](touchintercept-event.md)：由 JS 监听器在每一帧同步决定是否拦截
- [`View`：`disallowsParentIntercept`](../view/disallowsparentintercept.md)：子视图阻止父容器拦截
