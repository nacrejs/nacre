# 处理页面和它的生命周期

这一篇讲怎么在页面来了时建界面，在页面进后台、回前台、销毁时做事，以及怎么处理配置变化和内存告警。用到 [`application`](../api/application.md) 上的 [`activitycreate`](../api/application/activitycreate-event.md)、[`activitydestroy`](../api/application/activitydestroy-event.md)、[`trimmemory`](../api/application/trimmemory-event.md) 事件，[`Activity`](../api/activity.md) 上的生命周期事件、[`lifecycleState`](../api/activity/lifecyclestate.md) 和 [`configuration`](../api/activity/configuration.md)。

页面（Activity）是系统为 App 创建的窗口，界面放在它上面。App 的进程和页面活得不一样长：`main.js` 只在进程启动时执行一次，页面由系统创建、由系统销毁，页面关了运行时照常运行。这些规则见[运行时怎么工作](../api/how-it-works.md#页面会来也会走)，这一篇讲在这些规则下怎么写代码。

## 推荐的做法

- **界面在 `activitycreate` 的回调里建，同步建完。** 这个事件在页面建好之后、画第一帧之前派发，回调里写进 [`contentView`](../api/activity/contentview.md) 的内容赶得上第一帧。`main.js` 的顶层执行时一个页面都没有。
- **页面上的事件在 `activitycreate` 的回调里订。** 订阅之前已经发生的生命周期事件不会补发。在这个回调里订，页面第一次的 `start`、`resume` 才收得到。
- **把建界面的代码写成一个函数，每来一个页面调一次。** 用户按返回关掉页面、再从桌面点开时，来的是一个新的页面，`main.js` 不再执行。界面要用的数据放在 JS 的变量或者本地存储里，新页面来时照着数据再建一遍。
- **配置变化不会重建页面。** 切深色模式、转屏之后页面还是原来那个，在 [`configurationchange`](../api/activity/configurationchange-event.md) 里读新的 `configuration`，自己改界面。

## 第一个例子

从空白 App 开始：页面来了时建界面，在控制台记下页面的来去和前后台。

```js
console.log('main.js 执行了，页面个数', application.activities.length);

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;
  const title = new TextView();
  title.text = '你好';
  title.textSize = 28;
  root.addView(title);
  activity.contentView = root;

  // 内容默认铺满整个屏幕，按系统栏的高度往里缩
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 16;
    root.paddingBottom = insets.systemBars.bottom;
  });

  for (const type of ['start', 'resume', 'pause', 'stop']) {
    activity.addEventListener(type, () => console.log('页面', type));
  }
  console.log('页面建好了', activity.lifecycleState, application.activities.length);
});

application.addEventListener('activitydestroy', (e) => {
  console.log('页面要销毁了，内容还在吗', e.activity.contentView !== null);
});
```

**效果**

- 控制台先输出 `main.js 执行了，页面个数 0`。
- 页面出现，状态栏下面是「你好」。控制台输出 `页面建好了 created 1`，接着是 `页面 start`、`页面 resume`。
- 切到别的 App，控制台输出 `页面 pause`、`页面 stop`；切回来输出 `页面 start`、`页面 resume`。
- 按返回键关掉页面时，控制台输出 `页面要销毁了，内容还在吗 true`。

## 知道页面进了后台、回到前台

页面上有四个生命周期事件：

| 事件 | 什么时候派发 |
| --- | --- |
| [`start`](../api/activity/start-event.md) | 页面变得看得见了 |
| [`resume`](../api/activity/resume-event.md) | 页面到了最前面，能接收用户的操作 |
| [`pause`](../api/activity/pause-event.md) | 页面离开了最前面 |
| [`stop`](../api/activity/stop-event.md) | 页面看不见了 |

页面在前台时才做的事（刷新数据、跑动画、轮询），在 `resume` 里开始，在 `pause` 里停：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const clock = new TextView();
  clock.textSize = 24;
  activity.contentView = clock;

  /** @type {ReturnType<typeof setInterval> | null} */
  let timer = null;
  const tick = () => { clock.text = new Date().toLocaleTimeString(); };

  activity.addEventListener('resume', () => {
    tick();
    if (timer === null) timer = setInterval(tick, 1000);
  });
  activity.addEventListener('pause', () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  });
});
```

**效果**：页面在最前面时，时间每秒更新一次。切到别的 App 时定时器停下，切回来时马上刷新一次，再接着每秒更新。

在 Pixel 6（Android 17）上量到的顺序：

| 发生了什么 | 页面收到的事件 |
| --- | --- |
| 页面建好、显示出来 | `start`、`resume` |
| 切到别的 App（比如用 [`openURL()`](../api/application/openurl.md) 打开了浏览器） | `pause`、`stop` |
| 切回来 | `start`、`resume` |
| App 在前台时被一条链接打开 | `pause`、`resume`，`application` 上的 `openurl` 在两者之间 |
| 按返回键关掉页面 | `pause`、`stop`；`stop` 在 `activitydestroy` 之后才到 |

这四个事件不能取消，回调在事情发生之后稍晚一点执行。回调里读 [`lifecycleState`](../api/activity/lifecyclestate.md)，读到的是这一刻的状态，可能已经往后走了：页面被关掉时，`stop` 的回调里读到的是 `'destroyed'`。所以要判断「现在在不在前台」，读 `lifecycleState`，不要靠记下最后收到的是哪个事件。

> **注意**：订阅之前已经发生的事件不会补发。在 `activitycreate` 之后过了一会儿才订 `resume`，如果页面那时已经在前台，要等下一次回到前台才收到。

## 离开页面时保存数据

用户正在编辑的内容，在 `pause` 里存起来。用户切到别的 App、按返回关掉页面，页面都会收到 `pause`：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const field = new EditText();
  field.hint = '写点什么';
  const saved = application.storage.get('draft');
  if (typeof saved === 'string') field.text = saved;
  activity.contentView = field;

  activity.addEventListener('pause', () => {
    application.storage.set('draft', field.text);
  });
});
```

