# 避开系统栏和刘海

这一篇讲怎么让页面的内容不被状态栏、导航条和摄像头开孔挡住，同时让背景铺满整个屏幕。用到页面的 [`windowInsets`](../api/activity/windowinsets.md) 属性和 [`windowinsetschange`](../api/activity/windowinsetschange-event.md) 事件，值的类型是 [`WindowInsets`](../api/window-insets.md) 和 [`Insets`](../api/insets.md)。

页面的内容铺满整个窗口，包括状态栏（屏幕顶上显示时间和电量的那一条）和导航条（屏幕底下的手势条或者三个按键）底下。系统不会替 App 把内容往里缩。这些被系统的东西占着的边叫**窗口边衬**（window insets）：读出四条边各被占了多少，自己给视图加内边距。边衬的单位是 [dp](../api/units.md)，和内边距的单位相同，可以直接写进 `paddingTop` 这类属性。

## 推荐的做法

- **在 `activitycreate` 里订页面的 `windowinsetschange`，在监听器里读 `activity.windowInsets`、设内边距。** `activitycreate` 那一刻窗口还没挂到屏幕上，`windowInsets` 是 `null`；挂上之后系统给一次边衬，页面派发第一次 `windowinsetschange`。
- **不写死状态栏和导航条的高度。** 它们因手机、横竖屏、分屏而不同：分屏时上半的窗口底边是 0，下半的窗口顶边是 0。照读到的值设。
- **背景铺到边上，只把内容往里缩。** 把边衬加在带背景的那个视图的内边距上：背景画满整个视图，内边距只把文字和子视图往里挪。
- **横屏时同时看 `displayCutout`。** `systemBars` 不包括摄像头开孔；横过来之后开孔转到侧边，每条边取两者里大的。
- **监听器按当时的值把内边距整个设一遍，不在上一次的值上加减。** 同样的值可能连着来两次。

## 第一个例子

从空白 App 开始：一个页面，顶上是标题栏，底下是按钮栏。两条栏的底色铺到屏幕边上，文字不被状态栏和导航条挡住。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.background = new ColorDrawable('#ffffff');

  const header = new TextView();
  header.text = '订单';
  header.textSize = 20;
  header.background = new ColorDrawable('#e3f2fd');
  header.paddingStart = 16;
  header.layout = { width: 'matchParent' };

  const body = new TextView();
  body.text = '这里是页面的内容';
  body.paddingStart = 16;
  body.paddingTop = 16;
  body.layout = { width: 'matchParent', height: 0, weight: 1 };

  const footer = new TextView();
  footer.text = '去结算';
  footer.textSize = 18;
  footer.gravity = ['centerHorizontal'];
  footer.background = new ColorDrawable('#eeeeee');
  footer.layout = { width: 'matchParent' };

  root.addView(header);
  root.addView(body);
  root.addView(footer);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    // 标题栏的底色铺到状态栏底下，文字在状态栏下面
    header.paddingTop = bars.top + 12;
    header.paddingBottom = 12;
    // 按钮栏的底色铺到导航条底下，文字在导航条上面
    footer.paddingTop = 12;
    footer.paddingBottom = bars.bottom + 12;
    // Insets 的 left、right 是屏幕的左右；从右往左写的语言里，start 是右边
    const rtl = activity.configuration.layoutDirection === 'rtl';
    root.paddingStart = rtl ? bars.right : bars.left;
    root.paddingEnd = rtl ? bars.left : bars.right;
  });
});
```

**效果**

- 标题栏的浅蓝底色从屏幕最顶上开始，状态栏显示在它上面；「订单」两个字在状态栏下面 12 dp。
- 按钮栏的灰色底色一直铺到屏幕最底下；「去结算」在导航条上面 12 dp。
- 中间的内容占满两条栏之间的空间。

在 Pixel 6（Android 17，手势导航）上竖屏时，`systemBars` 是左 0、上约 48.76、右 0、下 24 dp，所以标题栏的上内边距约 60.76 dp，按钮栏的下内边距 36 dp。

## 边衬什么时候来、什么时候变

| 时候 | 读 `activity.windowInsets` | `windowinsetschange` |
| --- | --- | --- |
| `activitycreate` 的回调里 | `null` | 还没派发 |
| 窗口挂到屏幕上之后 | 一个 `WindowInsets` | 派发第一次 |
| 转屏、进出分屏、拖分屏的分隔条 | 新的值 | 派发 |
| 键盘弹出、收起 | `ime` 变了 | 派发 |
| 页面销毁之后 | `null` | 不再派发 |

转屏时页面不会被重建，每次变化都会派发 `windowinsetschange`。

- `windowinsetschange` 是普通的 [`Event`](../api/event.md)，不带边衬的值，也不能取消。在监听器里读一次 `activity.windowInsets`。
- 它是当场派发的：系统分发边衬时就调监听器，不排到下一轮。
- `activity.windowInsets` 每次读都是一份新的快照，手里那一份不会跟着变。要新的值就再读一次。
- 偶尔会连着来两次、值一样。所以监听器按当时的值设内边距，不要累加。

## 横屏时避开摄像头开孔

`systemBars` 只包括状态栏和导航条（还有窗口模式下窗口顶上的标题栏），不包括摄像头开孔。在 Pixel 6 上竖屏时开孔在顶上、被状态栏盖着，两者的顶边一样高；横过来之后开孔转到侧边，`systemBars` 的左右两边不包括它。每条边在 `systemBars` 和 `displayCutout` 里取大的：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const title = new TextView();
  title.text = '横过来也不被开孔挡住';
  title.textSize = 24;
  root.addView(title);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const cutout = insets.displayCutout;
    const left = Math.max(bars.left, cutout.left);
    const right = Math.max(bars.right, cutout.right);
    const rtl = activity.configuration.layoutDirection === 'rtl';
    root.paddingStart = rtl ? right : left;
    root.paddingEnd = rtl ? left : right;
    root.paddingTop = Math.max(bars.top, cutout.top);
    root.paddingBottom = Math.max(bars.bottom, cutout.bottom);
  });
});
```

