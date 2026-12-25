# 在屏幕上摆放视图

这一篇讲怎么把东西放到屏幕上：建视图，把视图搭成一棵树，把树放进页面，之后留内边距、隐藏、拿掉、换位置，以及读出视图排在了哪里、有多大。用到 [`View`](../api/view.md)、[`ViewGroup`](../api/view-group.md) 和页面的 [`contentView`](../api/activity/contentview.md)。

两个词先说清楚：

- **视图**：屏幕上的一块矩形区域，文字、图片、容器都是视图。所有视图都是 `View` 或它的子类。
- **页面**：系统给 App 的一个界面，Android 叫它 Activity。App 打开时系统建一个页面，在 `application` 上派发 [`activitycreate`](../api/application/activitycreate-event.md)。页面上显示的是它的 `contentView` 这棵视图树。

长度的单位是 [dp](../api/units.md)：和屏幕密度无关的长度，1 dp 在不同的手机上看起来差不多一样长。

## 推荐的做法

- **在 `activitycreate` 里建界面。** `main.js` 执行时还没有页面；页面来了才知道往哪放。
- **先把树搭好、属性设好，最后写一次 `contentView`。** 视图自由时就能写全部状态、加监听器，放进页面时一次生效。
- **页面的根用一个容器。** 要叠层（内容上面再盖浮层、按钮）用 [`FrameLayout`](../api/frame-layout.md)，一段接一段往下排用 [`LinearLayout`](../api/linear-layout.md)。
- **位置和大小写在子视图的 [`layout`](../api/view/layout.md) 上**，由父视图来读。
- **暂时不显示用 [`visibility`](../api/view/visibility.md)，不再需要时 [`removeView()`](../api/view-group/removeview.md)。**
- **要读位置和大小，等 [`layoutchange`](../api/view/layoutchange-event.md)。** 刚放进页面时系统还没排版，读到的是 `null`。

## 第一个例子

