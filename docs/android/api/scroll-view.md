---
type: reference
native: android.widget.ScrollView
status: partial
---

# `ScrollView`

**`ScrollView`** 表示一块能竖着滚动的区域。它里面放一个内容视图；内容比它高时，用户上下滑动就能看到全部内容。

`ScrollView` 只放一个内容视图，写在 [`contentView`](scroll-view/contentview.md) 上，没有 `addView()`。要滚动多个视图，先把它们放进一个竖排的 [`LinearLayout`](linear-layout.md)，再把这个 `LinearLayout` 当成内容。内容是 `ScrollView` 的子视图：`content.parent` 是这个 `ScrollView`。

滚动位置是继承自 [`View`](view.md) 的 [`scrollY`](view/scrolly.md)，单位是 [dp](units.md)。`ScrollView` 把它限制在内容的范围里：最小 0，最大是内容比 `ScrollView` 高出的那一段。用户的手指和本页的方法也会改它，变了时派发 [`scroll`](view/scroll-event.md) 事件。

`ScrollView` 的属性是[状态](native-classes.md#四类成员)：视图自由时就能写，写进去的值原样读回。`fling()`、`fullScroll()`、`pageScroll()`、`arrowScroll()` 是动作，要 `ScrollView` 放进页面之后才能调。它建出来不带系统主题的样式，各属性的默认值写在各自的成员页上。

横着滚用 [`HorizontalScrollView`](horizontal-scroll-view.md)。很长的列表用 [`RecyclerView`](recycler-view.md)：它只建看得见的那几行。

**继承关系**：`EventTarget` → [`View`](view.md) → `ScrollView`

怎么用它做一个能滚动的页面，见指南[做一个能滚动的页面](../guides/scrolling.md)。

## 构造函数

[`ScrollView()`](scroll-view/constructor.md)

创建一个自由的 `ScrollView`，没有内容。

## 实例属性

还继承 [`View`](view.md) 的属性。

内容：

| 属性 | 说明 |
| --- | --- |
| [`contentView`](scroll-view/contentview.md) | 里面滚动的那一个视图 |
| [`isFillViewport`](scroll-view/isfillviewport.md) | 内容比 `ScrollView` 矮时，把内容拉到和它一样高 |
| [`clipChildren`](scroll-view/clipchildren.md) | 是否裁掉内容超出 `ScrollView` 的部分 |
| [`clipToPadding`](scroll-view/cliptopadding.md) | 是否裁掉内容滚进内边距的部分 |

滚动：

| 属性 | 说明 |
| --- | --- |
| [`isSmoothScrollingEnabled`](scroll-view/issmoothscrollingenabled.md) | `fullScroll()` 这几个方法滚动时带不带动画 |
| [`topEdgeEffectColor`](scroll-view/topedgeeffectcolor.md) | Android 11 上，滚到顶再拉时那片光的颜色 |
| [`bottomEdgeEffectColor`](scroll-view/bottomedgeeffectcolor.md) | Android 11 上，滚到底再拉时那片光的颜色 |

继承自 `View`、和滚动有关的属性：

| 属性 | 说明 |
| --- | --- |
| [`scrollY`](view/scrolly.md) | 纵向滚动位置，dp |
| [`overScrollMode`](view/overscrollmode.md) | 滚到头再拉时有没有到头的效果 |
| [`isVerticalScrollBarEnabled`](view/isverticalscrollbarenabled.md) | 画不画纵向滚动条 |
| [`verticalScrollbarThumbDrawable`](view/verticalscrollbarthumbdrawable.md) | 纵向滚动条的滑块 |
| [`verticalScrollbarTrackDrawable`](view/verticalscrollbartrackdrawable.md) | 纵向滚动条的轨道 |
| [`isScrollbarFadingEnabled`](view/isscrollbarfadingenabled.md) | 不滚动时滚动条渐渐消失 |
| [`scrollIndicators`](view/scrollindicators.md) | 哪几条边画滚动提示线 |
| [`isVerticalFadingEdgeEnabled`](view/isverticalfadingedgeenabled.md) | 上下两边的内容渐隐 |
| [`isNestedScrollingEnabled`](view/isnestedscrollingenabled.md) | 参不参与嵌套滚动 |
| [`touchIntercept`](view-group/touchintercept.md) | 按条件自动从内容视图手里拦截触摸 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`smoothScrollTo()`](scroll-view/smoothscrollto.md) | 带动画地滚到一个位置 |
| [`fling()`](scroll-view/fling.md) | 以一个初速度甩出去，慢慢停下 |
| [`fullScroll()`](scroll-view/fullscroll.md) | 滚到最上面或最下面 |
| [`pageScroll()`](scroll-view/pagescroll.md) | 往上或往下翻一页 |
| [`arrowScroll()`](scroll-view/arrowscroll.md) | 往上或往下滚一小段 |
| [`scrollToDescendant()`](scroll-view/scrolltodescendant.md) | 滚到让内容里的某个视图露出来 |