**效果**

- 竖屏时，标题在状态栏下面。
- 横过来之后，标题不被侧边的摄像头开孔挡住。

在 Pixel 6（Android 17，手势导航）上横过来时，`systemBars` 是左 0、上约 28.2、右 0、下 24 dp：横屏的状态栏矮一截，手势条还在底边。

## 分屏时

两个 App 上下分屏时，状态栏只压着上半的窗口，导航条只压着下半的窗口。在 Pixel 6（Android 17，手势导航）上手动量到的 `systemBars`：

| 窗口在哪 | 窗口大小 | `systemBars`（左、上、右、下，dp） |
| --- | --- | --- |
| 全屏 | 411 × 914 dp | 0、48.8、0、24 |
| 分屏，在上半 | 411 × 452 dp | 0、48.8、0、0 |
| 分屏，在下半 | 411 × 452 dp | 0、0、0、24 |
| 在下半，分隔条往下拖之后 | 411 × 313 dp | 0、0、0、24 |

每次变化都派发了 `windowinsetschange`。上面两个例子不用改：照 `systemBars` 往里缩，在上半就只缩顶上，在下半就只缩底下。窗口的大小从页面的 [`configuration`](../api/activity/configuration.md) 读，见[处理页面和它的生命周期](activities.md#处理配置变化)。

## 让贴边拖动的东西避开系统手势

用手势导航时，从屏幕左右边缘往里滑是返回，从底边往上滑是回桌面。系统拿来认这些手势的区域是 [`systemGestures`](../api/window-insets/systemgestures.md)。横着拖的滑块这类控件，左右各留出这么宽，用户就不会从系统手势的区域开始拖：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const track = new View();
  track.background = new ColorDrawable('#bbdefb');
  track.layout = { width: 'matchParent', height: 48 };
  root.addView(track);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const gestures = insets.systemGestures;
    const bars = insets.systemBars;
    root.paddingTop = bars.top;
    const edge = Math.max(gestures.left, gestures.right);
    track.layout.margin = { start: edge, end: edge };
  });
});
```

**效果**：浅蓝的长条在状态栏下面，左右两端各离屏幕边缘一个系统手势区域的宽度。在 Pixel 6（Android 17，手势导航）上分屏、在下半的窗口时，`systemGestures` 量到的是左 29.7、上 0、右 29.7、下 32 dp。

## 全屏：藏起系统栏

看视频、看图这类要占满整个屏幕的页面，用页面的 [`windowInsetsController`](../api/activity/windowinsetscontroller.md) 把状态栏和导航条藏起来：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();
  root.background = new ColorDrawable('#000000');
  activity.contentView = root;

  const bars = activity.windowInsetsController;
  // 从屏幕边缘滑一下，栏在内容上面露出来一会儿，又自己藏回去
  bars.systemBarsBehavior = 'showTransientBarsBySwipe';
  bars.hide(['systemBars']);

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log(insets.isVisible('statusBars') ? '状态栏在显示' : '状态栏藏起来了');
  });
});
```

