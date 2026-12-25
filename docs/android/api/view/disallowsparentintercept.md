---
type: reference
native: "android.view.ViewParent#requestDisallowInterceptTouchEvent"
---

# `View`：`disallowsParentIntercept` 属性

**`disallowsParentIntercept`** 属性表示手势开始后，上面的父视图能不能把手势拿走。

能滚动的父视图（比如 [`ScrollView`](../scroll-view.md)）发现手指在滚动的方向上移动，会在手势中途把它拿走、自己滚动：手指下面的子视图收到 [`touchcancel`](touchcancel-event.md)，之后收不到 [`touchend`](touchend-event.md)。这个属性是 `true` 时，手指按在这个视图上的那一刻，它告诉上面的每一层父视图这一次手势不许拿走：子视图照常收到 [`touchmove`](touchmove-event.md) 和 `touchend`，父视图不滚动。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- 它在手指按下的那一刻起作用，管的是这一次手势。手势进行中改它，从下一次按下开始生效。
- 手指要按在这个视图上才起作用。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  scroller.contentView = column;

  const slider = new TextView();
  slider.text = '在这里上下拖动';
  slider.paddingTop = 40;
  slider.paddingBottom = 40;
  slider.disallowsParentIntercept = true;
  slider.addEventListener('touchmove', (t) => console.log(t.pointers[0].y.toFixed(1)));
  slider.addEventListener('touchend', () => console.log('松手'));
  column.addView(slider);

  for (let i = 0; i < 30; i++) {
    const row = new TextView();
    row.text = '第 ' + (i + 1) + ' 行';
    row.paddingTop = 12;
    row.paddingBottom = 12;
    column.addView(row);
  }
  e.activity.contentView = scroller;
});
```

**效果**：按在 `slider` 上往上拖，控制台一直输出手指的位置，松手时输出 `松手`，列表不滚动。在别的行上往上拖，列表照常滚动。没写 `disallowsParentIntercept` 时，在 `slider` 上往上拖一小段，列表就开始滚动，`slider` 收到 `touchcancel`、没有 `松手`。在 Pixel 6（Android 17）上，往上划 400 像素：没写时 `ScrollView` 滚了 521 像素，写了之后没滚。

## 对应的 Android API

`ViewParent.requestDisallowInterceptTouchEvent(true)`。Java 是子视图在手势中途调父视图的方法，每次按下时系统清掉；这里是子视图上的一个状态，运行时在每次按下的那一刻替它调。

## 参见

- [`touchcancel` 事件](touchcancel-event.md)
- [`ScrollView`](../scroll-view.md)
- [响应触摸和手势](../../guides/touch.md#在能滚动的容器里拖动)
