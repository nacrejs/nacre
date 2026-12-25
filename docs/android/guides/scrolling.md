# 做一个能滚动的页面

这一篇讲怎么用 [`ScrollView`](../api/scroll-view.md) 做一个内容比屏幕长、能上下滚动的页面：放内容，让开系统栏，知道滚到了哪里、到没到底，用代码滚动，横着滚动，以及滚动条、渐隐和到头的效果。

`ScrollView` 只放一个内容视图。内容比 `ScrollView` 高时，用户上下滑动就能看到全部；滚动位置是 [`scrollY`](../api/view/scrolly.md)，单位是 [dp](../api/units.md)。

## 推荐的做法

- **把要滚动的视图放进一个竖排的 `LinearLayout`，再把它写进 `contentView`。** `ScrollView` 没有 `addView()`，只有一个 [`contentView`](../api/scroll-view/contentview.md)。
- **很长、条数不定的列表用 [`RecyclerView`](../api/recycler-view.md)。** `ScrollView` 一次建出全部内容；`RecyclerView` 只建看得见的那几行。见[做一个列表](lists.md)。
- **系统栏的边衬加在内容的内边距上。** `ScrollView` 铺满整个窗口，内容的第一行和最后一行不被状态栏、导航条挡住，滚动时内容从系统栏底下经过。
- **判断到没到头用 [`canScroll()`](../api/view/canscroll.md)。** 不用自己拿 `scrollY` 和内容的高度比。
- **滚动位置可以在放进页面之前写。** 写进去的 `scrollY` 在排完版之后生效。

## 第一个例子

从空白 App 开始：一页 50 段文字，从状态栏下面开始，最后一段停在导航条上面，中间的内容滚动时从状态栏底下经过。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  column.paddingStart = 16;
  column.paddingEnd = 16;
  for (let i = 1; i <= 50; i++) {
    const para = new TextView();
    para.text = '第 ' + i + ' 段。这是一段用来撑高页面的文字。';
    para.textSize = 18;
    para.paddingTop = 12;
    column.addView(para);
  }
  scroller.contentView = column;
  activity.contentView = scroller;

  // 边衬加在内容的内边距上：第一段在状态栏下面，最后一段在导航条上面
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    column.paddingTop = insets.systemBars.top;
    column.paddingBottom = insets.systemBars.bottom + 12;
  });
});
```

**效果**

- 页面上是 50 段文字，第 1 段在状态栏下面。
- 上下滑动可以看到全部；往上滚时，文字从状态栏底下经过。
- 滚到最底下时，第 50 段停在导航条上面。

边衬（窗口边衬）是窗口四条边上被状态栏、导航条这些系统的东西占着的宽度，见[避开系统栏和刘海](window-insets.md)。

单独试下面某一节时，先写这几行，再把那一节的代码接在后面：

```js
const scroller = new ScrollView();
const column = new LinearLayout();
column.orientation = 'vertical';
scroller.contentView = column;
for (let i = 1; i <= 50; i++) {
  const row = new TextView();
  row.text = '第 ' + i + ' 行';
  row.textSize = 20;
  column.addView(row);
}
```

`scroller` 要放进页面才能滚动，比如在 `activitycreate` 里写 `e.activity.contentView = scroller`。

## 知道现在滚到了哪里

滚动位置变了时，`ScrollView` 派发 [`scroll`](../api/view/scroll-event.md) 事件。事件不带位置，在监听器里读 `scrollY`：

```js
scroller.addEventListener('scroll', () => {
  console.log('滚到了', scroller.scrollY, 'dp');
});
```

**效果**：用户上下滑动时，控制台不停输出当前的滚动位置。

- 不管是谁改的位置都派发：用户的手指、代码写 `scrollY`、带动画的滚动。带动画的滚动一路上派发很多次。
- 在稍后派发，不在写 `scrollY` 的那一行里当场派发。
- 位置没变时不派发。

## 知道滚到了底

[`canScroll('down')`](../api/view/canscroll.md) 是 `false` 时，已经滚到最底下了。在 `scroll` 的监听器里判断：

```js
let loading = false;
scroller.addEventListener('scroll', () => {
  if (loading || scroller.canScroll('down') !== false) return;
  loading = true;
  const more = new TextView();
  more.text = '更多内容';
  more.textSize = 20;
  column.addView(more);
  loading = false;
});
```

**效果**：用户滚到最底下时，内容末尾多出一行「更多内容」，又能接着往下滚。

`canScroll()` 的方向是 `'up'`、`'down'`、`'left'`、`'right'`。滚到最上面时 `canScroll('up')` 是 `false`。`scroller` 自由时，`canScroll()` 是 `null`。

## 用代码滚到某个位置

写 `scrollY`，当场滚到那里，没有动画：

```js
scroller.scrollY = 0;
```

**效果**：`scroller` 马上回到最上面。

要带动画，用 [`smoothScrollTo()`](../api/scroll-view/smoothscrollto.md)：

```js
scroller.smoothScrollTo(600);
```

**效果**：`scroller` 带着动画滚到 600 dp 的位置。到了之后读 `scrollY` 正好是 600。

超出内容范围的位置被限制住：写负数得到 0，写很大的数停在最底下。

还有几个按方向滚的方法，要 `scroller` 在页面上才能调：

| 方法 | 做什么 |
| --- | --- |
| [`fullScroll('up')`](../api/scroll-view/fullscroll.md)、`fullScroll('down')` | 滚到最上面、最下面 |
| [`pageScroll('up')`](../api/scroll-view/pagescroll.md)、`pageScroll('down')` | 往上、往下翻一页 |
| [`arrowScroll('up')`](../api/scroll-view/arrowscroll.md)、`arrowScroll('down')` | 往上、往下滚一小段 |
| [`fling(velocityY)`](../api/scroll-view/fling.md) | 以一个初速度（dp/秒）甩出去，慢慢停下 |

前三个默认带动画；把 [`isSmoothScrollingEnabled`](../api/scroll-view/issmoothscrollingenabled.md) 设成 `false`，它们当场到位。

```js
const toTop = new TextView();
toTop.text = '回到顶部';
toTop.addEventListener('click', () => {
  scroller.fullScroll('up');
});
```

**效果**：`scroller` 和 `toTop` 都放进页面后，点「回到顶部」，`scroller` 带着动画滚到最上面。

## 让某个视图滚进屏幕

[`scrollToDescendant()`](../api/scroll-view/scrolltodescendant.md) 滚到内容里的某个视图露出来为止：

```js
const target = column.children[39];
if (target !== undefined) scroller.scrollToDescendant(target);
```

**效果**：`scroller` 滚到第 40 行露出来的位置。

`scroller` 还没放进页面时也能调：先记下来，放进页面、排完版之后再滚过去。在那之前又写了 `scrollY` 的，以写的 `scrollY` 为准。

## 拿下来再放回去

把 `ScrollView` 从页面上拿下来（比如换到另一屏内容）时，那一刻的滚动位置留在 `scrollY` 里。再放回页面，排完版之后滚回这个位置：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.contentView = scroller;

  const other = new TextView();
  other.text = '另一屏';
  // 用户滚了一会儿之后，换成另一屏
  setTimeout(() => {
    activity.contentView = other;
    console.log('拿下来时在', scroller.scrollY);
    // 再换回来：回到刚才的位置
    setTimeout(() => { activity.contentView = scroller; }, 2000);
  }, 5000);
});
```

