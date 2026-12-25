---
type: reference
native: "android.view.View#setOnClickListener"
---

# `View`：`click` 事件

**`click`** 事件在用户点了视图时派发：手指在视图上按下、再在视图上抬起。任何视图都能收到，不需要是按钮。

## 语法

```
view.addEventListener('click', (event) => { })
```

## 事件对象

普通的 `Event`，除了 `type` 和 `target` 不带别的字段，没有点的位置。`target` 是被点的那个视图，就是加监听器的那个 JS 对象。

不能取消：`cancelable` 是 `false`，`preventDefault()` 没有效果。

要知道手指的位置，监听 [`touchstart`](touchstart-event.md)、[`touchend`](touchend-event.md)。

## 什么时候派发

- 用户点了视图。系统认出这是一次点击之后，运行时在下一轮派发，不在系统处理触摸的那一刻派发。
- 视图上有 `click` 监听器，就能被点到：[`isClickable`](isclickable.md) 写了 `false` 也一样。
- [`isEnabled`](isenabled.md) 是 `false` 的视图不派发。
- 视图上同时有 [`longclick`](longclick-event.md) 监听器时，长按到派发 `longclick` 之后再松手，不派发 `click`。
- 代码调 [`performClick()`](performclick.md) 时派发一次，同样在下一轮。
- 用键盘或读屏激活视图时也派发。
- 视图要在页面上才收得到。视图自由时就能加监听器，放进页面之后开始收到；拿下来再放回去，监听器还在。
- 事件只派发给被点的那个视图，不传给父视图。点在一个听着 `click` 的子视图上，父视图收不到这一次点击。

## 示例

```js
const counter = new TextView();
let taps = 0;
counter.text = '点我';
counter.addEventListener('click', (e) => {
  taps++;
  counter.text = '点了 ' + taps + ' 次';
  console.log(e.target === counter, e.cancelable);
});
```

**效果**：`counter` 放进页面后，每点一下，文字变成「点了 1 次」「点了 2 次」……，控制台输出 `true false`。

```js
application.addEventListener('activitycreate', (e) => {
  const box = new View();
  box.layout = { width: 120, height: 120 };
  box.background = new ColorDrawable('#3366cc');
  box.addEventListener('click', () => {
    box.alpha = box.alpha === 1 ? 0.5 : 1;
  });
  const root = new FrameLayout();
  root.addView(box);
  e.activity.contentView = root;
});
```

**效果**：页面左上角是一个 120 × 120 dp 的蓝色方块，上面一截在状态栏底下。每点一下，方块在半透明和不透明之间切换。

## 对应的 Android API

`View.setOnClickListener(View.OnClickListener)`。这里用 `addEventListener('click', …)`，同一个视图可以加几个监听器。Java 设监听器会顺手把视图设成可点；这里读 `isClickable` 还是写进去的值，摘掉最后一个监听器之后，能不能点由 `isClickable` 决定。

## 参见

- [`longclick`](longclick-event.md)：长按
- [`performClick()`](performclick.md)：用代码点一下
- [响应触摸和手势](../../guides/touch.md)
- [运行时怎么工作](../how-it-works.md#事件)：事件的共同规则