**效果**：在输入框里写了字，按返回键关掉页面，再从桌面点开 App，新页面的输入框里还是那些字。

回调里用的是变量 `field`，不是 `activity.contentView`：页面销毁之后 `contentView` 读出 `null`，而页面被关掉时，生命周期事件可能在销毁之后才到（`stop` 就是这样）。视图本身还在，读得到最后的文字。

## 页面销毁时

页面要销毁时，`application` 上派发 [`activitydestroy`](../api/application/activitydestroy-event.md)。这个事件在系统销毁页面的那一刻派发，回调里页面和它的内容都还能用，[`application.activities`](../api/application/activities.md) 里也还有它。

`activitydestroy` 派发完之后：

- 页面从 [`application.activities`](../api/application/activities.md) 里拿掉。
- 它原来的内容变回[自由](../api/native-classes.md#视图建出来是自由的)的视图，JS 里的树不变，可以放进别的页面。
- 页面的 `contentView` 读出 `null`。再写一个视图抛 `DOMException`，`name` 是 `InvalidStateError`。
- 页面上正在跑的 [`animate()`](../api/view/animate.md) 兑现 `false`。
- 页面上再订的事件不会来。

什么时候页面会被销毁：

- 用户按返回键或者用返回手势关掉页面，而 [`handlesBack`](../api/activity/handlesback.md) 是 `false`。从 Android 12 起，从桌面打开的 App 按返回是退到后台，页面不销毁。
- 开发者选项里开着「不保留活动」时，切到别的 App 页面就销毁。测试「页面关了再打开」时可以打开它。

## 关掉页面、退到后台

页面的 [`finish()`](../api/activity/finish.md) 关掉页面，[`moveTaskToBack()`](../api/activity/movetasktoback.md) 把 App 退到后台、不关页面：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';

  const close = new TextView();
  close.text = '关掉页面';
  close.textSize = 20;
  close.addEventListener('click', () => activity.finish());

  const away = new TextView();
  away.text = '退到后台';
  away.textSize = 20;
  away.addEventListener('click', () => {
    activity.moveTaskToBack();
  });

  root.addView(close);
  root.addView(away);
  activity.contentView = root;
});
```

**效果**

- 点「关掉页面」：页面关掉，`application` 上派发 `activitydestroy`。从桌面再点开 App，来的是一个新的页面，派发新的 `activitycreate`。
- 点「退到后台」：回到桌面，页面没有关，[`lifecycleState`](../api/activity/lifecyclestate.md) 变成 `'created'`。从桌面再点开 App，回到同一个页面，派发 `start`、`resume`。

`finish()` 关掉之后，App 在最近任务里还在；要连最近任务里的这一项一起拿掉，用 [`finishAndRemoveTask()`](../api/activity/finishandremovetask.md)。`moveTaskToBack()` 不带参数时只在任务里的第一个页面上有效，App 只有一个页面时就是它。页面销毁之后再调这三个方法抛 `InvalidStateError`。

## 页面关了之后再打开

最后一个页面关了，运行时照常运行：定时器照常到期，网络请求照常进行，`application.activities` 是空数组。用户再打开 App 时，系统建一个新的页面，派发一次新的 `activitycreate`，`main.js` 不再执行。新页面的 `contentView` 是 `null`。

推荐把建界面写成一个函数，每个页面来时调一次：

```js
let taps = 0;

/** @param {Activity} activity */
function buildUI(activity) {
  const button = new TextView();
  button.textSize = 24;
  button.text = taps === 0 ? '点我' : '点了 ' + taps + ' 次';
  button.addEventListener('click', () => {
    taps++;
    button.text = '点了 ' + taps + ' 次';
  });
  activity.contentView = button;
}

