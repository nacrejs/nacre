# 做一个能滚动的页面

这一篇讲怎么用 [`ScrollView`](../api/scroll-view.md) 和 [`HorizontalScrollView`](../api/horizontal-scroll-view.md) 制作可滚动内容：添加内容子视图、监听同步 [`ScrollEvent`](../api/scroll-event.md)、用代码滚动或平滑滚动、嵌套滚动与越界效果控制，以及内容里的手势防拦截。

滚动容器继承自 [`FrameLayout`](../api/frame-layout.md)，通过 `addView()` 放入唯一的内容视图（通常是 [`LinearLayout`](../api/linear-layout.md)）。所有滚动位置与速度的单位均为**原生物理像素（`px`）**。

## 推荐的做法

- **用 `addView()` 向 `ScrollView` 添加一个容器子视图。** 例如竖排的 `LinearLayout`，再往 `LinearLayout` 里放各段内容；`ScrollView` 只能有一个直接子视图。
- **长列表或不确定条目数请用 [`RecyclerView`](../api/recycler-view.md)。** `ScrollView` 会一次性构建所有子视图；`RecyclerView` 只创建可见项并复用视图，见[做一个列表](lists.md)。
- **把系统栏边衬设在内容的内边距上，或将 `clipToPadding` 设为 `false`。** 这样第一行和最后一行不会被状态栏或导航条遮挡。
- **内容里的可拖控件需要独占触摸时**，在 `touchstart` 里调用 `view.requestDisallowInterceptTouchEvent(true)`。

## 第一个例子

从空白 App 开始：在竖直 `ScrollView` 里放 50 段文字，并用系统栏高度作为内容区的上下内边距。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const scroller = new ScrollView(activity);
  const column = new LinearLayout(activity);
  column.orientation = 'vertical';
  column.setPadding(toPx(16), 0, toPx(16), 0);

  for (let i = 1; i <= 50; i++) {
    const para = new TextView(activity);
    para.text = '第 ' + i + ' 段。这是一段用来撑高页面的文字。';
    para.setTextSize(0, toPx(18));
    para.setPadding(0, toPx(12), 0, 0);
    column.addView(para, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  }

  scroller.addView(column, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));

  scroller.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    column.setPadding(toPx(16), bars.top, toPx(16), bars.bottom + toPx(12));
  });

  activity.setContentView(scroller);
});
```

**效果**

- 页面显示 50 段文字，顶部避开状态栏，滚动时文字可平滑滑过系统栏下方。
- 滚到底部时最后一段停在导航栏上方。

## 知道现在滚到了哪里

滚动位置改变时，`ScrollView` 与 `HorizontalScrollView` 会**同步**派发 [`scroll`](../api/scroll-event.md) 事件，携带 `scrollX`、`scrollY`、`oldScrollX`、`oldScrollY`（`px`）：

```js
scroller.addEventListener('scroll', (e) => {
  console.log('scrollY:', e.scrollY, 'delta:', e.scrollY - e.oldScrollY);
});
```

- 无论是用户拖动、惯性滑行，还是代码调用 `scrollTo()`、`smoothScrollTo()`，都会同步触发 `scroll`。

## 用代码滚到某个位置

立即跳转（无动画）使用 `scrollTo(x, y)`、`scrollBy(dx, dy)` 或直接写 `scrollY` / `scrollX`：

```js
scroller.scrollTo(0, 240);
scroller.scrollBy(0, 120);
scroller.scrollY = 0;
```

带平滑动画或按方向滚动：

| 方法 | 做什么 |
| --- | --- |
| `smoothScrollTo(x, y)` | 带平滑动画滚到 `(x, y)`（`px`） |
| `smoothScrollBy(dx, dy)` | 带平滑动画相对当前位置偏移 `(dx, dy)`（`px`） |
| `fullScroll(direction)` | 按方向整数常量滚到顶（`33`）或底（`130`） |
| `fling(velocityY)` | 按初始速度（`px`/秒）触发惯性甩动 |

把 `isSmoothScrollingEnabled` 设为 `false` 时，`fullScroll()` 等方向方法会立即到位而不播放动画。

## 横着滚动

横向滚动使用 [`HorizontalScrollView`](../api/horizontal-scroll-view.md)，内部放入横排的 `LinearLayout`：

```js
const hsv = new HorizontalScrollView(activity);
const tags = new LinearLayout(activity);
tags.orientation = 'horizontal';

for (let i = 1; i <= 20; i++) {
  const tag = new TextView(activity);
  tag.text = '标签 ' + i;
  tag.setPadding(24, 16, 24, 16);
  tags.addView(tag, new LinearLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
}

hsv.addView(tags, new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
hsv.smoothScrollTo(300, 0);
```

- `HorizontalScrollView` 的 `fling(velocityX)` 与 `fullScroll(17 / 66)` 对应水平方向。

## 内容很短时铺满

默认情况下内容比滚动视口矮时只占内容本身的高度；把 `isFillViewport` 设为 `true`，内容会被拉伸到至少填满视口：

```js
column.background = new ColorDrawable(0xfff4f5fa | 0);
scroller.isFillViewport = true;
```

## 去掉到头之后的效果与嵌套滚动

滚到边界继续拉动时，默认有系统越界效果（EdgeEffect / 拉伸）。关闭它可以设 `overScrollMode = 'never'`：

```js
scroller.overScrollMode = 'never';
scroller.isNestedScrollingEnabled = true;
```

- `overScrollMode` 支持 `'always'`、`'ifContentScrolls'`、`'never'`。
- `isNestedScrollingEnabled` 控制是否参与父容器嵌套滚动。

## 内容里的视图自己处理拖动

如果内容里有一个需要横向或竖向拖动的子视图，在子视图的 `touchstart` 同步回调里请求父容器不要拦截本次触摸：

```js
knob.addEventListener('touchstart', () => {
  knob.requestDisallowInterceptTouchEvent(true);
});
```

也可以通过容器的 `touchIntercept` 策略（`'none'`、`'always'`、`'vertical'`、`'horizontal'`、`'drag'`）或同步 `touchintercept` 事件精确控制拦截条件。

## 参见

- [`ScrollView`](../api/scroll-view.md)
- [`HorizontalScrollView`](../api/horizontal-scroll-view.md)
- [`ScrollEvent`](../api/scroll-event.md)
- [`RecyclerView`](../api/recycler-view.md)
