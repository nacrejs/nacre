# 处理页面和它的生命周期

这一篇讲怎么在页面来了时建界面，在页面进后台、回前台、销毁时做事，以及怎么处理配置变化和内存告警。用到 [`application`](../api/application.md) 上的 `activitycreate`、`activitydestroy`、`trimmemory` 事件，以及 [`Activity`](../api/activity.md) 上的生命周期事件、`lifecycleState` 和 `configuration`。

页面（Activity）是系统为 App 创建的窗口，界面放在它上面。App 的进程和页面活得不一样长：`main.js` 只在进程启动时执行一次，页面由系统创建、由系统销毁，页面关了运行时照常运行。这些规则见[运行时怎么工作](../api/how-it-works.md#页面会来也会走)，这一篇讲在这些规则下怎么写代码。

## 推荐的做法

- **界面在 `activitycreate` 的回调里建，同步建完。** 这个事件在页面建好之后、画第一帧之前派发，回调里通过 [`activity.setContentView()`](../api/activity.md#实例方法) 设上去的内容赶得上第一帧。`main.js` 顶层执行时一个页面都没有。
- **页面上的事件在 `activitycreate` 的回调里订。** 订阅之前已经发生的生命周期事件不会补发。在这个回调里订，页面第一次的 `start`、`resume` 才收得到。
- **把建界面的代码写成一个函数，每来一个页面调一次。** 所有视图构造函数（`new TextView(activity)` 等）都绑定创建它的那个 `Activity`。用户按返回关掉页面、再从桌面点开时，来的是一个新的页面，`main.js` 不再执行；数据放在 JS 变量或 [`application.storage`](../api/shared-preferences.md) 里，新页面来时照着数据新建一棵视图树。
- **配置变化不会重建页面。** 切深色模式、转屏之后页面还是原来那个，在 `configurationchange` 里读新的 `activity.configuration`，自己更新界面。

## 第一个例子

从空白 App 开始：页面来了时建界面，在控制台记下页面的来去和前后台。

```js
console.log('main.js 执行了，页面个数', application.activities.length);

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const title = new TextView(activity);
  title.text = '你好';
  title.setTextSize(0, dp(28));
  root.addView(title);
  activity.setContentView(root);

  // 内容默认铺满整个屏幕，按系统栏的原生 px 边衬设内边距
  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    root.setPadding(
      bars.left + dp(24),
      bars.top + dp(16),
      bars.right + dp(24),
      bars.bottom,
    );
  });

  for (const type of ['start', 'resume', 'pause', 'stop']) {
    activity.addEventListener(type, () => console.log('页面', type));
  }
  console.log('页面建好了', activity.lifecycleState, application.activities.length);
});

application.addEventListener('activitydestroy', (e) => {
  console.log('页面要销毁了', e.activity.lifecycleState);
});
```

**效果**

- 控制台先输出 `main.js 执行了，页面个数 0`。
- 页面出现，状态栏下面是「你好」。控制台输出 `页面建好了 created 1`，接着是 `页面 start`、`页面 resume`。
- 切到别的 App，控制台输出 `页面 pause`、`页面 stop`；切回来输出 `页面 start`、`页面 resume`。
- 按返回键关掉页面时，控制台输出 `页面要销毁了`。

## 知道页面进了后台、回到前台

页面上有四个生命周期事件：

| 事件 | 什么时候派发 |
| --- | --- |
| `start` | 页面变得看得见了 |
| `resume` | 页面到了最前面，能接收用户的操作 |
| `pause` | 页面离开了最前面 |
| `stop` | 页面看不见了 |

页面在前台时才做的事（刷新数据、跑动画、轮询），在 `resume` 里开始，在 `pause` 里停：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const clock = new TextView(activity);
  clock.setTextSize(0, Math.round(24 * activity.density));
  activity.setContentView(clock);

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

在整应用维度判断是否在前台，还可以监听 [`application`](../api/application.md) 的 `foreground` 与 `background` 事件或读取 `application.isForeground`。

要判断某个页面当前所处阶段，读 `activity.lifecycleState`（`'initialized'`、`'created'`、`'started'`、`'resumed'` 或 `'destroyed'`），不要只靠记下最后收到的事件名。

> **注意**：订阅之前已经发生的事件不会补发。在 `activitycreate` 之后过了一会儿才订 `resume`，如果页面那时已经在前台，要等下一次回到前台才收到。

## 离开页面时保存数据

用户正在编辑的内容，在 `pause` 里存起来。用户切到别的 App、按返回关掉页面，页面都会收到 `pause`：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const field = new EditText(activity);
  field.hint = '写点什么';
  const saved = application.storage.get('draft');
  if (typeof saved === 'string') field.text = saved;
  activity.setContentView(field);

  activity.addEventListener('pause', () => {
    application.storage.set('draft', field.text);
  });
});
```

**效果**：在输入框里写了字，按返回键关掉页面，再从桌面点开 App，新页面的输入框里还是那些字。

## 页面销毁时

页面要销毁时，`application` 上派发 `activitydestroy`。回调结束后，该页面从 `application.activities` 中移除，`activity.lifecycleState` 变为 `'destroyed'`。

页面销毁之后再调用 `finish()`、`finishAndRemoveTask()`、`moveTaskToBack()`、`reportFullyDrawn()`、`requestPermissions()` 或 `shouldShowRequestPermissionRationale()` 都会抛出 `InvalidStateError`。

## 关掉页面、退到后台

页面的 `finish()` 关掉页面，`moveTaskToBack()` 把 App 退到后台、不关页面：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const close = new TextView(activity);
  close.text = '关掉页面';
  close.setTextSize(0, dp(20));
  close.isClickable = true;
  close.addEventListener('click', () => activity.finish());

  const away = new TextView(activity);
  away.text = '退到后台';
  away.setTextSize(0, dp(20));
  away.isClickable = true;
  away.addEventListener('click', () => {
    activity.moveTaskToBack();
  });

  root.addView(close);
  root.addView(away);
  activity.setContentView(root);
});
```

