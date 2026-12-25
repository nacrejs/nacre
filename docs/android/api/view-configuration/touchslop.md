---
type: reference
native: "android.view.ViewConfiguration#getScaledTouchSlop"
---

# `ViewConfiguration`：`touchSlop` 属性

**`touchSlop`** 只读属性是手指从按下的位置移动多远才算拖动，单位是 dp。没超过这个距离的移动，还算轻点。

## 值

一个数，单位是 [dp](../units.md)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是 [`activity.viewConfiguration`](../activity/viewconfiguration.md) 读出的一份快照里的值，读出来之后不变。页面销毁后再读 `activity.viewConfiguration`，得到的是销毁那一刻的值。
- 在 Pixel 6（Android 17）上是 `8`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const card = new TextView();
  card.text = '拖我';
  e.activity.contentView = card;
  let startX = 0;
  let startY = 0;
  let dragging = false;
  card.addEventListener('touchstart', (t) => {
    startX = t.pointers[0].screenX;
    startY = t.pointers[0].screenY;
    dragging = false;
  });
  card.addEventListener('touchmove', (t) => {
    const p = t.pointers[0];
    const slop = e.activity.viewConfiguration.touchSlop;
    if (!dragging && Math.hypot(p.screenX - startX, p.screenY - startY) > slop) {
      dragging = true;
      console.log('开始拖动');
    }
  });
});
```

**效果**：手指按在 `card` 上轻微挪动，控制台不输出；移动超过 `touchSlop`（Pixel 6 上 8 dp）之后输出一次 `开始拖动`。

## 对应的 Android API

`ViewConfiguration.get(context).getScaledTouchSlop()`。Java 返回像素，这里换成了 dp。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`pagingTouchSlop`](pagingtouchslop.md)：翻页用的距离
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
