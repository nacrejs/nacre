# 避开系统栏和刘海

这一篇讲怎么让页面的内容不被状态栏、导航条和摄像头开孔挡住，同时让背景铺满整个屏幕。用到 [`View`](../api/view.md) 上的 `insetschange` 事件与 `rootWindowInsets` 属性、[`WindowInsets`](../api/window-insets.md)、[`WindowInsetsType`](../api/window-insets-type.md)、[`Insets`](../api/insets.md) 以及 [`WindowInsetsController`](../api/window-insets-controller.md)。

页面的内容默认铺满整个窗口（Edge-to-Edge），包括状态栏和导航条底下。系统不会替 App 把内容往里缩：要让内容不被挡住，读窗口边衬并给视图设置内边距。边衬与内边距均使用**原生物理像素（`px`）**。

## 推荐的做法

- **在根视图上监听 `insetschange` 事件，在监听器里读取 `ev.insets.getInsets(...)` 并设置内边距。** `activitycreate` 那一刻窗口还没完成挂载，`rootWindowInsets` 可能还是 `null`；挂载并派发边衬后，视图会收到 `insetschange`（也可以在 `setContentView()` 之后调用 `root.requestApplyInsets()` 主动请求一次）。
- **不写死状态栏和导航条的高度。** 它们因设备、横竖屏和分屏状态而异，始终按读取到的 `px` 值设置。
- **背景铺到边上，只把内容往里缩。** 把边衬加在带背景视图的 `setPadding()` 上，背景色就会延伸到系统栏下方，同时文字和子视图保持在安全区内。
- **横屏时同时考虑 `WindowInsetsType.displayCutout()`。** `WindowInsetsType.systemBars()` 不包括摄像头开孔；组合掩码 `WindowInsetsType.systemBars() | WindowInsetsType.displayCutout()` 可以同时避开系统栏与开孔。
- **每次按当前值完整重设内边距，不要累加。**

## 第一个例子

从空白 App 开始：顶上是标题栏，底下是按钮栏。两条栏的底色铺到屏幕边上，文字不被状态栏和导航条挡住。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';
  root.background = new ColorDrawable(Color.WHITE);

  const header = new TextView(activity);
  header.text = '订单';
  header.setTextSize(0, dp(20));
  header.background = new ColorDrawable(Color.parseColor('#FFE3F2FD'));

  const body = new TextView(activity);
  body.text = '这里是页面的内容';
  body.setPadding(dp(16), dp(16), dp(16), dp(16));

  const footer = new TextView(activity);
  footer.text = '去结算';
  footer.setTextSize(0, dp(18));
  footer.gravity = Gravity.CENTER_HORIZONTAL;
  footer.background = new ColorDrawable(Color.parseColor('#FFEEEEEE'));

  root.addView(header, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  root.addView(body, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 0, 1));
  root.addView(footer, new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT));
  activity.setContentView(root);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(bars.left, 0, bars.right, 0);
    header.setPadding(dp(16), bars.top + dp(12), dp(16), dp(12));
    footer.setPadding(dp(16), dp(12), dp(16), bars.bottom + dp(12));
  });
});
```

**效果**

- 标题栏浅蓝底色铺到屏幕最顶部，文字位于状态栏下方 `12 dp` 对应的原生像素处。
- 按钮栏底色铺到屏幕最底部，文字位于导航条上方。
- 中间内容占满剩余空间。

## 边衬什么时候来、什么时候变

| 时候 | `root.rootWindowInsets` | `insetschange` |
| --- | --- | --- |
| `activitycreate` 回调刚创建视图时 | `null` | 还没派发 |
| 窗口挂载并完成边衬分发后 | [`WindowInsets`](../api/window-insets.md) 实例 | 派发给监听中的视图 |
| 转屏、进出分屏、系统栏显隐、键盘弹出收起 | 最新快照 | 再次派发 |

`root.requestApplyInsets()` 可以在需要时显式触发一次边衬重分发。

## 横屏时避开摄像头开孔

直接组合 `WindowInsetsType.systemBars() | WindowInsetsType.displayCutout()`：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const title = new TextView(activity);
  title.text = '横过来也不被开孔挡住';
  title.setTextSize(0, dp(24));
  root.addView(title);
  activity.setContentView(root);

  const safeMask = WindowInsetsType.systemBars() | WindowInsetsType.displayCutout();
  root.addEventListener('insetschange', (ev) => {
    const safe = ev.insets.getInsets(safeMask);
    root.setPadding(safe.left, safe.top, safe.right, safe.bottom);
  });
});
```