**效果**：5 秒后换成「另一屏」，控制台输出拿下来时的滚动位置；再过 2 秒换回来，`scroller` 停在刚才的位置。

## 横着滚动

横着滚用 [`HorizontalScrollView`](../api/horizontal-scroll-view.md)，内容放进一个横排的 `LinearLayout`（`LinearLayout` 默认就是横排）。滚动位置是 [`scrollX`](../api/view/scrollx.md)：

```js
const strip = new HorizontalScrollView();
const tags = new LinearLayout();
for (let i = 1; i <= 20; i++) {
  const tag = new TextView();
  tag.text = '标签 ' + i;
  tag.textSize = 18;
  tag.paddingStart = 12;
  tag.paddingEnd = 12;
  tags.addView(tag);
}
strip.contentView = tags;
column.addView(strip, { index: 0 });
```

**效果**：`scroller` 的最上面多了一排标签，左右滑动能看到全部；上下滑动时整页照常滚动。

`HorizontalScrollView` 的方法和 `ScrollView` 一样，方向换成 `'left'`、`'right'`：`smoothScrollTo(x)`、`fullScroll('right')`、`fling(velocityX)`。

## 内容很短时铺满

内容比 `ScrollView` 矮时，默认内容多高就多高，下面空着。要让内容的背景铺到底，把 [`isFillViewport`](../api/scroll-view/isfillviewport.md) 设成 `true`：

```js
column.background = new ColorDrawable('#f4f5fa');
scroller.isFillViewport = true;
```

**效果**：内容只有几行时，`column` 也被拉到和 `scroller` 一样高，背景色铺到底；内容比 `scroller` 高时照常滚动。

## 让内容滚到系统栏底下

