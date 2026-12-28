# 在屏幕上摆放视图

这一篇讲怎么把界面放到屏幕上：创建视图、组合成视图树、调用 `activity.setContentView()` 挂载到页面上，以及设置内边距（`px`）、控制可见性、移除或重排子视图，并在 `layout` 事件后读取测量和排版尺寸。主要使用 [`View`](../api/view.md)、[`ViewGroup`](../api/view-group.md)、[`LayoutParams`](../api/layout-params.md) 和 [`Activity`](../api/activity.md)。

所有坐标、宽高与内边距的单位均为**原生物理像素（`px`）**；需要按屏幕密度缩放时，可使用 `activity.density`。

## 推荐的做法

- **在 `activitycreate` 里建界面。** 进程启动执行 `main.js` 时还没有页面；收到 [`application`](../api/application.md) 的 `activitycreate` 事件后，使用 `e.activity` 构造视图并挂载。
- **构造每个视图时传入 `activity`。** 例如 `new View(activity)`、`new LinearLayout(activity)`、`new TextView(activity)`；省略或传入非 `Activity` 会抛 `TypeError`。
- **使用 [`LayoutParams`](../api/layout-params.md) 子类描述子视图尺寸和间距。** 先搭好视图树，最后调用 `activity.setContentView(root)`。
- **暂时隐藏用 `visibility`，不再需要时调用 `removeView()`。**
- **要读取实际排版尺寸，监听同步的 `layout` 事件。** 挂载前和首次排版完成前，`width`、`height` 为 `0`。

## 第一个例子

从空白 App 开始：在页面顶部放一行标题、一个蓝色方块，以及一段可点击切换方块显示状态的文字，并根据系统栏边衬设置顶部内边距。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const toPx = (v) => Math.round(v * activity.density);

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.setPadding(toPx(16), 0, toPx(16), 0);

  const title = new TextView(activity);
  title.text = '我的视图';
  title.setTextSize(0, toPx(24));

  const box = new View(activity);
  box.background = new ColorDrawable(0xff1e88e5 | 0);
  const boxLp = new LinearLayoutParams(toPx(120), toPx(120));
  boxLp.setMargins(0, toPx(16), 0, 0);

  const toggle = new TextView(activity);
  toggle.text = '隐藏方块';
  toggle.setPadding(0, toPx(12), 0, toPx(12));
  toggle.isClickable = true;
  toggle.addEventListener('click', () => {
    const hidden = box.visibility === 'gone';
    box.visibility = hidden ? 'visible' : 'gone';
    toggle.text = hidden ? '隐藏方块' : '显示方块';
  });

  root.addView(title);
  root.addView(box, boxLp);
  root.addView(toggle);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(toPx(16), bars.top, toPx(16), bars.bottom);
  });

  activity.setContentView(root);
});
```

**效果**

- 状态栏下方是标题「我的视图」，下方隔开对应像素高度是一个蓝色方块，最下方是可以点击的「隐藏方块」。
- 点击「隐藏方块」，`box.visibility` 设为 `'gone'`，方块消失且不再占位，「显示方块」上移；再次点击恢复显示。

## 建一个视图

所有视图构造函数的第一个参数都是 `Activity`：

```js
const card = new View(activity);
card.layoutParams = new LayoutParams(LayoutParams.MATCH_PARENT, 160);
card.background = new ColorDrawable(0xfff5f5f5 | 0);
console.log(card instanceof EventTarget, card.width, card.height);
```

- 不传 `activity`（如 `new View()`）或传错误类型（如 `new View(123)`）会直接抛 `TypeError`。
- 抽象基类 [`ViewGroup`](../api/view-group.md) 不能直接实例化，`new ViewGroup(activity)` 抛 `TypeError`。
- 未加入容器并完成排版前，`card.width`、`card.height`、`card.measuredWidth`、`card.measuredHeight` 均为 `0`。

## 把视图搭成树

容器都是 [`ViewGroup`](../api/view-group.md) 的子类（如 `LinearLayout`、`FrameLayout`、`ConstraintLayout`）：

```js
const root = new LinearLayout(activity);
root.orientation = 'vertical';

const first = new TextView(activity);
first.text = 'First';
const second = new View(activity);
const inserted = new TextView(activity);
inserted.text = 'Inserted';

root.addView(first);
root.addView(second, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 120));
root.addView(inserted, 1);

console.log(root.childCount, root.getChildAt(1) === inserted);
```

- `addView(child)`、`addView(child, index)`、`addView(child, params)` 和 `addView(child, index, params)` 均受支持。
- 使用 `childCount` 和 `getChildAt(index)` 检查子视图数量与顺序。

## 放进页面

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new FrameLayout(activity);
  const label = new TextView(activity);
  label.text = 'Hello Nacre';
  page.addView(label, new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(page);
});
```

- 通过 `activity.setContentView(page)` 将根视图挂载到页面窗口上。
- 如果希望内容避开状态栏和导航栏，监听根视图上的 `insetschange` 事件，从 `ev.insets.getInsets(WindowInsetsType.systemBars())` 读取系统栏占用像素并设置内边距。

## 留出内边距

使用 `setPadding(left, top, right, bottom)` 设置四边内边距（`px`），并通过只读属性 `paddingLeft`、`paddingTop`、`paddingRight`、`paddingBottom` 读回：

```js
plain.setPadding(10, 20, 30, 40);
console.log(plain.paddingLeft, plain.paddingTop, plain.paddingRight, plain.paddingBottom);
```

需要外边距时，在子视图对应的 [`MarginLayoutParams`](../api/margin-layout-params.md)（或 `LinearLayoutParams`、`FrameLayoutParams`、`ConstraintLayoutParams`）上调用 `setMargins(left, top, right, bottom)` 或直接读写 `leftMargin` 等属性。

## 隐藏和显示

```js
box.visibility = 'gone';
box.visibility = 'invisible';
box.visibility = 'visible';
```

- `'gone'`：不可见且不占用布局空间，后续兄弟视图会顶上来。
- `'invisible'`：不可见，但继续占用原本的布局空间。
- `'visible'`：正常显示。
- 只需调整透明度时，设置 `box.alpha`（`0` 到 `1`）。

## 拿掉视图

```js
root.removeView(box);
console.log(root.childCount);
root.removeAllViews();
console.log(root.childCount);
```

- `removeView(view)` 移除单个子视图；`removeAllViews()` 清空全部子视图。

## 读出视图排在哪、有多大

调用 `activity.setContentView(root)` 后，系统会在排版阶段同步派发 `layout` 事件：

```js
box.addEventListener('layout', () => {
  console.log(box.left, box.top, box.width, box.height);
}, { once: true });

activity.setContentView(root);
```

- `layout` 事件是**同步**派发（不可取消）。
- 排版完成后即可读取 `left`、`top`、`right`、`bottom`、`width`、`height` 与 `measuredWidth`、`measuredHeight`（单位均为 `px`）。
- 若动态修改了子视图文本或布局参数，可按需要调用 `view.requestLayout()` 触发重新排版。

## 参见

- [`View`](../api/view.md)：所有视图共有的属性、方法和事件
- [`ViewGroup`](../api/view-group.md)：`addView()`、`removeView()`、`childCount`、`getChildAt()`
- [`LayoutParams`](../api/layout-params.md) 与 [`MarginLayoutParams`](../api/margin-layout-params.md)
- [`Activity`](../api/activity.md)：`setContentView()`、`density`、`currentFocus`
- [用布局容器排版](layouts.md)：`LinearLayout`、`FrameLayout`、`ConstraintLayout` 怎么摆子视图
