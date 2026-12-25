# 处理返回键和返回手势

这一篇讲怎么让 JS 接管返回键和返回手势：在 App 自己用视图做的页面栈里返回上一层，跟着手指的返回手势做动画。用到 [`Activity`](../api/activity.md) 的 [`handlesBack`](../api/activity/handlesback.md) 属性和 [`back`](../api/activity/back-event.md)、[`backstart`](../api/activity/backstart-event.md)、[`backprogress`](../api/activity/backprogress-event.md)、[`backcancel`](../api/activity/backcancel-event.md) 四个事件，手势的事件对象是 [`BackEvent`](../api/back-event.md)。

用户有两种方式返回：按返回键（三键导航的那个键），或者用返回手势（从屏幕左边缘或右边缘往里滑）。下面说的「返回」两种都包括。

## 推荐的做法

- **有东西可以返回时把 `handlesBack` 设成 `true`，没有时设回 `false`。** 系统在用户开始返回之前就要知道这一次由谁处理，来不及等 JS 当场回答。所以每次页面栈变了（推进一层、退回一层、打开或关掉浮层），马上把 `handlesBack` 改对。
- **在 `back` 里退回一层。** `back` 表示用户完成了一次返回：松开了手势，或者按了返回键。
- **跟着手势做动画时，在 `backprogress` 里移动，在 `back` 和 `backcancel` 里收尾。** 按返回键不派发 `backprogress`，所以 `back` 的收尾要能从任何位置开始。
- **退到首页之后把 `handlesBack` 设回 `false`。** 这时再返回由系统处理，用户能用返回离开 App。

## 第一个例子

从空白 App 开始：首页点一下推进一个详情页，返回时退回首页。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const home = new TextView();
  home.text = '首页：点我打开详情';
  home.textSize = 20;
  home.paddingTop = 80;
  home.paddingStart = 24;
  home.layout = { width: 'matchParent', height: 'matchParent' };
  root.addView(home);

  /** @type {View[]} */
  const stack = [];

  /** @param {View} page */
  function push(page) {
    page.layout = { width: 'matchParent', height: 'matchParent' };
    page.background = new ColorDrawable('#ffffff');
    root.addView(page);
    stack.push(page);
    activity.handlesBack = true;
  }

  function pop() {
    const page = stack.pop();
    if (page !== undefined) root.removeView(page);
    activity.handlesBack = stack.length > 0;
  }

  home.addEventListener('click', () => {
    const detail = new TextView();
    detail.text = '详情页：按返回回到首页';
    detail.textSize = 20;
    detail.paddingTop = 80;
    detail.paddingStart = 24;
    push(detail);
  });

  activity.addEventListener('back', pop);
  activity.contentView = root;
});
```

**效果**

- 点首页，详情页盖在首页上面。
- 在详情页按返回键或者用返回手势，详情页拿掉，回到首页。App 不会退出，页面还在前台。
- 在首页再返回，`handlesBack` 已经是 `false`，由系统处理：页面被关掉，或者 App 退到后台，见下面的[不接管返回时](#不接管返回时)。

## 返回时会收到哪些事件

`handlesBack` 是 `true` 时，页面上依次派发这几个事件；是 `false` 时一个都不派发。在 Pixel 6（Android 17）上量到：

| 用户做了什么 | 事件 |
| --- | --- |
| 按返回键 | `backstart`、`back`。中间没有 `backprogress` |
| 从边缘往里滑，松手 | `backstart`、若干个 `backprogress`、`back` |
| 从边缘往里滑，又滑回边缘松手 | 从 `backstart` 开始，以 `backcancel` 结束，没有 `back` |

`backstart` 和 `backprogress` 的事件对象是 [`BackEvent`](../api/back-event.md)：

| 字段 | 含义 |
| --- | --- |
| [`progress`](../api/back-event/progress.md) | 手势走了多远，0 到 1 |
| [`touchX`](../api/back-event/touchx.md)、[`touchY`](../api/back-event/touchy.md) | 手指在窗口里的位置，dp。按返回键时没有手指，是 `null` |
| [`swipeEdge`](../api/back-event/swipeedge.md) | 手势从哪条边滑进来：`'left'`、`'right'`；按返回键时是 `'none'` |

`back` 和 `backcancel` 是普通的 [`Event`](../api/event.md)，不带字段。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('backstart', (e) => {
    console.log('开始返回', e.swipeEdge, e.touchX, e.touchY);
  });
  activity.addEventListener('back', () => console.log('完成返回'));
  activity.addEventListener('backcancel', () => console.log('放弃返回'));
});
```