还继承 [`View`](view.md) 的方法，比如 [`canScroll()`](view/canscroll.md)：还能不能往上、往下滚。

## 事件

`ScrollView` 没有自己的事件。常用的是继承自 [`View`](view.md) 的这一个：

| 事件 | 什么时候派发 |
| --- | --- |
| [`scroll`](view/scroll-event.md) | 滚动位置变了 |
| [`touchintercept`](view-group/touchintercept-event.md) | 触摸将要发给内容之前同步派发，调 `preventDefault()` 拦截 |

## 和内容里的触摸

内容里的一个视图听着触摸事件（[`touchstart`](view/touchstart-event.md) 这些）时，用户在它上面按下、再上下拖动，`ScrollView` 中途接过这次拖动去滚动：那个视图收到 [`touchcancel`](view/touchcancel-event.md)，不再收到 `touchend`。要那个视图自己处理拖动（比如一个能拖的滑块），把它的 [`disallowsParentIntercept`](view/disallowsparentintercept.md) 设成 `true`：每次按下时它让外层的视图不接过这次手势，`ScrollView` 不滚，那个视图照常收到 `touchend`。见指南[响应触摸和手势](../guides/touch.md)。

## 示例

### 一页能滚动的文字

```js
application.addEventListener('activitycreate', (e) => {
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  column.paddingStart = 16;
  column.paddingEnd = 16;
  for (let i = 1; i <= 40; i++) {
    const para = new TextView();
    para.text = '第 ' + i + ' 段。这是一段用来撑高页面的文字。';
    para.textSize = 18;
    para.paddingTop = 12;
    column.addView(para);
  }
  scroller.contentView = column;
  e.activity.contentView = scroller;
});
```

**效果**：页面上是 40 段文字，超出屏幕的部分上下滑动就能看到。

### 回到顶部

```js
const scroller = new ScrollView();
const toTop = new TextView();
toTop.text = '回到顶部';
toTop.addEventListener('click', () => {
  scroller.smoothScrollTo(0);
});
```

**效果**：`scroller` 和 `toTop` 都放进页面后，点「回到顶部」，`scroller` 带着动画滚回最上面。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new ScrollView(context)` | `new ScrollView()` |
| `sv.addView(content)` | `sv.contentView = content` |
| `sv.removeAllViews()` | `sv.contentView = null` |
| `sv.scrollTo(0, y)` | `sv.scrollY = y` |
| `sv.smoothScrollTo(0, y)` | `sv.smoothScrollTo(y)` |
| `sv.fullScroll(View.FOCUS_DOWN)` | `sv.fullScroll('down')` |
| `sv.setFillViewport(true)` | `sv.isFillViewport = true` |
| `sv.setOnScrollChangeListener(...)` | `sv.addEventListener('scroll', ...)` |

Java 的 `ScrollView` 是 `FrameLayout` 的子类；JS 的 `ScrollView` 直接继承 `View`，只有一个 `contentView`。长度在 Java 里是整像素，在 JS 里是 dp。建的时候不带系统主题的样式。

## 参见

- [做一个能滚动的页面](../guides/scrolling.md)
- [`HorizontalScrollView`](horizontal-scroll-view.md)：横着滚
- [`RecyclerView`](recycler-view.md)：很长的列表
- [`View`](view.md)：滚动位置、滚动条和 `scroll` 事件