application.addEventListener('activitycreate', (e) => buildUI(e.activity));
```

**效果**：点了几次之后关掉页面再打开，新页面上显示的还是「点了 N 次」。点击次数存在 JS 变量 `taps` 里，进程没被系统结束就一直在。

另一种写法是把同一棵视图树放进每个新页面：视图在顶层建一次，`activitycreate` 里写 `activity.contentView = root`。上一个页面销毁时这棵树已经变回自由的，放进新页面后在新页面上重建，在旧页面上加的监听器照样收得到点击，JS 变量里的数据也都在。代价是没有页面时这些视图也一直留在内存里。一个视图同一时刻只能在一个页面上：把已经在别的页面上的视图写成 `contentView`，它会从那个页面上移过来。

## 处理配置变化

页面的配置（[`Configuration`](../api/configuration.md)）包括屏幕方向、页面的宽高、[密度](../api/configuration/density.md)、系统的字体大小、深色模式、语言和书写方向。读 `activity.configuration` 每次得到一份新的快照。配置变了时页面上派发 `configurationchange`，事件不带新值，回调里再读一次 `configuration`。

视图建出来不带系统主题的样式，深色模式下系统不会替你改视图的颜色。跟着深色模式换颜色：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.paddingStart = 24;
  root.paddingTop = 80;
  const label = new TextView();
  label.text = '跟着深色模式换颜色';
  root.addView(label);
  activity.contentView = root;

  const paint = () => {
    const dark = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(dark ? '#121212' : '#ffffff');
    label.textColor = dark ? '#eeeeee' : '#222222';
  };
  paint();
  activity.addEventListener('configurationchange', paint);
});
```

**效果**

- 系统是深色模式时，页面是深灰底、浅色字；浅色模式时是白底、深色字。
- 在系统设置里切换深色模式，页面上派发 `configurationchange`，`isNightModeActive` 跟着变，界面换成另一套颜色。页面没有被重建，`lifecycleState` 还是 `'resumed'`。

配置变化时页面都不会重建：转屏、改字体大小、改语言、改显示大小都只派发 `configurationchange`。

事件只说「变了」，不说哪一项变了。要知道是哪一项，把上一份快照记下来比：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  let last = activity.configuration;
  activity.addEventListener('configurationchange', () => {
    const now = activity.configuration;
    if (now.orientation !== last.orientation) console.log('方向变了', now.orientation);
    if (now.fontScale !== last.fontScale) console.log('字体大小变了', now.fontScale);
    last = now;
  });
});
```

**效果**：转屏时输出 `方向变了 landscape`；在系统设置里调字体大小时输出 `字体大小变了` 和新的倍数。

改了显示大小、字体大小之后，视图上写过的 dp 和字号由运行时按新的值重新交给系统，代码不用处理，见[单位](../api/units.md#用户改了显示大小)。页面的宽高变了（转屏、分屏）之后，视图的位置和大小在下一次排版时重新算，要跟着改布局时监听视图的 [`layoutchange`](../api/view/layoutchange-event.md)。

## 收到内存告警时释放缓存

系统要 App 释放内存时，`application` 上派发 [`trimmemory`](../api/application/trimmemory-event.md)。它是整个 App 的事，没有页面时也会来：

```js
/** @type {Map<string, ArrayBuffer>} */
const cache = new Map();

application.addEventListener('trimmemory', (e) => {
  console.log('内存告警', e.level);
  cache.clear();
});
```

**效果**：在 Pixel 6（Android 17）上，App 打开浏览器、自己的界面全看不见时，控制台输出 `内存告警 uiHidden`；按返回关掉最后一个页面后，输出 `内存告警 background`。

[`level`](../api/trim-memory-event/level.md) 表示内存有多紧，取值见 [`TrimMemoryEvent`](../api/trim-memory-event.md)。`'uiHidden'` 表示 App 的界面全看不见了，这时适合释放只给界面用的缓存（解码好的图片、列表的数据），回到前台时再按需要重新取。从 Android 14 起，系统一般只发 `'uiHidden'` 和 `'background'` 两种。

在电脑上可以用 adb 给 App 发一次内存告警，试监听器有没有生效：

```bash
adb shell am send-trim-memory com.example.shop RUNNING_LOW
```

**效果**：控制台输出 `内存告警 runningLow`。同一个进程收过一级之后，再发同一级或者更低的，系统会拒绝。

## 参见

- [运行时怎么工作](../api/how-it-works.md#页面会来也会走)：进程和页面各活多久
- [`application`](../api/application.md)：`activitycreate`、`activitydestroy`、`trimmemory`、`activities`
- [`Activity`](../api/activity.md)：页面的生命周期事件、`lifecycleState`、`configuration`、`contentView`
- [`Configuration`](../api/configuration.md)：配置里有哪些值
- [处理返回键和返回手势](back.md)：让 JS 接管返回键，不让页面被关掉
- [避开系统栏和刘海](window-insets.md)：`windowinsetschange` 和窗口边衬
- [保存用户设置](save-settings.md)：`application.storage`