**效果**

- 按返回键：输出 `开始返回 none null null`，再输出 `完成返回`。
- 从左边缘往里滑再松手：输出 `开始返回 left` 加上手指的位置（dp），再输出 `完成返回`。在 Pixel 6 上，手指在屏幕高度一半的地方开始滑，`touchY` 是 457 左右。
- 滑出去又滑回边缘再松手：输出 `开始返回 left …`，再输出 `放弃返回`。

几点要注意：

- 这几个事件不能取消。接不接这一次返回，由用户开始返回之前 `handlesBack` 的值决定。
- 回调在事情发生之后稍晚一点执行。
- Android 13 及更早的系统没有 `backstart`、`backprogress`、`backcancel`，只派发 `back`。代码要在只收到 `back` 时也能正常退回一层。

## 跟着返回手势做动画

用户从边缘往里滑时，让上面那一层跟着手指往外挪，松手时滑走，放弃时滑回来：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const home = new TextView();
  home.text = '首页';
  home.paddingTop = 80;
  home.layout = { width: 'matchParent', height: 'matchParent' };
  const detail = new TextView();
  detail.text = '详情页：从左边缘往右滑';
  detail.paddingTop = 80;
  detail.background = new ColorDrawable('#ffffff');
  detail.layout = { width: 'matchParent', height: 'matchParent' };
  root.addView(home);
  root.addView(detail);
  activity.contentView = root;
  activity.handlesBack = true;

  activity.addEventListener('backprogress', (e) => {
    // 手势走了多远，详情页就往右挪多远，最多挪 120 dp
    detail.translationX = e.progress * 120;
  });
  activity.addEventListener('backcancel', () => {
    detail.animate({ translationX: 0 }, { duration: 150 });
  });
  activity.addEventListener('back', async () => {
    const width = detail.frame?.width ?? 400;
    await detail.animate({ translationX: width }, { duration: 200 });
    root.removeView(detail);
    activity.handlesBack = false;
  });
});
```

**效果**

- 从左边缘往里滑，详情页跟着手指往右挪，露出底下的首页。
- 松手：详情页从当前位置滑出屏幕右边，然后被拿掉。
- 滑回边缘再松手：详情页滑回原处。
- 按返回键：没有 `backprogress`，详情页直接从原处滑出去。

松手时 `progress` 不一定到 1：在 Pixel 6 上量到过一次，滑过去松手、完成了返回，最后一个 `backprogress` 的 `progress` 是 0.435。所以 `back` 里的动画从当前的 `translationX` 开始，不要假设上一帧已经到了终点。

## 浮层开着时用返回关掉它

弹窗、菜单这类浮层也是用视图拼的。打开浮层时把 `handlesBack` 设成 `true`，在 `back` 里关掉浮层，关掉之后按页面栈的情况把 `handlesBack` 改回去。写法见[用视图拼弹窗和菜单](overlays.md)。

## 不接管返回时

`handlesBack` 是 `false`（默认值）时，系统按它自己的规则处理返回，页面上不派发这四个事件：

- 页面被关掉：页面销毁，`application` 上派发 [`activitydestroy`](../api/application/activitydestroy-event.md)。在 Pixel 6（Android 17）上，用命令行启动的 App 按返回就是这样。
- 从 Android 12 起，从桌面打开的 App 在第一个页面按返回时，系统把 App 退到后台，页面不销毁，只派发 `pause`、`stop`。

两种情况都会派发 `pause`、`stop`，所以离开时要保存的数据放在 `pause` 里保存，不要只放在 `activitydestroy` 里。见[处理页面和它的生命周期](activities.md#离开页面时保存数据)。

页面销毁之后，`handlesBack` 照样能读写，不再起作用。

## 参见

- [`handlesBack`](../api/activity/handlesback.md)
- [`back`](../api/activity/back-event.md)、[`backstart`](../api/activity/backstart-event.md)、[`backprogress`](../api/activity/backprogress-event.md)、[`backcancel`](../api/activity/backcancel-event.md)
- [`BackEvent`](../api/back-event.md)：手势的进度、手指的位置、从哪条边滑进来
- [`animate()`](../api/view/animate.md)：松手和放弃时的动画
- [处理页面和它的生命周期](activities.md)：页面被关掉之后怎样
- [用视图拼弹窗和菜单](overlays.md)
