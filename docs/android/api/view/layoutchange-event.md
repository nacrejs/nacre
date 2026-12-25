---
type: reference
native: "android.view.View#addOnLayoutChangeListener"
---

# `View`：`layoutchange` 事件

**`layoutchange`** 事件在系统排版之后、视图在父视图里的位置或大小变了时派发。新的位置和大小读 [`frame`](frame.md)。

## 语法

```
view.addEventListener('layoutchange', (event) => { })
```

## 事件对象

普通的 `Event`，除了 `type` 和 `target` 不带别的字段：不带位置，也不带变化之前的位置。`target` 是加监听器的那个视图。

不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 系统排完一次版，视图的四条边（相对父视图）和上一次不一样时。系统排版之后运行时在下一轮派发。
- 第一次排版也算：视图放进页面之前就加好监听器，放进去、排完版就收到第一次。放进页面之后才加的，要等下一次变化。
- 重新排了版、但视图没挪也没变大小时，不派发。只是父视图挪了、视图在父视图里的位置没变时，也不派发。
- 在页面上改了视图或者别的视图的 [`layout`](layout.md)，系统重新排版，挪了的视图都收到。
- 平移、缩放、旋转这些变换不改排版的位置，不派发。
- 页面的密度变了（用户改了显示大小）时派发：写的 dp 不变，排出来的像素变了。
- 视图自由时就能加监听器，放进页面之后开始收到；拿下来再放回去，监听器还在。

在监听器里改 `layout` 可以，改了之后视图又挪了才会再收到一次；改到位置不再变，事件就停了。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const panel = new View();
  panel.layout = { width: 'matchParent', height: 200, gravity: ['bottom'] };
  panel.addEventListener('layoutchange', (event) => {
    const f = panel.frame;
    if (f === null) return;
    console.log(event.target === panel, f.y, f.width);
  });
  root.addView(panel);
  e.activity.contentView = root;
});
```

**结果**：排完第一次版后，控制台输出 `true`，接着是 `panel` 离页面顶边的距离和页面的宽，单位 dp。转屏或者分屏改了页面大小时，再输出一次新的值。

```js
const square = new View();
square.layout = { width: 'matchParent', height: 0 };
square.addEventListener('layoutchange', () => {
  const f = square.frame;
  if (f === null || f.height === f.width) return;
  square.layout.height = f.width;
});
```

**效果**：`square` 放进竖向的 `LinearLayout` 后，高跟着宽走，是个正方形。第一次排版后高改成宽，再排一次版收到第二次事件，这时宽高相等，不再改，事件也就停了。

## 对应的 Android API

`View.addOnLayoutChangeListener(View.OnLayoutChangeListener)`。Java 的回调每次排版都调，带新旧两组四条边（像素）；这里只在四条边变了时派发，不带数据，位置读 `frame`。

## 参见

- [`frame`](frame.md)：排版之后的位置和大小
- [`layout`](layout.md)：视图在父视图里要多大、摆在哪
- [运行时怎么工作](../how-it-works.md#事件)：事件的共同规则
