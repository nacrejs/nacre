---
type: reference
native: "android.animation.ObjectAnimator#setTarget"
---

# `ObjectAnimator`：`target` 属性

**`target`** 属性是动画要改的视图。

## 值

一个视图（[`View`](../view.md) 或它的子类）。

- 可读：是。读回的是写进去的同一个视图。
- 可写：是。随时能写，写一个自由的视图也行。
- 默认值：没有，构造时必须给。
- 开始播放时（[`start()`](../animator/start.md)、[`end()`](../animator/end.md)、[`reverse()`](../value-animator/reverse.md)），它必须已挂载到窗口，否则抛 `DOMException`（`InvalidStateError`）。
- 播放中它离开页面（从树上拿下来，或者页面被销毁），这一次播放被取消，派发 [`cancel`](../animator/cancel-event.md) 和 [`end`](../animator/end-event.md)。它的属性在 JS 里停在离开那一刻的值，再放回页面也还是这个值。
- 不在播放时，animator 不会让目标视图和它所在的页面留在内存里。
- 播放中换目标，在下一次播放时生效。

### 写错时

不是视图：抛 `TypeError`，值不变。普通对象报 `target: expected a View, got Object`；`null` 报 `target: expected a View, got null`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const first = new TextView(e.activity);
  const second = new TextView(e.activity);
  const nudge = new ObjectAnimator({ target: first, propertyName: 'translationX', values: [0, 16] });
  nudge.target = second;
  console.log(nudge.target === second);
});
```

**结果**：控制台输出 `true`。下一次 `start()` 改的是 `second`。

## 对应的 Android API

`ObjectAnimator.setTarget(Object)` 和 `getTarget()`。Java 的目标可以是任何对象；JS 里只能是视图，也不能写 `null`。

## 参见

- [`propertyName`](propertyname.md)：改它的哪个属性
- [原生类](../native-classes.md#视图需要-activity-来创建)：自由和挂上
