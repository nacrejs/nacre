---
type: reference
native: android.view.View
---

# `View`

**`View`** 是屏幕上一切界面的基类：一块占位的矩形区域，使用原生物理像素（`px`）表示位置、大小和内边距，支持背景、变换、焦点、无障碍以及触摸和点击事件。

所有视图（[`ViewGroup`](view-group.md)、[`LinearLayout`](linear-layout.md)、[`FrameLayout`](frame-layout.md)、[`ConstraintLayout`](constraint-layout.md)、[`ScrollView`](scroll-view.md)、[`TextView`](text-view.md)、[`EditText`](edit-text.md)、[`ImageView`](image-view.md)、[`RecyclerView`](recycler-view.md)、[`WebView`](web-view.md) 等）都继承自 `View`。

**继承关系**：[`EventTarget`](event-target.md) → `View`

怎么构建视图树并挂载到页面上，见指南[在屏幕上摆放视图](../guides/views.md)。

## 构造函数

```js
new View(activity)
```

- `activity`：[`Activity`](activity.md)。必传，传其他值或省略抛 `TypeError`。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `generateViewId()` | 生成一个正整数且在当前进程内唯一的视图 ID，常用于 [`ConstraintLayout`](constraint-layout.md) 约束引用 |

## 实例属性

长度、位置、大小和内边距的单位均为原生物理像素（`px`）；可通过 `activity.density` 获取屏幕密度自行换算。

标识、尺寸与布局：

| 属性 | 说明 |
| --- | --- |
| `id` | 视图的整数 ID，配合 `View.generateViewId()` 与 `ConstraintLayout.getViewById()` 使用 |
| `parent` <small>只读</small> | 父视图 [`View`](view.md)，未挂载或父节点不是 `View` 时为 `null` |
| `layoutParams` | 父容器使用的布局参数 [`LayoutParams`](layout-params.md)（或其子类）实例，或 `null` |
| `width` <small>只读</small> | 排版后的实际宽度（`px`） |
| `height` <small>只读</small> | 排版后的实际高度（`px`） |
| `measuredWidth` <small>只读</small> | 最近一次测量得到的宽度（`px`） |
| `measuredHeight` <small>只读</small> | 最近一次测量得到的高度（`px`） |
| `left` | 相对父视图左边的坐标（`px`） |
| `top` | 相对父视图顶边的坐标（`px`） |
| `right` | 相对父视图右边的坐标（`px`） |
| `bottom` | 相对父视图底边的坐标（`px`） |
| `minimumWidth` | 最小宽度（`px`） |
| `minimumHeight` | 最小高度（`px`） |
| `paddingLeft` <small>只读</small> | 左内边距（`px`），通过 `setPadding()` 设置 |
| `paddingTop` <small>只读</small> | 上内边距（`px`），通过 `setPadding()` 设置 |
| `paddingRight` <small>只读</small> | 右内边距（`px`），通过 `setPadding()` 设置 |
| `paddingBottom` <small>只读</small> | 下内边距（`px`），通过 `setPadding()` 设置 |
| `rootWindowInsets` <small>只读</small> | 从根视图获取的当前 [`WindowInsets`](window-insets.md)，尚未挂载时为 `null` |

外观与图形变换：

| 属性 | 说明 |
| --- | --- |
| `visibility` | 可见性：`'visible'`、`'invisible'` 或 `'gone'` |
| `alpha` | 不透明度，范围 `0` 到 `1` |
| `elevation` | 阴影高度（`px`） |
| `clipToOutline` | 是否按轮廓裁切绘制内容 |
| `background` | 背景 [`Drawable`](drawable.md)，或 `null` |
| `foreground` | 前景 [`Drawable`](drawable.md)，或 `null` |
| `backgroundTintList` | 背景着色 [`ColorStateList`](color-state-list.md)，或 `null` |
| `foregroundTintList` | 前景着色 [`ColorStateList`](color-state-list.md)，或 `null` |
| `translationX` | 水平绘制偏移（`px`） |
| `translationY` | 竖直绘制偏移（`px`） |
| `scaleX` | 水平缩放比例 |
| `scaleY` | 竖直缩放比例 |
| `rotation` | 平面旋转角度（度） |
| `pivotX` | 旋转与缩放的轴心 X 坐标（`px`） |
| `pivotY` | 旋转与缩放的轴心 Y 坐标（`px`） |
| `textAlignment` | 文本对齐方式：`'inherit'`、`'gravity'`、`'textStart'`、`'textEnd'`、`'center'`、`'viewStart'`、`'viewEnd'` |

