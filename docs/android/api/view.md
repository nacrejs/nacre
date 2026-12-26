---
type: reference
native: android.view.View
status: partial
---

# `View`

**`View`** 是屏幕上一切东西的基类：一块矩形区域，在页面上占一个位置，可以有背景、能接收触摸。文字、图片、输入框、容器都是 `View` 的子类，这一页的成员它们都有。

`new View()` 本身是一块空的矩形，没有内容。用它做色块、分隔线、留白、点击区域。

视图建出来是[自由](native-classes.md#视图建出来是自由的)的：不属于任何页面，屏幕上看不到。把它放进页面的树（写成页面的 [`contentView`](activity/contentview.md)，或者加进一个已经在页面上的容器）才显示出来。成员分四类，自由时的表现不一样：

- **状态**（内边距、背景、`layout` 这些）：自由时就能写，写进去的值原样读回，放进页面之后生效。
- **页面值**（`frame`、`locationInWindow` 这些排版结果）：自由时是 `null`。
- **动作**（`focus()`、`performClick()` 这些）：自由时抛 `InvalidStateError`。
- **事件**：自由时就能加监听器，放进页面之后开始收到。

详见[原生类](native-classes.md#四类成员)。

**继承关系**：`EventTarget` → `View`

子类：[`ViewGroup`](view-group.md)（[`LinearLayout`](linear-layout.md)、[`FrameLayout`](frame-layout.md)、[`ConstraintLayout`](constraint-layout.md)）、[`TextView`](text-view.md)（[`EditText`](edit-text.md)）、[`ImageView`](image-view.md)、[`ScrollView`](scroll-view.md)、[`HorizontalScrollView`](horizontal-scroll-view.md)、[`RecyclerView`](recycler-view.md)、[`WebView`](web-view.md)。

怎么建视图、搭成树、放进页面，见指南[在屏幕上摆放视图](../guides/views.md)。

## 构造函数

[`View()`](view/constructor.md)

建一个自由的空视图。不收参数。

## 实例属性

长度的单位都是 [dp](units.md)。

树和页面：

| 属性 | 说明 |
| --- | --- |
| [`activity`](view/activity.md) <small>只读</small> | 视图所在的页面，自由时是 `null` |
| [`parent`](view/parent.md) <small>只读</small> | 父视图，没有时是 `null` |

大小和位置：

| 属性 | 说明 |
| --- | --- |
| [`layout`](view/layout.md) | 在父视图里要多大、外边距、权重、靠哪边、约束 |
| [`paddingTop`](view/paddingtop.md) | 上内边距 |
| [`paddingBottom`](view/paddingbottom.md) | 下内边距 |
| [`paddingStart`](view/paddingstart.md) | 起始一边的内边距（从左往右写的语言里是左边） |
| [`paddingEnd`](view/paddingend.md) | 结束一边的内边距（从左往右写的语言里是右边） |
| [`minimumWidth`](view/minimumwidth.md) | 最小宽度 |
| [`minimumHeight`](view/minimumheight.md) | 最小高度 |
| [`frame`](view/frame.md) <small>只读</small> | 排版之后相对父视图的位置和大小 |
| [`locationInWindow`](view/locationinwindow.md) <small>只读</small> | 在窗口里的位置 |
| [`locationOnScreen`](view/locationonscreen.md) <small>只读</small> | 在屏幕上的位置 |

外观：

| 属性 | 说明 |
| --- | --- |
| [`background`](view/background.md) | 画在内容后面的 `Drawable` |
| [`foreground`](view/foreground.md) | 画在内容上面的 `Drawable` |
| [`alpha`](view/alpha.md) | 不透明度，0–1 |
| [`visibility`](view/visibility.md) | 显示、隐藏但占位置、隐藏且不占位置 |
| [`elevation`](view/elevation.md) | 离父视图多高，按轮廓投阴影 |
| [`outlineProvider`](view/outlineprovider.md) | 轮廓从哪来 |
| [`clipToOutline`](view/cliptooutline.md) | 内容是否按轮廓裁掉（比如圆角） |
| [`outlineAmbientShadowColor`](view/outlineambientshadowcolor.md) | 阴影四周散开那部分的颜色 |
| [`outlineSpotShadowColor`](view/outlinespotshadowcolor.md) | 阴影有方向那部分的颜色 |
| [`renderEffect`](view/rendereffect.md) | 加在整个视图上的效果，比如模糊。Android 12 起才有 |
| [`clipBounds`](view/clipbounds.md) | 只画这个矩形里面的部分 |
| [`textAlignment`](view/textalignment.md) | 文字怎么对齐 |

方向（从右往左写的语言）：

| 属性 | 说明 |
| --- | --- |
| [`layoutDirection`](view/layoutdirection.md) | 按哪个方向排版：从左往右还是从右往左 |
| [`textDirection`](view/textdirection.md) | 一段文字按哪个方向排 |

变换（不改排版的位置，只改画在哪）：

| 属性 | 说明 |
| --- | --- |
| [`translationX`](view/translationx.md) | 向右挪多少 |
| [`translationY`](view/translationy.md) | 向下挪多少 |
| [`translationZ`](view/translationz.md) | 在 `elevation` 之上再抬高多少 |
| [`scaleX`](view/scalex.md) | 水平缩放 |
| [`scaleY`](view/scaley.md) | 竖直缩放 |
| [`rotation`](view/rotation.md) | 在屏幕平面里转多少度 |
| [`rotationX`](view/rotationx.md) | 绕水平轴转多少度 |
| [`rotationY`](view/rotationy.md) | 绕竖直轴转多少度 |
| [`pivot`](view/pivot.md) | 缩放和旋转的中心 |
| [`cameraDistance`](view/cameradistance.md) | 绕轴转时，相机离视图多远 |

触摸：

| 属性 | 说明 |
| --- | --- |
| [`isEnabled`](view/isenabled.md) | 是否可用。不可用时收不到触摸和点击 |
| [`allowClickWhenDisabled`](view/allowclickwhendisabled.md) | 不可用时还能不能被点。Android 12 起才有 |
| [`isClickable`](view/isclickable.md) | 是否能被点 |
| [`isLongClickable`](view/islongclickable.md) | 是否能被长按 |
| [`isPressed`](view/ispressed.md) | 是否处在按下的状态 |
| [`isSelected`](view/isselected.md) | 是否是选中的那一个（现在这一页的标签）。写父视图时子视图跟着变 |
| [`disallowsParentIntercept`](view/disallowsparentintercept.md) | 不让父视图（比如滚动视图）把手势抢走 |
| [`filterTouchesWhenObscured`](view/filtertoucheswhenobscured.md) | 被别的窗口挡着时丢掉触摸 |
| [`systemGestureExclusionRects`](view/systemgestureexclusionrects.md) | 从屏幕边缘往里滑时，哪些地方交给视图、不当成返回手势 |
| [`isHapticFeedbackEnabled`](view/ishapticfeedbackenabled.md) | 系统是否为它振动（比如长按时） |
| [`isSoundEffectsEnabled`](view/issoundeffectsenabled.md) | 点击时是否播放点击音 |

屏幕：

| 属性 | 说明 |
| --- | --- |
| [`keepScreenOn`](view/keepscreenon.md) | 这个视图显示着的时候，屏幕不自己熄灭 |
| [`contentSensitivity`](view/contentsensitivity.md) | 内容敏不敏感：共享屏幕和录屏时藏不藏起来。Android 15 起才有 |

焦点：

| 属性 | 说明 |
| --- | --- |
| [`focusable`](view/focusable.md) | 能不能拿到焦点 |
| [`isFocused`](view/isfocused.md) <small>只读</small> | 现在是不是有焦点，自由时是 `null` |

接收内容（粘贴、键盘发来的图片、拖放）：

| 属性 | 说明 |
| --- | --- |
| [`receiveContentMimeTypes`](view/receivecontentmimetypes.md) | 自己会处理的之外，还收哪些类型的内容，比如图片。Android 12 起才有 |

滚动：

| 属性 | 说明 |
| --- | --- |
| [`scrollX`](view/scrollx.md) | 水平滚动位置 |
| [`scrollY`](view/scrolly.md) | 竖直滚动位置 |
| [`overScrollMode`](view/overscrollmode.md) | 滚到头之后还能不能往外拉 |
| [`isNestedScrollingEnabled`](view/isnestedscrollingenabled.md) | 是否和父视图一起参与嵌套滚动 |

滚动条和边缘渐隐：

| 属性 | 说明 |
| --- | --- |
| [`isVerticalScrollBarEnabled`](view/isverticalscrollbarenabled.md) | 显示竖直滚动条 |
| [`isHorizontalScrollBarEnabled`](view/ishorizontalscrollbarenabled.md) | 显示水平滚动条 |
| [`isScrollbarFadingEnabled`](view/isscrollbarfadingenabled.md) | 不滚动时滚动条是否淡出 |
| [`scrollBarFadeDuration`](view/scrollbarfadeduration.md) | 滚动条淡出用多久，毫秒 |
| [`scrollBarDefaultDelayBeforeFade`](view/scrollbardefaultdelaybeforefade.md) | 停止滚动多久之后开始淡出，毫秒 |
| [`scrollBarSize`](view/scrollbarsize.md) | 滚动条的粗细 |
| [`scrollBarStyle`](view/scrollbarstyle.md) | 滚动条画在内边距里面还是外面 |
| [`verticalScrollbarPosition`](view/verticalscrollbarposition.md) | 竖直滚动条在哪一边 |
| [`verticalScrollbarThumbDrawable`](view/verticalscrollbarthumbdrawable.md) | 竖直滚动条的滑块 |
| [`verticalScrollbarTrackDrawable`](view/verticalscrollbartrackdrawable.md) | 竖直滚动条的轨道 |
| [`horizontalScrollbarThumbDrawable`](view/horizontalscrollbarthumbdrawable.md) | 水平滚动条的滑块 |
| [`horizontalScrollbarTrackDrawable`](view/horizontalscrollbartrackdrawable.md) | 水平滚动条的轨道 |
| [`scrollIndicators`](view/scrollindicators.md) | 内容还能往哪边滚时，在那条边上画一条细线 |
| [`isVerticalFadingEdgeEnabled`](view/isverticalfadingedgeenabled.md) | 内容在上下边缘淡出 |
| [`isHorizontalFadingEdgeEnabled`](view/ishorizontalfadingedgeenabled.md) | 内容在左右边缘淡出 |
| [`fadingEdgeLength`](view/fadingedgelength.md) | 淡出的那一段多长 |

无障碍（读屏念什么、怎么念）：

| 属性 | 说明 |
| --- | --- |
| [`contentDescription`](view/contentdescription.md) | 读屏念的名字：它是什么 |
| [`stateDescription`](view/statedescription.md) | 状态的文字，念在名字后面 |
| [`tooltipText`](view/tooltiptext.md) | 长按时显示的一行提示 |
| [`accessibilityPaneTitle`](view/accessibilitypanetitle.md) | 浮层、面板的标题，出现时读屏会念 |
| [`isAccessibilityHeading`](view/isaccessibilityheading.md) | 标成标题，读屏用户可以按标题跳 |
| [`isScreenReaderFocusable`](view/isscreenreaderfocusable.md) | 读屏把它当成一个整体停下来念 |
| [`importantForAccessibility`](view/importantforaccessibility.md) | 读屏会不会停在它上面，能不能看到它里面的内容 |
| [`accessibilityLiveRegion`](view/accessibilityliveregion.md) | 内容变了时读屏要不要自己念出来 |
| [`accessibilityDataSensitive`](view/accessibilitydatasensitive.md) | 对别的无障碍服务藏起来。Android 14 起才有 |
| [`labelFor`](view/labelfor.md) | 它是哪个视图（比如输入框）的标签 |
| [`accessibilityTraversalBefore`](view/accessibilitytraversalbefore.md) | 读屏先念它，再念那个视图 |
| [`accessibilityTraversalAfter`](view/accessibilitytraversalafter.md) | 读屏先念那个视图，再念它 |
| [`accessibilityRole`](view/accessibilityrole.md) | 读屏当它是什么：按钮、开关、复选框…… |
| [`accessibilityRoleDescription`](view/accessibilityroledescription.md) | 读屏念它是什么时用的词：标签页、链接…… |
| [`accessibilityChecked`](view/accessibilitychecked.md) | 读屏念的勾选状态 |
| [`accessibilityExpanded`](view/accessibilityexpanded.md) | 读屏念的展开状态。Android 16 起才有 |
| [`accessibilityRangeInfo`](view/accessibilityrangeinfo.md) | 滑块、进度条的值和上下限 |
| [`accessibilityCollectionInfo`](view/accessibilitycollectioninfo.md) | 容器里的视图排成的列表、表格有几行几列 |
| [`accessibilityCollectionItemInfo`](view/accessibilitycollectioniteminfo.md) | 它在列表、表格的第几行第几列 |
| [`accessibilityActions`](view/accessibilityactions.md) | 读屏在它上面提供哪些操作 |
| [`isAccessibilityFocused`](view/isaccessibilityfocused.md) <small>只读</small> | 读屏的焦点现在在不在它上面，自由时是 `null` |

自动填充（密码管理器这类服务认出表单）：

| 属性 | 说明 |
| --- | --- |
| [`autofillHints`](view/autofillhints.md) | 告诉自动填充服务这个视图里该填什么：用户名、密码、邮箱…… |
| [`importantForAutofill`](view/importantforautofill.md) | 自动填充服务看不看它，以及它里面的视图 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`measure()`](view/measure.md) | 按给的条件量一次要多大 |
| [`animate()`](view/animate.md) | 把几个属性用动画改到新的值，返回 `Promise` |
| [`focus()`](view/focus.md) | 拿到焦点 |
| [`blur()`](view/blur.md) | 放掉焦点 |
| [`findFocus()`](view/findfocus.md) | 查找自己及子树里当前拿到焦点的 JS 视图 |
| [`requestDisallowInterceptTouchEvent()`](view/requestdisallowintercepttouchevent.md) | 在手势进行中动态请求父视图不要拦截或放行拦截 |
| [`canScroll()`](view/canscroll.md) | 还能不能往某个方向滚 |
| [`performClick()`](view/performclick.md) | 用代码点一下 |
| [`performLongClick()`](view/performlongclick.md) | 用代码长按一下 |
| [`performHapticFeedback()`](view/performhapticfeedback.md) | 振动一下 |
| [`playSoundEffect()`](view/playsoundeffect.md) | 播放一种系统的提示音，比如点击声 |
| [`performAccessibilityAction()`](view/performaccessibilityaction.md) | 用代码做一个读屏的操作 |
| [`performReceiveContent()`](view/performreceivecontent.md) | 用代码交给它一份内容，和用户粘贴一样。Android 12 起才有 |

继承自 [`EventTarget`](event-target.md)：[`addEventListener()`](event-target/addeventlistener.md)、[`removeEventListener()`](event-target/removeeventlistener.md)、[`dispatchEvent()`](event-target/dispatchevent.md)。

## 事件

用 `addEventListener()` 监听。

| 事件 | 什么时候派发 |
| --- | --- |
| [`click`](view/click-event.md) | 用户点了视图 |
| [`longclick`](view/longclick-event.md) | 用户长按了视图 |
| [`touchstart`](view/touchstart-event.md) | 手指在视图上按下。事件是 [`MotionEvent`](motion-event.md) |
| [`touchmove`](view/touchmove-event.md) | 手指移动 |
| [`touchend`](view/touchend-event.md) | 手指抬起 |
| [`touchcancel`](view/touchcancel-event.md) | 手势被拿走了（比如被滚动的父视图接管） |
| [`focus`](view/focus-event.md) | 拿到了焦点 |
| [`blur`](view/blur-event.md) | 失去了焦点 |
| [`receivecontent`](view/receivecontent-event.md) | 收到了一份内容：粘贴、键盘发来图片、拖放。事件是 [`ReceiveContentEvent`](receive-content-event.md) |
| [`layoutchange`](view/layoutchange-event.md) | 排版之后，位置或大小变了 |
| [`scroll`](view/scroll-event.md) | 滚动位置变了 |
| [`accessibilityaction`](view/accessibilityaction-event.md) | 用读屏的用户对它做了一个操作。事件是 [`AccessibilityActionEvent`](accessibility-action-event.md) |
| [`accessibilityfocus`](view/accessibilityfocus-event.md) | 读屏的焦点移到它上面 |
| [`accessibilityblur`](view/accessibilityblur-event.md) | 读屏的焦点离开它 |

不认识的事件名不报错，当成自定义的事件，用 `dispatchEvent()` 派发。

## 示例

### 一块色块和一条分隔线

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  const header = new View();
  header.layout = { width: 'matchParent', height: 120 };
  header.background = new ColorDrawable('#1e88e5');

  const divider = new View();
  divider.layout = { width: 'matchParent', height: 1, margin: { top: 16 } };
  divider.background = new ColorDrawable('#e0e0e0');

  root.addView(header);
  root.addView(divider);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });
});
```

**效果**：状态栏下面是一块和屏幕一样宽、120 dp 高的蓝色色块，再往下 16 dp 是一条 1 dp 高的浅灰线。

### 一块能点的区域

```js
const card = new FrameLayout();
card.paddingTop = 16;
card.paddingBottom = 16;
card.paddingStart = 16;
card.paddingEnd = 16;
card.background = new ColorDrawable('#f5f5f5');
const title = new TextView();
title.text = '账户与安全';
card.addView(title);
card.addEventListener('click', () => {
  console.log('打开账户与安全');
});
```

**效果**：`card` 放进页面后，点卡片，包括四周 16 dp 的内边距，控制台输出「打开账户与安全」。点在文字上也算点卡片：`title` 没有 `click` 监听器，这一下交给卡片。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new View(context)` | `new View()` |
| `view.setPaddingRelative(16, 8, 16, 8)`（像素） | `view.paddingStart = 16; view.paddingTop = 8; …`（dp） |
| `view.setLayoutParams(new LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))` | `view.layout = { width: 'matchParent', height: 'wrapContent' }` |
| `view.getLeft()`、`getTop()`、`getWidth()`、`getHeight()` | `view.frame` |
| `view.getLocationInWindow(xy)` | `view.locationInWindow` |
| `view.setVisibility(View.GONE)` | `view.visibility = 'gone'` |
| `view.setBackgroundColor(Color.parseColor("#1e88e5"))` | `view.background = new ColorDrawable('#1e88e5')` |
| `view.setOnClickListener(listener)` | `view.addEventListener('click', listener)` |
| `view.addOnLayoutChangeListener(listener)` | `view.addEventListener('layoutchange', listener)` |
| `view.setKeepScreenOn(true)` | `view.keepScreenOn = true` |
| `view.setAutofillHints(View.AUTOFILL_HINT_PASSWORD)` | `view.autofillHints = ['password']` |
| `view.setOnReceiveContentListener(mimeTypes, listener)` | `view.receiveContentMimeTypes = mimeTypes`，加上 `view.addEventListener('receivecontent', listener)` |
| `view.setLayoutDirection(View.LAYOUT_DIRECTION_RTL)` | `view.layoutDirection = 'rtl'` |
| `view.setClipBounds(new Rect(0, 0, 200, 100))`（像素） | `view.clipBounds = { x: 0, y: 0, width: 200, height: 100 }`（dp） |
| `view.getParent()` | `view.parent` |
| `view.getContext()` | `view.activity` |
| `view.setId(…)`、`findViewById(…)` | 直接拿着 JS 对象 |

- Java 建视图要传页面；这里 `new` 不收参数，放进哪个页面的树才属于哪个页面。
- 长度都是 dp，不是像素。
- 水平方向只有 start、end，没有 left、right：`setPadding()` 写成四个 `padding*` 属性。
- Java 的 getter、setter 合成一个属性：`setAlpha()` / `getAlpha()` 是 `alpha`。

## 参见

- [在屏幕上摆放视图](../guides/views.md)：建视图、搭树、放进页面、隐藏和移除
- [用布局容器排版](../guides/layouts.md)：`LinearLayout`、`FrameLayout`、`ConstraintLayout`
- [原生类](native-classes.md)：自由和挂上、四类成员、继承
- [单位](units.md)：dp