**效果**：竖屏避开状态栏和导航条，横屏时同时避开侧边的摄像头开孔或刘海。

## 让贴边拖动的东西避开系统手势

手势导航模式下，屏幕左右边缘和底边存在系统手势识别区，可通过 `WindowInsetsType.systemGestures()` 读取：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const track = new View(activity);
  track.background = new ColorDrawable(Color.parseColor('#FFBBDEFB'));
  const trackLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, dp(48));
  root.addView(track, trackLp);
  activity.setContentView(root);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    const gestures = ev.insets.getInsets(WindowInsetsType.systemGestures());
    root.setPadding(0, bars.top, 0, 0);
    const edge = Math.max(gestures.left, gestures.right);
    trackLp.setMargins(edge, 0, edge, 0);
    track.layoutParams = trackLp;
  });
});
```

**效果**：浅蓝横条左右各自缩进一个系统手势区域宽度（原生 `px`），不与侧滑返回冲突。

## 全屏：藏起系统栏

全屏看图、看视频时，使用 [`activity.windowInsetsController`](../api/window-insets-controller.md)：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  root.background = new ColorDrawable(Color.BLACK);
  activity.setContentView(root);

  const ic = activity.windowInsetsController;
  if (ic) {
    ic.systemBarsBehavior = 'showTransientBarsBySwipe';
    ic.hide(WindowInsetsType.systemBars());
  }

  root.addEventListener('insetschange', (ev) => {
    const visible = ev.insets.isVisible(WindowInsetsType.statusBars());
    console.log(visible ? '状态栏在显示' : '状态栏藏起来了');
  });
});
```

退出全屏调用 `ic.show(WindowInsetsType.systemBars())`。只隐藏或显示某一种栏时传入 `WindowInsetsType.statusBars()` 或 `WindowInsetsType.navigationBars()`。

## 浅色背景上用深色的栏图标

使用 `setSystemBarsAppearance(appearance, mask)` 设置状态栏和导航条的浅色/深色图标，并结合 `configurationchange` 跟随深色模式切换：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  activity.setContentView(root);

  const apply = () => {
    const night = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(night ? Color.parseColor('#FF121212') : Color.parseColor('#FFFAFAFA'));
    const ic = activity.windowInsetsController;
    if (ic) {
      const mask = ['lightStatusBars', 'lightNavigationBars'];
      ic.setSystemBarsAppearance(night ? [] : mask, mask);
    }
  };
  apply();
  activity.addEventListener('configurationchange', apply);
});
```

**效果**：浅色模式下状态栏图标和导航条为深色，深色模式下自动切换回浅色。

## 键盘弹出时

软键盘占用的边衬可通过 `ev.insets.getInsets(WindowInsetsType.ime())` 读取，键盘收起时四条边均为 `0`。键盘弹出时窗口调整行为与逐帧跟随动画，见[跟着键盘移动界面](keyboard.md)。

## 参见

- [`WindowInsets`](../api/window-insets.md)
- [`WindowInsetsType`](../api/window-insets-type.md)
- [`WindowInsetsEvent`](../api/window-insets-event.md)
- [`Insets`](../api/insets.md)
- [`WindowInsetsController`](../api/window-insets-controller.md)
- [单位](../api/units.md)：原生 `px` 与 `activity.density`
- [跟着键盘移动界面](keyboard.md)