**效果**

- 点「关掉页面」：页面关掉，`application` 上派发 `activitydestroy`。从桌面再点开 App，来的是一个新的页面，派发新的 `activitycreate`。
- 点「退到后台」：回到桌面，页面没有关，从桌面再点开 App 回到同一个页面，派发 `start`、`resume`。

`finish()` 关掉之后，App 在最近任务里还在；要连最近任务里的这一项一起拿掉，用 `finishAndRemoveTask()`。`moveTaskToBack()` 可选传 `{ nonRoot?: boolean }`。

## 页面关了之后再打开

最后一个页面关了，运行时照常运行：定时器照常到期，网络请求照常进行，`application.activities` 是空数组。用户再打开 App 时，系统建一个新的页面，派发一次新的 `activitycreate`，`main.js` 不再执行。

推荐把建界面写成一个函数，每个页面来时用新的 `activity` 重新构造一次：

```js
let taps = 0;

/** @param {Activity} activity */
function buildUI(activity) {
  const button = new TextView(activity);
  button.setTextSize(0, Math.round(24 * activity.density));
  button.isClickable = true;
  button.text = taps === 0 ? '点我' : '点了 ' + taps + ' 次';
  button.addEventListener('click', () => {
    taps++;
    button.text = '点了 ' + taps + ' 次';
  });
  activity.setContentView(button);
}

application.addEventListener('activitycreate', (e) => buildUI(e.activity));
```

**效果**：点了几次之后关掉页面再打开，新页面上显示的还是「点了 N 次」。点击次数存在 JS 变量 `taps` 里，进程没被系统结束就一直在。

## 处理配置变化

页面的 `activity.configuration` 包含屏幕方向（`orientation`）、dp 参考尺寸（`screenWidthDp`、`screenHeightDp`、`smallestScreenWidthDp`）、像素密度（`density`）、系统字体缩放（`fontScale`）、深色模式（`isNightModeActive`）、语言列表（`locales`）与书写方向（`layoutDirection`）。配置变了时页面派发 `configurationchange`，回调里重新读取 `activity.configuration`。

视图建出来不带系统主题的样式，深色模式下系统不会替你改视图的颜色。跟着深色模式换颜色：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new LinearLayout(activity);
  root.setPadding(dp(24), dp(80), dp(24), 0);

  const label = new TextView(activity);
  label.text = '跟着深色模式换颜色';
  root.addView(label);
  activity.setContentView(root);

  const paint = () => {
    const dark = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(dark ? Color.parseColor('#FF121212') : Color.WHITE);
    label.setTextColor(dark ? Color.parseColor('#FFEEEEEE') : Color.parseColor('#FF222222'));
  };
  paint();
  activity.addEventListener('configurationchange', paint);
});
```

**效果**

- 系统是深色模式时，页面是深灰底、浅色字；浅色模式时是白底、深色字。
- 在系统设置里切换深色模式，页面上派发 `configurationchange`，`isNightModeActive` 跟着变，界面换成另一套颜色，页面不会重建。

要对比哪一项配置变了，把上一次的 `activity.configuration` 记下来进行比较：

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

**效果**：转屏或调字体大小时输出对应变化项。

由于界面尺寸与内边距在 JS 里使用原生 `px`，当用户在系统设置里改变「显示大小」（`density` 变化）或「字体大小」（`fontScale` 变化）时，若需要按 `dp` 比例重新缩放，也在 `configurationchange` 中根据新的 `activity.density` / `activity.configuration.fontScale` 重新设置。

## 收到内存告警时释放缓存

系统要 App 释放内存时，`application` 上派发 [`trimmemory`](../api/trim-memory-event.md)。它是整个 App 的事，没有页面时也会来：

```js
/** @type {Map<string, ArrayBuffer>} */
const cache = new Map();

application.addEventListener('trimmemory', (e) => {
  console.log('内存告警', e.level);
  cache.clear();
});
```

[`level`](../api/trim-memory-event.md#实例属性) 取值见 [`TrimMemoryEvent`](../api/trim-memory-event.md)。`'uiHidden'` 表示 App 的界面全看不见了，适合释放只给界面用的缓存。在电脑上可以用 adb 给 App 发一次内存告警测试监听器：

```bash
adb shell am send-trim-memory com.example.shop RUNNING_LOW
```

## 参见

- [运行时怎么工作](../api/how-it-works.md#页面会来也会走)：进程和页面各活多久
- [`application`](../api/application.md)：`activitycreate`、`activitydestroy`、`trimmemory`、`activities`、`isForeground`
- [`Activity`](../api/activity.md)：页面的生命周期事件、`lifecycleState`、`configuration`、`setContentView()`
- [处理返回键和返回手势](back.md)：让 JS 接管返回键，不让页面被关掉
- [避开系统栏和刘海](window-insets.md)：`insetschange` 和窗口边衬
- [保存用户设置](save-settings.md)：`application.storage`
