---
type: reference
native: android.widget.HorizontalScrollView
status: partial
---

# `HorizontalScrollView`

**`HorizontalScrollView`** 表示一块能横着滚动的区域。它里面放一个内容视图；内容比它宽时，用户左右滑动就能看到全部内容。

`HorizontalScrollView` 只放一个内容视图，写在 [`contentView`](horizontal-scroll-view/contentview.md) 上，没有 `addView()`。要横着滚动多个视图，先把它们放进一个横排的 [`LinearLayout`](linear-layout.md)，再把这个 `LinearLayout` 当成内容。内容是 `HorizontalScrollView` 的子视图：`content.parent` 是这个 `HorizontalScrollView`。

滚动位置是继承自 [`View`](view.md) 的 [`scrollX`](view/scrollx.md)，单位是 [dp](units.md)。`HorizontalScrollView` 把它限制在内容的范围里：最小 0，最大是内容比它宽出的那一段。它只能横着滚，[`scrollY`](view/scrolly.md) 一直是 0。用户的手指和本页的方法也会改滚动位置，变了时派发 [`scroll`](view/scroll-event.md) 事件。

`HorizontalScrollView` 的属性是[状态](native-classes.md#四类成员)：视图自由时就能写，写进去的值原样读回。`fling()`、`fullScroll()`、`pageScroll()`、`arrowScroll()` 是动作，要放进页面之后才能调。它建出来不带系统主题的样式，各属性的默认值写在各自的成员页上。

竖着滚用 [`ScrollView`](scroll-view.md)。很长的横向列表用 [`RecyclerView`](recycler-view.md)。

**继承关系**：`EventTarget` → [`View`](view.md) → `HorizontalScrollView`

## 构造函数

[`HorizontalScrollView()`](horizontal-scroll-view/constructor.md)

创建一个自由的 `HorizontalScrollView`，没有内容。

## 实例属性

还继承 [`View`](view.md) 的属性。

内容：

| 属性 | 说明 |
| --- | --- |
| [`contentView`](horizontal-scroll-view/contentview.md) | 里面滚动的那一个视图 |
| [`isFillViewport`](horizontal-scroll-view/isfillviewport.md) | 内容比 `HorizontalScrollView` 窄时，把内容拉到和它一样宽 |
| [`clipChildren`](horizontal-scroll-view/clipchildren.md) | 是否裁掉内容超出 `HorizontalScrollView` 的部分 |
| [`clipToPadding`](horizontal-scroll-view/cliptopadding.md) | 是否裁掉内容滚进内边距的部分 |

滚动：

| 属性 | 说明 |
| --- | --- |
| [`isSmoothScrollingEnabled`](horizontal-scroll-view/issmoothscrollingenabled.md) | `fullScroll()` 这几个方法滚动时带不带动画 |
| [`leftEdgeEffectColor`](horizontal-scroll-view/leftedgeeffectcolor.md) | Android 11 上，滚到最左边再拉时那片光的颜色 |
| [`rightEdgeEffectColor`](horizontal-scroll-view/rightedgeeffectcolor.md) | Android 11 上，滚到最右边再拉时那片光的颜色 |

继承自 `View`、和滚动有关的属性：

| 属性 | 说明 |
| --- | --- |
| [`scrollX`](view/scrollx.md) | 横向滚动位置，dp |
| [`overScrollMode`](view/overscrollmode.md) | 滚到头再拉时有没有到头的效果 |
| [`isHorizontalScrollBarEnabled`](view/ishorizontalscrollbarenabled.md) | 画不画横向滚动条 |
| [`horizontalScrollbarThumbDrawable`](view/horizontalscrollbarthumbdrawable.md) | 横向滚动条的滑块 |
| [`horizontalScrollbarTrackDrawable`](view/horizontalscrollbartrackdrawable.md) | 横向滚动条的轨道 |
| [`isScrollbarFadingEnabled`](view/isscrollbarfadingenabled.md) | 不滚动时滚动条渐渐消失 |
| [`scrollIndicators`](view/scrollindicators.md) | 哪几条边画滚动提示线 |
| [`isHorizontalFadingEdgeEnabled`](view/ishorizontalfadingedgeenabled.md) | 左右两边的内容渐隐 |
| [`isNestedScrollingEnabled`](view/isnestedscrollingenabled.md) | 参不参与嵌套滚动 |
| [`touchIntercept`](view-group/touchintercept.md) | 按条件自动从内容视图手里拦截触摸 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`smoothScrollTo()`](horizontal-scroll-view/smoothscrollto.md) | 带动画地滚到一个位置 |
| [`fling()`](horizontal-scroll-view/fling.md) | 以一个初速度甩出去，慢慢停下 |
| [`fullScroll()`](horizontal-scroll-view/fullscroll.md) | 滚到最左边或最右边 |
| [`pageScroll()`](horizontal-scroll-view/pagescroll.md) | 往左或往右翻一页 |
| [`arrowScroll()`](horizontal-scroll-view/arrowscroll.md) | 往左或往右滚一小段 |

还继承 [`View`](view.md) 的方法，比如 [`canScroll()`](view/canscroll.md)：还能不能往左、往右滚。

## 事件

`HorizontalScrollView` 没有自己的事件。常用的是继承自 [`View`](view.md) 的这一个：

| 事件 | 什么时候派发 |
| --- | --- |
| [`scroll`](view/scroll-event.md) | 滚动位置变了 |
| [`touchintercept`](view-group/touchintercept-event.md) | 触摸将要发给内容之前同步派发，调 `preventDefault()` 拦截 |

## 示例

### 一排能横着滚的标签

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingTop = 120;

  const strip = new HorizontalScrollView();
  const row = new LinearLayout();
  for (let i = 1; i <= 20; i++) {
    const tag = new TextView();
    tag.text = '标签 ' + i;
    tag.textSize = 18;
    tag.paddingStart = 12;
    tag.paddingEnd = 12;
    row.addView(tag);
  }
  strip.contentView = row;
  root.addView(strip);
  e.activity.contentView = root;
});
```

**效果**：屏幕上方是一排标签，超出屏幕右边的部分左右滑动就能看到。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new HorizontalScrollView(context)` | `new HorizontalScrollView()` |
| `hsv.addView(content)` | `hsv.contentView = content` |
| `hsv.removeAllViews()` | `hsv.contentView = null` |
| `hsv.scrollTo(x, 0)` | `hsv.scrollX = x` |
| `hsv.smoothScrollTo(x, 0)` | `hsv.smoothScrollTo(x)` |
| `hsv.fullScroll(View.FOCUS_RIGHT)` | `hsv.fullScroll('right')` |
| `hsv.setOnScrollChangeListener(...)` | `hsv.addEventListener('scroll', ...)` |

Java 的 `HorizontalScrollView` 是 `FrameLayout` 的子类；JS 的 `HorizontalScrollView` 直接继承 `View`，只有一个 `contentView`。长度在 Java 里是整像素，在 JS 里是 dp。建的时候不带系统主题的样式。

## 参见

- [做一个能滚动的页面](../guides/scrolling.md#横着滚动)
- [`ScrollView`](scroll-view.md)：竖着滚
- [`View`](view.md)：滚动位置、滚动条和 `scroll` 事件
