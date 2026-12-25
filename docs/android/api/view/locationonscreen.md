---
type: reference
native: "android.view.View#getLocationOnScreen"
---

# `View`：`locationOnScreen` 属性

**`locationOnScreen`** 只读属性是视图左上角在屏幕上的位置，单位是 [dp](../units.md)。

## 值

一个冻结的对象 `{ x, y }`，或者 `null`。

| 字段 | 含义 |
| --- | --- |
| `x` | 视图的左边离屏幕左边多远，dp |
| `y` | 视图的顶边离屏幕顶边多远，dp |

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。读到的对象是冻结的。
- 视图自由时是 `null`；刚放进页面、还没排过版时也是 `null`。
- 页面的窗口铺满整个屏幕时（App 平常的样子），它和 [`locationInWindow`](locationinwindow.md) 相等。窗口不是从屏幕左上角开始时（分屏、小窗），两者差一个窗口的位置。
- 每次读都问系统一次。没有专门的变化事件，见 [`locationInWindow`](locationinwindow.md)。

在同一个页面里摆视图，用 `locationInWindow`：浮层和按钮在同一个窗口里，两者的窗口坐标直接能比。要和屏幕本身比（比如判断视图是不是在屏幕下半部分）时用 `locationOnScreen`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const tag = new TextView();
  tag.text = '这里';
  tag.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['end', 'bottom'] };
  root.addView(tag);
  e.activity.contentView = root;
  tag.addEventListener('layoutchange', () => {
    const s = tag.locationOnScreen;
    const w = tag.locationInWindow;
    if (s === null || w === null) return;
    console.log(s.x === w.x && s.y === w.y);
  });
});
```

**结果**：`tag` 排完版之后，控制台输出 `true`：页面的窗口铺满屏幕，屏幕坐标和窗口坐标一样。

## 对应的 Android API

`View.getLocationOnScreen(int[])`。Java 把结果填进传进去的数组，单位是像素；这里直接返回一个对象，单位是 dp，没排过版时是 `null`。

## 参见

- [`locationInWindow`](locationinwindow.md)：在窗口里的位置
- [`frame`](frame.md)：相对父视图的位置
