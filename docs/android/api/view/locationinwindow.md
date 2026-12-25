---
type: reference
native: "android.view.View#getLocationInWindow"
---

# `View`：`locationInWindow` 属性

**`locationInWindow`** 只读属性是视图左上角在页面窗口里的位置，单位是 [dp](../units.md)。要把一个视图摆到另一个视图旁边、而两者不在同一个父视图里时用它。

## 值

一个冻结的对象 `{ x, y }`，或者 `null`。

| 字段 | 含义 |
| --- | --- |
| `x` | 视图的左边离窗口左边多远，dp |
| `y` | 视图的顶边离窗口顶边多远，dp |

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。读到的对象是冻结的。
- 视图自由时是 `null`；刚放进页面、还没排过版时也是 `null`，监听 [`layoutchange`](layoutchange-event.md)，事件来了再读。
- 没有变换、父视图也没滚动时，它等于父视图的 `locationInWindow` 加上自己的 [`frame`](frame.md) 的 `x`、`y`。
- 和 `frame` 不同，它算上了视图和祖先的平移、缩放、旋转，也减去了祖先的滚动位置：是视图现在画在窗口里的位置。
- 坐标原点是窗口的左上角，x 向右、y 向下增大。内容铺到状态栏底下时，窗口的左上角就是屏幕的左上角。
- 每次读都问系统一次。没有专门的变化事件：视图自己的 `frame` 变了时它派发 `layoutchange`；只是祖先挪了、它在父视图里的位置没变时，它不派发，监听挪动的那个祖先。

## 示例

```js
const row = new LinearLayout();
const button = new TextView();
const menu = new LinearLayout();
const root = new FrameLayout();
menu.layout = { width: 'wrapContent', height: 'wrapContent' };
button.text = '更多';
row.addView(button);
root.addView(row);
root.addView(menu);
button.addEventListener('click', () => {
  const at = button.locationInWindow;
  const base = root.locationInWindow;
  const size = button.frame;
  if (at === null || base === null || size === null) return;
  menu.layout.margin = { start: at.x - base.x, top: at.y - base.y + size.height };
});
```

**效果**：`root` 放进页面后，点「更多」，`menu` 挪到按钮正下方，左边和按钮对齐。`root` 是 `FrameLayout`，`menu` 的外边距就是它离 `root` 左上角的距离。这里把 `margin.start` 当成离左边的距离，只在从左往右写的语言里成立。

## 对应的 Android API

`View.getLocationInWindow(int[])`。Java 把结果填进传进去的数组，单位是像素；这里直接返回一个对象，单位是 dp，没排过版时是 `null`。

## 参见

- [`locationOnScreen`](locationonscreen.md)：在屏幕上的位置
- [`frame`](frame.md)：相对父视图的位置
- [用视图拼弹窗和菜单](../../guides/overlays.md)：把菜单摆到按钮旁边
