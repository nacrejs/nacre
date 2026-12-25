---
type: reference
native: android.widget.FrameLayout
status: partial
---

# `FrameLayout`

**`FrameLayout`** 是把子视图叠在一起的容器：每个子视图都从容器的左上角（内边距里面）开始摆，按自己的 [`layout.gravity`](view/layout.md#gravity) 靠到某条边或者居中。后加的盖在先加的上面。

页面的根、在内容上面叠一个按钮或一层浮层、把一个视图摆在正中或某个角上，用它。

**继承关系**：`EventTarget` → [`View`](view.md) → [`ViewGroup`](view-group.md) → `FrameLayout`

怎么用它叠视图、摆到角上，见指南[用布局容器排版](../guides/layouts.md)；用它在页面最上层做弹窗和菜单，见[用视图拼弹窗和菜单](../guides/overlays.md)。

## 构造函数

[`FrameLayout()`](frame-layout/constructor.md)

建一个自由的、空的 `FrameLayout`。

## 实例属性

还继承 [`ViewGroup`](view-group.md) 和 [`View`](view.md) 的属性：[`children`](view-group/children.md)、[`clipChildren`](view-group/clipchildren.md)、[`clipToPadding`](view-group/cliptopadding.md)，和 `View` 的 [`layout`](view/layout.md)、四个内边距、[`background`](view/background.md) 等。

| 属性 | 说明 |
| --- | --- |
| [`measureAllChildren`](frame-layout/measureallchildren.md) | 算自己多大时，`'gone'` 的子视图算不算 |

## 实例方法

没有自己的方法。继承 [`ViewGroup`](view-group.md) 的 [`addView()`](view-group/addview.md)、[`removeView()`](view-group/removeview.md)、[`removeAllViews()`](view-group/removeallviews.md)，和 [`View`](view.md) 的方法。

## 事件

没有自己的事件。继承 [`View`](view.md#事件) 的事件。

## 子视图怎么摆

`FrameLayout` 读子视图 [`layout`](view/layout.md) 里的这几项：

| 字段 | 作用 |
| --- | --- |
| `width`、`height` | 子视图多大。没写时是 `'matchParent'` × `'matchParent'`，铺满容器 |
| `margin` | 离它靠着的那条边多远 |
| `gravity` | 靠哪边。两个方向都起作用：`['end', 'bottom']` 是右下角，`['centerHorizontal', 'centerVertical']` 是正中。没写时靠左上（起始的一边和顶边） |

`weight`、`constraints` 不读：子视图在 `FrameLayout` 里写了 `weight`，它不起作用，挪进 `LinearLayout` 之后才起作用。

几个子视图之间互不影响，可以重叠。`FrameLayout` 自己是 `'wrapContent'` 时，和最大的那个子视图（加上外边距）一样大。

后加的子视图画在上面，也先收到触摸：上面的视图在听 `click` 时，下面的视图收不到这一次点击。要调整上下，用 [`addView()`](view-group/addview.md) 把视图挪到前面或后面；有 [`elevation`](view/elevation.md) 的视图画在没有的上面。

## 示例

### 页面的根：内容加一个浮在右下角的按钮

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const content = new LinearLayout();
  content.orientation = 'vertical';

  const add = new View();
  add.layout = { width: 56, height: 56, gravity: ['end', 'bottom'], margin: 16 };
  add.background = new ColorDrawable('#1e88e5');
  add.addEventListener('click', () => {
    console.log('新建');
  });

  root.addView(content);
  root.addView(add);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**效果**：`content` 铺满状态栏和导航栏之间的区域，蓝色方块叠在它上面，离右边 16 dp、离导航栏 16 dp。点方块，控制台输出「新建」。

### 在一块区域的正中放一个提示

```js
const empty = new FrameLayout();
empty.layout = { width: 'matchParent', height: 200 };
const hint = new TextView();
hint.text = '还没有消息';
hint.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['centerHorizontal', 'centerVertical'] };
empty.addView(hint);
```

**效果**：`empty` 放进页面后，「还没有消息」在这块 200 dp 高的区域正中。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new FrameLayout(context)` | `new FrameLayout()` |
| `new FrameLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT, Gravity.END \| Gravity.BOTTOM)` | `child.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['end', 'bottom'] }` |
| `params.gravity = Gravity.CENTER` | `child.layout.gravity = ['centerHorizontal', 'centerVertical']` |
| `fl.setMeasureAllChildren(true)` | `fl.measureAllChildren = true` |

## 参见

- [用布局容器排版](../guides/layouts.md)
- [用视图拼弹窗和菜单](../guides/overlays.md)
- [`View`：`layout`](view/layout.md)：子视图的大小、外边距、对齐
- [`LinearLayout`](linear-layout.md)、[`ConstraintLayout`](constraint-layout.md)：另外两种容器
