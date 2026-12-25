---
type: reference
native: android.view.WindowInsets
status: partial
---

# `WindowInsets`

**`WindowInsets`** 表示页面窗口的四条边上，有多少被系统的东西占着：状态栏、导航条、摄像头开孔、软键盘，以及系统拿来认手势的区域。这些被占掉的边叫**窗口边衬**（window insets）。

页面的内容默认铺满整个窗口，包括状态栏和导航条底下。系统不会替 App 把内容往里缩：要让内容不被挡住，读窗口边衬，按它给视图加内边距。

`WindowInsets` 是一份快照。读 [`activity.windowInsets`](activity/windowinsets.md) 时，运行时向系统要一次当时的边衬，交给 JS；之后系统的边衬变了，手里这一份不会变。边衬变了时页面派发 [`windowinsetschange`](activity/windowinsetschange-event.md)，再读一次就是新的值。键盘弹出、收起的动画里，每一帧的边衬由 [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) 事件带来。

每个属性是一个 [`Insets`](insets.md)：左、上、右、下四条边各被占了多少，单位是 [dp](units.md)，可以是小数。边衬和内边距的单位相同，可以直接写进 `paddingTop` 这类属性。

**继承关系**：`WindowInsets` 不继承别的类。

怎么让内容避开状态栏、导航条和摄像头开孔，见指南[避开系统栏和刘海](../guides/window-insets.md)；怎么让界面跟着键盘移动，见[跟着键盘移动界面](../guides/keyboard.md)。

## 构造函数

不能用 `new` 创建。`new WindowInsets()` 抛 `TypeError: Illegal constructor: WindowInsets is given by the system`。

从这两处拿到：

- 页面的 [`windowInsets`](activity/windowinsets.md) 属性：现在的边衬。
- [`windowinsetsanimationprogress`](activity/windowinsetsanimationprogress-event.md) 事件的 [`windowInsets`](window-insets-animation-progress-event/windowinsets.md)：动画里这一帧的边衬。

## 实例属性

下面的属性都是只读的，给它们赋值抛 `TypeError`。每个属性的值是一个 [`Insets`](insets.md)。

| 属性 | 说明 |
| --- | --- |
| [`systemBars`](window-insets/systembars.md) <small>只读</small> | 状态栏、导航条和标题栏合在一起占的边 |
| [`statusBars`](window-insets/statusbars.md) <small>只读</small> | 状态栏占的边 |
| [`navigationBars`](window-insets/navigationbars.md) <small>只读</small> | 导航条占的边 |
| [`displayCutout`](window-insets/displaycutout.md) <small>只读</small> | 摄像头开孔或刘海占的边 |
| [`ime`](window-insets/ime.md) <small>只读</small> | 软键盘占的边。键盘收起时四条边都是 0 |
| [`systemGestures`](window-insets/systemgestures.md) <small>只读</small> | 系统拿来认返回、回桌面这类手势的区域 |
| [`tappableElement`](window-insets/tappableelement.md) <small>只读</small> | 系统栏上能点的区域 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`isVisible()`](window-insets/isvisible.md) | 拿到这份边衬的那一刻，某种系统窗口（状态栏、导航条、键盘……）在不在屏幕上显示 |

## 用哪一项

| 要做的事 | 用哪一项 |
| --- | --- |
| 内容不被状态栏和导航条挡住 | `systemBars` |
| 横屏时内容也不被摄像头开孔挡住 | `systemBars` 和 `displayCutout`，每条边取大的 |
| 输入栏跟着键盘往上移 | `ime` |
| 贴着屏幕边缘的拖动不和系统的返回手势冲突 | `systemGestures` |

`systemBars` 不包括摄像头开孔。在 Pixel 6（Android 17）上竖屏时开孔在顶上、被状态栏盖着，两者顶边一样高；横过来之后开孔转到侧边，`systemBars` 的左右两边不包括它。

## 示例

### 页面的内容不被系统栏和开孔挡住

从空白 App 开始。页面的根视图按 `systemBars` 和 `displayCutout` 往里缩，转屏、分屏之后边衬变了，跟着重设。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const title = new TextView();
  title.text = '不会被状态栏挡住的标题';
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
    // 从右往左写的语言里，start 是右边
    const rtl = activity.configuration.layoutDirection === 'rtl';
    root.paddingStart = rtl ? right : left;
    root.paddingEnd = rtl ? left : right;
    root.paddingTop = Math.max(bars.top, cutout.top);
    root.paddingBottom = Math.max(bars.bottom, cutout.bottom);
  });
});
```

**效果**

- 标题显示在状态栏下面。在 Pixel 6 上竖屏时，根视图的上内边距约 48.76 dp，下内边距 24 dp（手势导航条）。
- 横过来、分屏时，系统重新分发边衬，监听器按新的值重设内边距。

按 `systemBars` 加上内边距后，顶上的文字不会被遮挡，可以正常点击。

### 看各项的值

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const b = insets.systemBars;
    console.log('systemBars', b.left, b.top, b.right, b.bottom);
    console.log('ime', insets.ime.bottom);
  });
});
```

**结果**：在 Pixel 6（Android 17，显示大小是出厂设置）上竖屏启动，第一行输出的四个数依次是 0、约 48.76（128 像素）、0、24；键盘收起着，第二行输出 `ime 0`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `view.getRootWindowInsets()` | `activity.windowInsets` |
| `view.setOnApplyWindowInsetsListener(…)` | `activity.addEventListener('windowinsetschange', …)` |
| `insets.getInsets(WindowInsets.Type.systemBars())` | `insets.systemBars` |
| `insets.getInsets(WindowInsets.Type.statusBars())` | `insets.statusBars` |
| `insets.getInsets(WindowInsets.Type.navigationBars())` | `insets.navigationBars` |
| `insets.getInsets(WindowInsets.Type.displayCutout())` | `insets.displayCutout` |
| `insets.getInsets(WindowInsets.Type.ime())` | `insets.ime` |
| `insets.getInsets(WindowInsets.Type.systemGestures())` | `insets.systemGestures` |
| `insets.getInsets(WindowInsets.Type.tappableElement())` | `insets.tappableElement` |
| `insets.isVisible(WindowInsets.Type.statusBars())` | `insets.isVisible('statusBars')` |

Java 的边衬是整数像素，JS 里是 dp，已经按页面的密度换算好。监听器不在视图上装，装在页面上，只派发给页面；边衬往子视图怎么分由 JS 自己决定，没有 `onApplyWindowInsets` 的返回值和往下传递。

## 参见

- [避开系统栏和刘海](../guides/window-insets.md)：按边衬给页面加内边距，处理转屏和分屏
- [`Insets`](insets.md)：每一项的类型
- [`Activity`](activity.md)：`windowInsets` 属性和 `windowinsetschange` 事件
- [`WindowInsetsAnimation`](window-insets-animation.md)：键盘弹出、收起时逐帧的边衬
- [单位](units.md)：dp