交互、焦点与滚动：

| 属性 | 说明 |
| --- | --- |
| `isEnabled` | 是否启用；禁用后不响应用户点击与触摸 |
| `isClickable` | 是否可点击 |
| `isLongClickable` | 是否可长按 |
| `isFocusable` <small>只读</small> | 是否可获取焦点，通过 `setFocusable()` 设置 |
| `isFocusableInTouchMode` | 在触摸模式下是否可获取焦点 |
| `isFocused` <small>只读</small> | 当前是否拥有焦点 |
| `isPressed` | 是否处于按下状态 |
| `isSelected` | 是否处于选中状态 |
| `isHapticFeedbackEnabled` | 是否允许触发触觉反馈 |
| `scrollX` | 水平滚动偏移（`px`） |
| `scrollY` | 竖直滚动偏移（`px`） |
| `overScrollMode` | 越界滚动模式：`'always'`、`'ifContentScrolls'` 或 `'never'` |
| `isNestedScrollingEnabled` | 是否启用嵌套滚动 |

屏幕、自动填充、内容接收与无障碍：

| 属性 | 说明 |
| --- | --- |
| `keepScreenOn` | 该视图可见时是否保持屏幕常亮 |
| `autofillHints` | 自动填充提示数组（只读快照写入后生效） |
| `importantForAutofill` | 是否参与自动填充 |
| `receiveContentMimeTypes` | 可通过拖放/粘贴接收的 MIME 类型数组（Android 12 起可用） |
| `contentDescription` | 无障碍朗读描述文本，或 `null` |
| `stateDescription` | 无障碍状态描述文本，或 `null` |
| `tooltipText` | 长按或悬停提示文本，或 `null` |
| `accessibilityPaneTitle` | 无障碍面板标题，或 `null` |
| `isAccessibilityHeading` | 是否标记为无障碍标题 |
| `isScreenReaderFocusable` | 屏幕阅读器是否可将此视图作为整体聚焦 |
| `accessibilityLiveRegion` | 无障碍实时区域播报策略 |
| `accessibilityDataSensitive` | 无障碍数据敏感性（Android 14 起可用） |
| `labelFor` | 指向被该视图标注的目标 `View`，或 `null` |
| `accessibilityTraversalBefore` | 无障碍焦点遍历顺序：位于指定 `View` 之前 |
| `accessibilityTraversalAfter` | 无障碍焦点遍历顺序：位于指定 `View` 之后 |
| `importantForAccessibility` | 对无障碍服务的重要性 |
| `accessibilityRole` | 无障碍语义角色，或 `null` |
| `accessibilityChecked` | 无障碍勾选状态：`boolean \| 'partial' \| null` |
| `accessibilityActions` | 自定义与标准无障碍操作列表 |
| `accessibilityRoleDescription` | 无障碍角色自定义说明文本，或 `null` |
| `accessibilityRangeInfo` | 无障碍范围信息，或 `null` |
| `accessibilityExpanded` | 无障碍展开状态（Android 16 起可用） |
| `accessibilityCollectionInfo` | 无障碍集合容器信息，或 `null` |
| `accessibilityCollectionItemInfo` | 无障碍集合子项信息，或 `null` |
| `isAccessibilityFocused` <small>只读</small> | 当前是否拥有无障碍焦点 |

## 实例方法

继承 [`EventTarget`](event-target.md) 的 `addEventListener()`、`removeEventListener()`、`dispatchEvent()`。

布局、绘制与内边距：

| 方法 | 说明 |
| --- | --- |
| `setPadding(left, top, right, bottom)` | 一次设置四边内边距（`px`） |
| `setBackgroundColor(color)` | 直接设置 32 位 ARGB 整数背景颜色（等价于设置纯色背景） |
| `measure(widthMeasureSpec, heightMeasureSpec)` | 按 [`ViewMeasureSpec`](view-measure-spec.md) 测量规格执行一次测量，随后可读 `measuredWidth` / `measuredHeight` |
| `getLocationInWindow()` | 返回视图左上角相对当前窗口的坐标二元组 `[x, y]`（`px`） |
| `invalidate()` | 请求重绘当前视图 |
| `requestLayout()` | 请求重新测量并排版 |
| `bringToFront()` | 将当前视图移到父容器子视图顺序的最前面（Z 轴最上层） |
| `requestApplyInsets()` | 请求系统重新分发窗口边衬（触发 `insetschange`） |