**效果**

- 页面全黑，看不到状态栏和导航条。
- 栏藏起来之后页面派发 `windowinsetschange`，输出 `状态栏藏起来了`。这时 `systemBars` 四条边都是 0，前面按 `systemBars` 设内边距的写法不用改，内容会铺到屏幕边上。
- 从屏幕顶边往下滑，栏在内容上面露出来，过一会儿又藏回去。

退出全屏用 [`show(['systemBars'])`](../api/window-insets-controller/show.md)。只藏一种栏时写 `'statusBars'` 或 `'navigationBars'`。栏在不在用 [`isVisible()`](../api/window-insets/isvisible.md) 分开问 `'statusBars'` 和 `'navigationBars'`。[`systemBarsBehavior`](../api/window-insets-controller/systembarsbehavior.md) 不改时是 `'default'`：滑一下栏就回来，并且留着。

## 浅色背景上用深色的栏图标

状态栏和导航条画在页面的内容上面，栏上的时间、电量图标和导航条的颜色要和底下的背景分得开。背景是浅色时，用 [`systemBarsAppearance`](../api/window-insets-controller/systembarsappearance.md) 把图标换成深色；跟着深色模式切换时，在 [`configurationchange`](../api/activity/configurationchange-event.md) 里再设一次：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();
  activity.contentView = root;

  const apply = () => {
    const night = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(night ? '#121212' : '#fafafa');
    activity.windowInsetsController.systemBarsAppearance =
      night ? [] : ['lightStatusBars', 'lightNavigationBars'];
  };
  apply();
  activity.addEventListener('configurationchange', apply);
});
```

**效果**

- 浅色模式下背景是浅灰，状态栏的图标和导航条是深色的。
- 切到深色模式，背景变深，图标变回浅色。

## 键盘弹出时

软键盘占的边是 [`ime`](../api/window-insets/ime.md)（IME 是输入法，屏幕上的软键盘就是它），键盘收起时四条边都是 0。键盘弹出、收起时页面也派发 `windowinsetschange`。系统会不会把整个窗口往上推，由页面的 [`softInputAdjust`](../api/activity/softinputadjust.md) 决定。让输入栏跟着键盘走的做法，见[跟着键盘移动界面](keyboard.md)。

## 参见

- [`WindowInsets`](../api/window-insets.md)：各项边衬，以及做什么事用哪一项
- [`Insets`](../api/insets.md)：四条边各占多少
- [`windowInsets`](../api/activity/windowinsets.md)、[`windowinsetschange`](../api/activity/windowinsetschange-event.md)
- [`paddingTop`](../api/view/paddingtop.md)、[`paddingStart`](../api/view/paddingstart.md)：内边距
- [单位](../api/units.md)：dp
- [跟着键盘移动界面](keyboard.md)
- [用布局容器排版](layouts.md)
- [`WindowInsetsController`](../api/window-insets-controller.md)：藏起、显示系统栏，设栏上图标的深浅
