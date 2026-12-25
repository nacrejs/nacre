---
type: reference
native: "android.view.View#setFilterTouchesWhenObscured"
---

# `View`：`filterTouchesWhenObscured` 属性

**`filterTouchesWhenObscured`** 属性表示有别的窗口挡着这个视图时，是否丢掉落在它上面的触摸。别的 App 能在屏幕上盖一层浮窗，让用户以为点的是浮窗，实际点到下面的按钮。付款、授权这类按钮打开它，被挡着时点不到。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`false`。
- `true`：手指按下的位置上有别的看得见的窗口挡着这个视图时，这次触摸丢掉：不派发 [`touchstart`](touchstart-event.md) 这些触摸事件，也不派发 [`click`](click-event.md)。
- `false`：不管有没有东西挡着，照常收到触摸。
- 只有 JS 自己会改它，所以没有变化事件。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
const pay = new TextView();
pay.text = '确认付款';
pay.filterTouchesWhenObscured = true;
pay.addEventListener('click', () => console.log('付款'));
console.log(pay.filterTouchesWhenObscured);
```

**效果**：控制台输出 `true`。`pay` 放进页面后，平时点它输出 `付款`；别的 App 的浮窗盖在它上面时，点被盖住的地方不输出。

## 对应的 Android API

`View.setFilterTouchesWhenObscured(boolean)` 和 `getFilterTouchesWhenObscured()`，合成了一个可读写的属性。

## 参见

- [`isEnabled`](isenabled.md)：暂时不让点
- [`click` 事件](click-event.md)
- [响应触摸和手势](../../guides/touch.md)