从空白 App 开始：页面顶上一行标题，下面一个蓝色方块，再下面一行字，点它让方块隐藏和显示。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 16;
  root.paddingEnd = 16;

  const title = new TextView();
  title.text = '我的视图';
  title.textSize = 24;

  const box = new View();
  box.layout = { width: 120, height: 120, margin: { top: 16 } };
  box.background = new ColorDrawable('#1e88e5');

  const toggle = new TextView();
  toggle.text = '隐藏方块';
  toggle.paddingTop = 12;
  toggle.paddingBottom = 12;
  toggle.addEventListener('click', () => {
    const hidden = box.visibility === 'gone';
    box.visibility = hidden ? 'visible' : 'gone';
    toggle.text = hidden ? '隐藏方块' : '显示方块';
  });

  root.addView(title);
  root.addView(box);
  root.addView(toggle);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });
});
```

**效果**

- 状态栏下面是「我的视图」，下面隔 16 dp 是一个 120 × 120 dp 的蓝色方块，再下面是「隐藏方块」。左右各留 16 dp。
- 点「隐藏方块」，方块消失，「显示方块」往上挪到方块原来的位置；再点一下，方块回来。

`root` 铺满整个屏幕，状态栏盖在它上面。`windowinsetschange` 告诉你状态栏有多高，把这一段写成上内边距，内容就从状态栏下面开始。详见[避开系统栏和刘海](window-insets.md)。

单独试下面某一节时，先写这几行，再把那一节的代码接在后面：

```js
const root = new LinearLayout();
root.orientation = 'vertical';
const title = new TextView();
const box = new View();
```

## 建一个视图

```js
const card = new View();
card.layout = { width: 'matchParent', height: 80 };
card.background = new ColorDrawable('#f5f5f5');
console.log(card.activity, card.parent, card.frame);
```

**结果**：控制台输出 `null null null`。

- `new` 不收参数。建出来的视图是**自由**的：不属于任何页面，屏幕上看不到。
- 自由时就能写背景、内边距、`layout` 这些状态，写进去的值原样读回；放进页面之后生效。
- 排版的结果（[`frame`](../api/view/frame.md) 这些）自由时是 `null`。
- `focus()` 这类要靠页面才能做的动作，自由时抛 `InvalidStateError`。

四类成员的区别见[原生类](../api/native-classes.md#四类成员)。

## 把视图搭成树

视图放进容器，成为它的子视图。容器是 [`ViewGroup`](../api/view-group.md) 的子类：`LinearLayout`、`FrameLayout`、`ConstraintLayout`。

```js
root.addView(title);
root.addView(box);
const note = new TextView();
note.text = '说明';
root.addView(note, { index: 1 });
console.log(root.children.length, root.children[1] === note, note.parent === root);
```

**结果**：控制台输出 `3 true true`：`note` 插在 `title` 和 `box` 之间。

- [`addView()`](../api/view-group/addview.md) 不带 `index` 加到最后；带 `index` 插到那个位置。
- [`children`](../api/view-group/children.md) 是子视图的数组，[`parent`](../api/view/parent.md) 是父视图。树记在 JS 里，自由的视图之间也能搭，随时读得到。
- 一个视图只有一个父视图。把它加到别的容器下是挪过去，不用先拿掉。
- 不能成环：把容器加进它自己或它的子孙，抛 `HierarchyRequestError`。

## 放进页面

```js
application.addEventListener('activitycreate', (e) => {
  const page = new FrameLayout();
  const label = new TextView();
  label.text = '你好';
  page.addView(label);
  e.activity.contentView = page;
  console.log(label.activity === e.activity);

  const later = new TextView();
  later.text = '后加的';
  page.addView(later);
  console.log(later.activity === e.activity);
});
```

**结果**：控制台输出两次 `true`。

- 写页面的 [`contentView`](../api/activity/contentview.md)，整棵树一起放进页面，屏幕上显示出来。
- 页面上的容器再加子视图，子视图当场放进同一个页面，之前在它上面写的状态和加的监听器都生效。
- 换一个 `contentView`，原来的那棵树从页面上拿下来，变回自由的。写 `null` 是页面上什么都不显示。
- 根视图总是铺满整个页面，它的 `layout` 不起作用。它从屏幕最上面开始，状态栏和导航栏盖在它上面。

## 留出内边距

内边距是视图的边到它内容（文字、子视图）之间的空白。四个方向各是一个属性：

```js
root.paddingTop = 24;
root.paddingBottom = 24;
root.paddingStart = 16;
root.paddingEnd = 16;
```

**效果**：`root` 放进页面后，子视图离它上下各 24 dp，左右各 16 dp。

水平方向是 start（起始）和 end（结束），不是 left 和 right：从左往右写的语言里 start 是左边；系统语言是阿拉伯语、希伯来语这类从右往左写的语言时，start 是右边。见[单位](../api/units.md#左右和起止)。

内边距可以带小数，可以是负数。和别的视图之间的距离用外边距，写在 [`layout.margin`](../api/view/layout.md#margin) 上。

## 隐藏和显示

```js
box.visibility = 'gone';
box.visibility = 'invisible';
box.visibility = 'visible';
```

**效果**

- `'gone'`：不显示，也不占位置，后面的视图往前挪。
- `'invisible'`：不显示，位置还空着。
- `'visible'`：显示。

隐藏的视图还在树上，状态和监听器都在，见 [`visibility`](../api/view/visibility.md)。

只想让它变淡，写 [`alpha`](../api/view/alpha.md)：0 是全透明，1 是不透明。

## 拿掉视图

```js
root.addView(box);
root.removeView(box);
console.log(box.parent, root.children.includes(box));
```

**结果**：控制台输出 `null false`。

- [`removeView()`](../api/view-group/removeview.md) 拿掉一个子视图，[`removeAllViews()`](../api/view-group/removeallviews.md) 拿掉全部。
- 拿掉的视图变回自由的。它的状态和监听器都留着：留着这个对象，以后可以原样再加回来；不再用的，不留引用就行，会被自动回收。
- 拿掉不是子视图的视图，抛 `NotFoundError`。

## 把视图挪到别处、换顺序

```js
const left = new LinearLayout();
const right = new LinearLayout();
left.addView(box);
left.addView(title);
right.addView(box);
left.addView(title, { index: 0 });
console.log(left.children.length, box.parent === right);
```

**结果**：控制台输出 `1 true`。

- 对新容器调 `addView()`，视图从原来的容器里挪过来。
- 对同一个容器再调一次 `addView()` 是换顺序：`index` 是挪完之后排第几。
- 视图挪到新的容器下，`layout` 里写过的字段跟着走，由新的父视图读；没写过的宽高换成新父视图的默认值。见 [`layout`](../api/view/layout.md)。

## 读出视图排在哪、有多大

系统在当前这段 JS 执行完之后才排版。排完版、视图的位置或大小变了时，它派发 [`layoutchange`](../api/view/layoutchange-event.md)：

```js
box.layout = { width: 120, height: 120 };
box.addEventListener('layoutchange', () => {
  const f = box.frame;
  const w = box.locationInWindow;
  if (f === null || w === null) return;
  console.log(f.x, f.y, f.width, f.height, w.x, w.y);
});
root.addView(box);
```

**效果**：`root` 放进页面、排完版之后，控制台输出 `box` 相对 `root` 的位置、它的宽高（120、120），和它在窗口里的位置。单位都是 dp。

- [`frame`](../api/view/frame.md)：相对父视图左上角的位置和大小。
- [`locationInWindow`](../api/view/locationinwindow.md)：在窗口里的位置，用来把两个不在同一个父视图里的视图对齐。
- 三个都是排版的结果，自由时和还没排版时是 `null`，读之前先判空。
- 在 `layoutchange` 之前就加好监听器，放进页面后能收到第一次排版。

放进去之前想先知道一个视图要多大，用 [`measure()`](../api/view/measure.md)：

```js
application.addEventListener('activitycreate', (e) => {
  const page = new FrameLayout();
  const tip = new TextView();
  tip.text = '一段提示文字';
  page.addView(tip);
  e.activity.contentView = page;
  const size = tip.measure({ maxWidth: 200 });
  if (size === null) return;
  console.log(size.width <= 200);
});
```

**结果**：控制台输出 `true`：宽最多 200 dp 时，文字量出来多大。`measure()` 不改视图排好的位置。

## 页面销毁之后

页面销毁时，它上面的整棵树变回自由的，JS 里的树和状态不变，可以放进新的页面。页面什么时候销毁、新页面来了怎么建界面，见[处理页面和它的生命周期](activities.md#页面销毁时)。

## 参见

- [`View`](../api/view.md)：所有视图共有的属性、方法和事件
- [`ViewGroup`](../api/view-group.md)：`addView()`、`removeView()`、`children`
- [`Activity`：`contentView`](../api/activity/contentview.md)：页面上显示什么
- [用布局容器排版](layouts.md)：`LinearLayout`、`FrameLayout`、`ConstraintLayout` 怎么摆子视图
- [避开系统栏和刘海](window-insets.md)
- [原生类](../api/native-classes.md)：自由和挂上、四类成员
