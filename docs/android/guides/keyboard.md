# 跟着键盘移动界面

输入框拿到焦点时，键盘从屏幕底部弹出来，盖住页面下面的一部分。这一篇讲怎么让输入框和它旁边的按钮不被挡住：怎么设置 `softInputAdjust`，怎么一帧一帧地跟着键盘动画走，以及没有动画时的 `insetschange` 更新。涉及 [`Activity`](../api/activity.md) 的 `softInputAdjust` 和四个键盘动画事件，以及 [`View`](../api/view.md) 的 `insetschange` 和 `rootWindowInsets`。

键盘占用的边衬可通过 `WindowInsets.getInsets(WindowInsetsType.ime())` 读取，单位是**原生物理像素（`px`）**；键盘收起时四条边都是 `0`。状态栏和导航条的处理见[避开系统栏和刘海](window-insets.md)。

## 推荐的做法

- **写 `activity.softInputAdjust = 'resize'`，自己移动内容。** 这样系统不会整页顶推，界面可按原生 `px` 精确移动或调整内边距。
- **跟着动画逐帧移动。** 监听 `Activity` 的 `windowinsetsanimationprogress`，每一帧的键盘高度从 `ev.windowInsets` 读取。
- **没有动画的变化照 `View` 的 `insetschange` 移动。** 动画进行中（`windowinsetsanimationprepare` 到 `windowinsetsanimationend` 之间）忽略 `insetschange`，避免提前跳到终点。
- **`windowinsetsanimationend` 之后再读一次 `root.rootWindowInsets`。** 交互手势收起键盘若中途取消，键盘回到展开高度，需要按结束后的实际边衬对齐。

## 第一个例子

从空白 App 开始，做一个聊天页：上面是消息，最下面是一条输入栏。键盘弹出、收起时，输入栏贴着键盘一起移动。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);

  // 1. 由 JS 自己根据边衬移动输入栏
  activity.softInputAdjust = 'resize';

  const root = new LinearLayout(activity);
  root.orientation = 'vertical';

  const messages = new TextView(activity);
  messages.text = '这里是聊天记录';
  messages.setPadding(dp(16), 0, dp(16), 0);

  const bar = new EditText(activity);
  bar.hint = '说点什么';
  bar.setSingleLine(true);
  bar.background = new ColorDrawable(Color.parseColor('#FFF2F3F5'));
  bar.setPadding(dp(16), 0, dp(16), 0);

  root.addView(messages, new LinearLayoutParams(LayoutParams.MATCH_PARENT, 0, 1));
  root.addView(bar, new LinearLayoutParams(LayoutParams.MATCH_PARENT, dp(56)));
  activity.setContentView(root);

  // 2. 按窗口边衬（原生 px）摆放：键盘比导航条高出多少，输入栏往上挪多少
  /** @param {WindowInsets} insets */
  function place(insets) {
    const bars = insets.getInsets(WindowInsetsType.systemBars());
    const ime = insets.getInsets(WindowInsetsType.ime());
    root.setPadding(bars.left, bars.top, bars.right, bars.bottom);
    bar.translationY = -Math.max(0, ime.bottom - bars.bottom);
  }

  // 3. 键盘动画进行中时，由每一帧的事件来摆放
  let animating = false;
  activity.addEventListener('windowinsetsanimationprepare', () => {
    animating = true;
  });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) place(ev.windowInsets);
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    animating = false;
    if (root.rootWindowInsets !== null) place(root.rootWindowInsets);
  });

  // 4. 没有动画的变化：页面刚显示、切到表情面板
  root.addEventListener('insetschange', (ev) => {
    if (!animating) place(ev.insets);
  });
});
```

**效果**

- 点输入栏，键盘从底部弹出来，输入栏跟着键盘一帧一帧往上移，贴在键盘上方。
- 键盘收起时，输入栏跟着回到底部。
- 如果希望消息区高度随键盘压缩而非被输入栏遮挡，可在 `place()` 中改写 `root.setPadding(bars.left, bars.top, bars.right, Math.max(ime.bottom, bars.bottom))` 并保持 `bar.translationY = 0`。

## `softInputAdjust` 模式

`activity.softInputAdjust` 决定键盘弹出时窗口的行为：

| 取值 | 作用 |
| --- | --- |
| `'unspecified'` | 默认值，由系统决定 |
| `'pan'` | 系统自动平移窗口以露出焦点光标 |
| `'resize'` | 调整窗口或边衬以腾出键盘空间（推荐用于自定义跟随） |
| `'nothing'` | 不平移也不压缩窗口，边衬仍通过事件通知 |

写入非法字符串时控制台输出警告并保持原值。

## 读键盘有多高

```js
root.addEventListener('insetschange', (ev) => {
  const ime = ev.insets.getInsets(WindowInsetsType.ime());
  console.log('键盘占了底下 ' + ime.bottom + ' px');
});
```

**效果**：键盘弹出、收起后输出键盘底边高度（原生 `px`）；收起时为 `0`。

## 一帧一帧地跟着键盘的动画

键盘弹出、收起时，页面上依次派发：

| 顺序 | 目标 | 事件 | 这时 |
| --- | --- | --- | --- |
| 1 | `Activity` | `windowinsetsanimationprepare` | 动画准备开始 |
| 2 | `View` | `insetschange` | 窗口目标边衬已更新 |
| 3 | `Activity` | `windowinsetsanimationstart` | 动画开始，`lowerBound` / `upperBound`（原生 `px`）就绪 |
| 4 | `Activity` | `windowinsetsanimationprogress` | 每一帧一次，通过 `ev.windowInsets` 读取该帧边衬 |
| 5 | `Activity` | `windowinsetsanimationend` | 动画结束 |

同一次动画在四个动画事件中共享同一个 [`WindowInsetsAnimation`](../api/window-insets-animation.md) 实例：

```js
activity.addEventListener('windowinsetsanimationstart', (ev) => {
  const a = ev.animation;
  if (a === null || (a.typeMask & WindowInsetsType.ime()) === 0) return;
  const height = a.upperBound === null ? 0 : a.upperBound.bottom;
  console.log('键盘动画时长(ms):', a.durationMillis, '高度(px):', height);
});
```

## 主动弹出和收起键盘

可以通过 [`Activity`](../api/activity.md) 的 `showSoftInput(view)` 与 `hideSoftInput(view?)` 控制键盘显隐：

```js
field.requestFocus();
activity.showSoftInput(field);

// 收起键盘
activity.hideSoftInput(field);
field.clearFocus();
```

拿到焦点时不想自动弹出软键盘，可设置输入框的 `showSoftInputOnFocus = false`。详见[做一个输入框](text-input.md)。

## 参见

- [`Activity`](../api/activity.md)：`softInputAdjust`、`showSoftInput()`、`hideSoftInput()`
- [`WindowInsetsAnimation`](../api/window-insets-animation.md)
- [`WindowInsetsAnimationEvent`](../api/window-insets-animation-event.md)、[`WindowInsetsAnimationProgressEvent`](../api/window-insets-animation-progress-event.md)
- [`WindowInsets`](../api/window-insets.md)、[`WindowInsetsType`](../api/window-insets-type.md)
- [避开系统栏和刘海](window-insets.md)
- [做一个输入框](text-input.md)