交互、焦点与触觉：

| 方法 | 说明 |
| --- | --- |
| `hasOnClickListeners()` | 返回是否注册了点击监听 |
| `hasOnLongClickListeners()` | 返回是否注册了长按监听 |
| `performClick()` | 以代码触发一次点击（需可点击或有监听器时返回 `true`） |
| `performLongClick()` | 以代码触发一次长按 |
| `setFocusable(focusable)` | 设置视图是否可获取焦点 |
| `requestFocus()` | 请求获取输入焦点，成功返回 `true` |
| `clearFocus()` | 清除当前输入焦点 |
| `findFocus()` | 在自身及子树中查找当前拥有焦点的 `View` |
| `requestDisallowInterceptTouchEvent(disallow)` | 在当前手势期间请求父容器不要拦截触摸事件 |
| `performHapticFeedback(feedback, options?)` | 触发指定类型的触觉反馈，返回是否执行成功 |

滚动与动画：

| 方法 | 说明 |
| --- | --- |
| `scrollTo(x, y)` | 立即将内容滚动到 `(x, y)`（`px`） |
| `scrollBy(dx, dy)` | 在当前滚动位置上偏移 `(dx, dy)`（`px`） |
| `animate(to, options?)` | 对属性执行属性动画，返回 `Promise<boolean>` |

无障碍与内容接收：

| 方法 | 说明 |
| --- | --- |
| `performAccessibilityAction(action, arguments?)` | 触发指定无障碍操作 |
| `performReceiveContent(options)` | 触发内容接收处理（Android 12 起可用） |

## 事件

| 事件 | 事件类 | 什么时候派发 |
| --- | --- | --- |
| `click` | [`Event`](event.md) | 视图被点击时**异步**派发到下一轮事件循环 |
| `longclick` | [`Event`](event.md) | 视图被长按时**同步**派发，调 `preventDefault()` 表示已消费长按 |
| `touchstart` | [`MotionEvent`](motion-event.md) | 手指按下时**同步**派发，调 `preventDefault()` 拦截视图默认触摸处理 |
| `touchmove` | [`MotionEvent`](motion-event.md) | 手指移动时**同步**派发，可调用 `preventDefault()` |
| `touchend` | [`MotionEvent`](motion-event.md) | 手指抬起时**同步**派发，可调用 `preventDefault()` |
| `touchcancel` | [`MotionEvent`](motion-event.md) | 触摸手势被取消时**同步**派发，可调用 `preventDefault()` |
| `focus` | [`Event`](event.md) | 视图获得焦点时异步派发 |
| `blur` | [`Event`](event.md) | 视图失去焦点时异步派发 |
| `layout` | [`Event`](event.md) | 视图完成排版且位置或尺寸发生变化时**同步**派发（不可取消） |
| `scroll` | [`ScrollEvent`](scroll-event.md) | 视图滚动位置改变时**同步**派发（不可取消） |
| `insetschange` | `WindowInsetsEvent` | 系统分发窗口边衬时派发，带 `event.insets`（[`WindowInsets`](window-insets.md)） |
| `receivecontent` | [`ReceiveContentEvent`](receive-content-event.md) | 视图接收粘贴或拖放内容时派发 |
| `accessibilityaction` | [`AccessibilityActionEvent`](accessibility-action-event.md) | 无障碍服务执行操作时派发 |
| `accessibilityfocus` | [`Event`](event.md) | 获得无障碍焦点时派发 |
| `accessibilityblur` | [`Event`](event.md) | 失去无障碍焦点时派发 |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const box = new View(activity);
  box.background = new ColorDrawable(0xff1e88e5 | 0);
  box.isClickable = true;
  box.addEventListener('click', () => {
    box.alpha = box.alpha < 1 ? 1 : 0.5;
  });

  root.addView(box, new LinearLayoutParams(240, 240));
  activity.setContentView(root);
});
```

## 对应的 Android API

`android.view.View`。所有坐标、尺寸与内边距均直接对应原生 `px`，不做隐式密度缩放；构造函数必须传入 `Activity`。

## 参见

- [`ViewGroup`](view-group.md)
- [`LayoutParams`](layout-params.md)
- [`ScrollEvent`](scroll-event.md)
- [`MotionEvent`](motion-event.md)
- [在屏幕上摆放视图](../guides/views.md)