第一个例子把边衬加在内容的内边距上，内容滚动时自然从系统栏底下经过。也可以把边衬加在 `ScrollView` 自己的内边距上，这时要把 [`clipToPadding`](../api/scroll-view/cliptopadding.md) 设成 `false`，不然内容滚到内边距里就被切掉：

```js
scroller.clipToPadding = false;
scroller.paddingTop = 48;
scroller.paddingBottom = 24;
```

**效果**：内容一开始在上面 48 dp 以下；往上滚时，内容一直画到 `scroller` 的顶边，不在 48 dp 处被切掉。

实际的数值从页面的 `windowInsets` 读，见第一个例子。

## 显示滚动条

`ScrollView` 默认不画滚动条。要显示，打开 [`isVerticalScrollBarEnabled`](../api/view/isverticalscrollbarenabled.md)，再给滑块一个 [`Drawable`](../api/drawable.md)：视图默认没有滑块，只打开看不见。

```js
scroller.isVerticalScrollBarEnabled = true;
const thumb = new GradientDrawable();
thumb.color = '#33333380';
thumb.cornerRadius = 2;
scroller.verticalScrollbarThumbDrawable = thumb;
scroller.scrollBarSize = 4;
// 不滚动时渐渐消失
scroller.isScrollbarFadingEnabled = true;
```

**效果**：滚动时右边出现一个 4 dp 宽的半透明圆角滑块，停下 300 毫秒后开始变淡，250 毫秒后消失。

还能设轨道（[`verticalScrollbarTrackDrawable`](../api/view/verticalscrollbartrackdrawable.md)）、放在左边还是右边（[`verticalScrollbarPosition`](../api/view/verticalscrollbarposition.md)）、画在内边距里面还是外面（[`scrollBarStyle`](../api/view/scrollbarstyle.md)）。

## 让边上的内容渐渐变淡

[`isVerticalFadingEdgeEnabled`](../api/view/isverticalfadingedgeenabled.md) 让内容在上下两边渐渐变淡，提示那边还有内容；渐隐的长度是 [`fadingEdgeLength`](../api/view/fadingedgelength.md)：

```js
scroller.isVerticalFadingEdgeEnabled = true;
scroller.fadingEdgeLength = 32;
```

**效果**：还能往下滚时，内容在底边的 32 dp 里渐渐变淡；滚过顶部之后上边也一样。

另一种提示是 [`scrollIndicators`](../api/view/scrollindicators.md)：在还能滚过去的那条边上画一条细线。

## 去掉到头之后的效果

滚到顶或底之后继续拉，默认有到头的效果：从 Android 12 起内容被拉长，松手弹回；Android 11 上是边上亮起一片光。不要这个效果，把 [`overScrollMode`](../api/view/overscrollmode.md) 设成 `'never'`：

```js
scroller.overScrollMode = 'never';
```

**效果**：滚到头之后再拉，内容不动。

Android 11 上那片光的颜色用 [`topEdgeEffectColor`](../api/scroll-view/topedgeeffectcolor.md)、[`bottomEdgeEffectColor`](../api/scroll-view/bottomedgeeffectcolor.md) 设。

## 内容里的视图自己处理拖动

内容里的一个视图听着触摸事件（[`touchstart`](../api/view/touchstart-event.md) 这些）时，用户在它上面上下拖动，`ScrollView` 中途接过这次拖动去滚动：那个视图收到 [`touchcancel`](../api/view/touchcancel-event.md)，收不到 `touchend`。

要那个视图自己处理拖动（比如一个能拖的滑块），把它的 [`disallowsParentIntercept`](../api/view/disallowsparentintercept.md) 设成 `true`：

```js
const knob = new TextView();
knob.text = '在这里拖动';
knob.paddingTop = 40;
knob.paddingBottom = 40;
knob.disallowsParentIntercept = true;
knob.addEventListener('touchmove', (e) => {
  const finger = e.pointers[0];
  if (finger !== undefined) console.log('拖到了', finger.y);
});
column.addView(knob, { index: 0 });
```

**效果**：在 `knob` 上拖动时，`ScrollView` 不滚，`knob` 一直收到 `touchmove`，松手时收到 `touchend`。

## 参见

- [`ScrollView`](../api/scroll-view.md)、[`HorizontalScrollView`](../api/horizontal-scroll-view.md)：全部属性和方法
- [`View`](../api/view.md)：`scrollX`、`scrollY`、滚动条、`scroll` 事件
- [避开系统栏和刘海](window-insets.md)：窗口边衬
- [做一个列表](lists.md)：很长的列表用 `RecyclerView`
- [响应触摸和手势](touch.md)：触摸事件和手势
