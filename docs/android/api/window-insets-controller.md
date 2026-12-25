---
type: reference
native: android.view.WindowInsetsController
---

# `WindowInsetsController`

**`WindowInsetsController`** 表示一个页面的系统栏的控制器：用它把状态栏、导航条藏起来或显示出来，设藏起来之后用户怎么把它们叫出来，设栏上的图标用深色还是浅色。

状态栏是屏幕顶上显示时间、电量、通知图标的一条；导航条是屏幕底下的返回、回桌面按钮，或者手势导航时的那根横条。两者合称系统栏。

每个页面有一个，从页面的 [`windowInsetsController`](activity/windowinsetscontroller.md) 拿到。栏藏起来、显示出来之后，页面的[窗口边衬](window-insets.md)跟着变：页面派发 [`windowinsetschange`](activity/windowinsetschange-event.md)，再读 [`activity.windowInsets`](activity/windowinsets.md)，用 [`isVisible()`](window-insets/isvisible.md) 看哪种栏正显示着。

**继承关系**：`WindowInsetsController` 不继承别的类。

怎么让内容避开系统栏，见指南[避开系统栏和刘海](../guides/window-insets.md)。

## 构造函数

不能用 `new` 创建。`new WindowInsetsController()` 抛 `TypeError: Illegal constructor: WindowInsetsController is created by the system, not by new`。用页面的 [`windowInsetsController`](activity/windowinsetscontroller.md)，同一个页面每次读到的是同一个对象。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`systemBarsBehavior`](window-insets-controller/systembarsbehavior.md) | 栏藏起来之后，用户从屏幕边缘往里滑时栏怎么出来 |
| [`systemBarsAppearance`](window-insets-controller/systembarsappearance.md) | 栏的外观：图标用深色还是浅色 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`hide()`](window-insets-controller/hide.md) | 把这几种栏藏起来 |
| [`show()`](window-insets-controller/show.md) | 把这几种栏显示出来 |
| [`controlWindowInsetsAnimation()`](window-insets-controller/controlwindowinsetsanimation.md) | 请求逐帧控制键盘或系统栏的动画 |

## 页面销毁之后

页面销毁之后，它的 `WindowInsetsController` 还在：`systemBarsBehavior`、`systemBarsAppearance` 照样能读能写，读回销毁那一刻的值或者之后写进去的值，不再起作用；`hide()`、`show()` 抛 `InvalidStateError`，`controlWindowInsetsAnimation()` 拒绝为 `InvalidStateError`。

## 示例

### 全屏看图：藏起系统栏

从空白 App 开始。页面铺满黑色，藏起状态栏和导航条；用户从边缘往里滑时，栏临时出来，过一会儿自己藏回去。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const photo = new FrameLayout();
  photo.background = new ColorDrawable('#000000');
  activity.contentView = photo;

  const controller = activity.windowInsetsController;
  controller.systemBarsBehavior = 'showTransientBarsBySwipe';
  controller.hide(['systemBars']);
});
```

**效果**

- 黑色铺满整个屏幕，状态栏和导航条不显示。
- 从屏幕顶上往下滑，状态栏临时盖在黑色上面出来，过一会儿自己藏回去。

### 白色背景上用深色的状态栏图标

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new FrameLayout();
  page.background = new ColorDrawable('#ffffff');
  activity.contentView = page;
  activity.windowInsetsController.systemBarsAppearance = ['lightStatusBars', 'lightNavigationBars'];
});
```

**效果**：白色背景上，状态栏的时间、电量图标和导航条都是深色的，看得清。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `getWindow().getInsetsController()` | `activity.windowInsetsController` |
| `controller.hide(WindowInsets.Type.systemBars())` | `controller.hide(['systemBars'])` |
| `controller.show(WindowInsets.Type.statusBars())` | `controller.show(['statusBars'])` |
| `controller.setSystemBarsBehavior(BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE)` | `controller.systemBarsBehavior = 'showTransientBarsBySwipe'` |
| `controller.setSystemBarsAppearance(APPEARANCE_LIGHT_STATUS_BARS, APPEARANCE_LIGHT_STATUS_BARS)` | `controller.systemBarsAppearance = ['lightStatusBars']` |
| `insets.isVisible(WindowInsets.Type.statusBars())` | `activity.windowInsets.isVisible('statusBars')` |

Java 的栏类型和外观都是整数位掩码，这里是名字的数组。

## 参见

- [避开系统栏和刘海](../guides/window-insets.md)
- [`Activity`](activity.md)：`windowInsetsController` 挂在它上面
- [`WindowInsets`](window-insets.md)：栏占了窗口的多少，用 `isVisible()` 看显没显示
- [`WindowInsetsAnimationController`](window-insets-animation-controller.md)：交互式控制边衬动画
