# 跟着键盘移动界面

输入框拿到焦点时，键盘从屏幕底部弹出来，盖住页面下面的一部分。这一篇讲怎么让输入框和它旁边的按钮不被挡住：系统默认怎么做，怎么换成自己移动内容，怎么一帧一帧地跟着键盘的动画走，以及几种没有动画的变化。涉及 [`Activity`](../api/activity.md) 的 [`softInputAdjust`](../api/activity/softinputadjust.md)、[`windowInsets`](../api/activity/windowinsets.md) 和键盘动画的四个事件。

键盘占的地方用窗口边衬表示。窗口边衬是窗口四条边上被系统的东西占掉的宽度，单位是 dp：状态栏占顶边，导航条占底边，键盘也占底边。键盘占的那份在 `activity.windowInsets.ime` 里，键盘收起时四条边都是 0。状态栏和导航条怎么处理见[避开系统栏和刘海](window-insets.md)。

## 推荐的做法

- **写 `activity.softInputAdjust = 'resize'`，自己移动内容。** 系统默认把整个页面往上推，只推到光标那一行露出来，输入框的下半截和下面的按钮还压在键盘底下。
- **跟着动画逐帧移动。** 监听 `windowinsetsanimationprogress`，每一帧的键盘高度从事件的 `windowInsets` 读，不读 `activity.windowInsets`。
- **没有动画的变化照 `windowinsetschange` 移动。** 切到表情面板这类变化，系统不放动画，只派发 `windowinsetschange`。动画进行中（`windowinsetsanimationprepare` 到 `windowinsetsanimationend` 之间）不照它移动。
- **`windowinsetsanimationend` 之后再读一次 `activity.windowInsets`。** 用返回手势收起键盘、划到一半放弃时，`end` 之后键盘又回来了。

## 第一个例子

从空白 App 开始，做一个聊天页：上面是消息，最下面是一条输入栏。键盘弹出、收起时，输入栏贴着键盘一起移动。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  // 1. 系统不推页面，由下面的代码移动输入栏
  activity.softInputAdjust = 'resize';

  const root = new LinearLayout();
  root.orientation = 'vertical';

  const messages = new TextView();
  messages.text = '这里是聊天记录';
  messages.paddingStart = 16;
  messages.layout = { width: 'matchParent', height: 0, weight: 1 };

  const bar = new EditText();
  bar.hint = '说点什么';
  bar.isMultiline = false;
  bar.background = new ColorDrawable('#f2f3f5');
  bar.paddingStart = 16;
  bar.paddingEnd = 16;
  bar.layout = { width: 'matchParent', height: 56 };

  root.addView(messages);
  root.addView(bar);
  activity.contentView = root;

  // 2. 按窗口边衬摆放：避开状态栏和导航条；键盘比导航条高出多少，输入栏往上挪多少
  /** @param {WindowInsets} insets */
  function place(insets) {
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
    bar.translationY = -Math.max(0, insets.ime.bottom - insets.systemBars.bottom);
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
    const insets = activity.windowInsets;
    if (insets !== null) place(insets);
  });

  // 4. 没有动画的变化：页面刚显示、切到表情面板
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null || animating) return;
    place(insets);
  });
});
```

**效果**

- 页面上面是消息，最下面是一条浅灰色的输入栏，在导航条上面。
- 点输入栏，键盘从底部弹出来，输入栏跟着键盘往上移，每一帧都贴在键盘上面。
- 键盘收起时，输入栏跟着回到底部。
- 切到表情面板、键盘变高时，输入栏移到新的高度。

在 Pixel 6（Android 17）上实测（`softInputAdjust` 是 `'resize'`，在 `windowinsetsanimationprogress` 里把最下面的输入栏往上挪 `ime.bottom - systemBars.bottom`）：键盘弹出、收起的每一帧，输入栏的下沿和键盘的上沿相差不到 1 像素。

四个要点：

- `softInputAdjust` 写成 `'resize'` 之后，系统不推页面，页面的大小也不变，只有窗口边衬变了。内容要靠代码移动。
- 每一帧的事件是当场派发的，监听器里改的属性和键盘这一帧画在一起。
- 这里用 [`translationY`](../api/view/translationy.md) 移动输入栏：只挪画出来的位置，不重新排版。输入栏往上挪了之后，会盖住消息区的最下面一段。要让消息区跟着变矮、最后一条消息露出来，改 `root.paddingBottom` 而不是 `translationY`，`place()` 里写成 `root.paddingBottom = Math.max(insets.ime.bottom, insets.systemBars.bottom)`。这种写法每一帧都重新排版。
- 页面刚显示时没有键盘动画，第一次摆放来自 `windowinsetschange`。

## 系统默认怎么做

`softInputAdjust` 决定键盘弹出时系统推不推页面：

| 取值 | 系统做什么 |
| --- | --- |
| `'unspecified'` | 默认值。系统自己选：页面里有看得见的、能滚动的容器时按 `'resize'` 做，没有时按 `'pan'` 做 |
| `'pan'` | 把整个页面往上推，推到拿焦点的输入框的光标露出来为止 |
| `'resize'` | 不推，页面的大小也不变。只有窗口边衬变了 |
| `'nothing'` | 不推。窗口边衬照样变 |

四个取值下，键盘动画的事件和 `windowinsetschange` 都照样派发。

在 Pixel 6（Android 17）上，一个没有滚动容器的页面，最下面的输入框拿到焦点时量到：

| `softInputAdjust` | 整个页面 | 最下面的输入框 |
| --- | --- | --- |
| `'unspecified'`、`'pan'` | 往上推了 287.2 dp | 上沿到了 539 dp，键盘的上沿在 568 dp，输入框的下半截还在键盘底下 |
| `'resize'`、`'nothing'` | 不动 | 不动，整个在键盘底下 |

所以 `'pan'` 只保证光标那一行看得见。输入框外面的边框、下面的「发送」按钮，还压在键盘底下。要整条输入栏都露出来，写 `'resize'` 自己移动。

页面里有滚动容器时，`'unspecified'` 按 `'resize'` 做，系统不推页面，输入框可能整个被键盘挡住。

## 读键盘有多高

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log('键盘占了底下 ' + insets.ime.bottom + ' dp');
  });
});
```

**效果**：键盘弹出、收起之后，控制台输出键盘占的高度；收起时是 `0`。在 Pixel 6（Android 17）上用 Gboard，弹出时约 346.29 dp。

- `ime.bottom` 包含导航条那一段：键盘弹着时，它比 `systemBars.bottom` 大，多出来的才是键盘盖住的内容区。
- `activity.windowInsets` 在页面的窗口还没显示出来（`activitycreate` 里）和页面销毁之后是 `null`，所以先判空。
- `windowinsetschange` 是当场派发的。

## 一帧一帧地跟着键盘的动画

键盘弹出、收起时，页面上依次派发：

| 顺序 | 事件 | 这时 |
| --- | --- | --- |
| 1 | [`windowinsetsanimationprepare`](../api/activity/windowinsetsanimationprepare-event.md) | 动画要开始了。读 `activity.windowInsets` 还是开始时的值 |
| 2 | [`windowinsetschange`](../api/activity/windowinsetschange-event.md) | `activity.windowInsets` 已经是结束时的值 |
| 3 | [`windowinsetsanimationstart`](../api/activity/windowinsetsanimationstart-event.md) | 动画开始。动画对象的 `lowerBound`、`upperBound` 有了 |
| 4 | [`windowinsetsanimationprogress`](../api/activity/windowinsetsanimationprogress-event.md) | 每一帧一次。事件的 `windowInsets` 是这一帧的值 |
| 5 | [`windowinsetsanimationend`](../api/activity/windowinsetsanimationend-event.md) | 动画结束 |

四个动画事件都是当场派发的，不能取消。从第 2 步起，`activity.windowInsets` 一直是结束时的值，所以动画进行中，每一帧的值只能从 `windowinsetsanimationprogress` 的 `windowInsets` 读。照 `windowinsetschange` 移动的代码要跳过动画进行中的那一次，不然内容在第一帧就跳到了终点。

每个事件带的 [`WindowInsetsAnimation`](../api/window-insets-animation.md) 描述这一次动画，同一次动画在几个事件里是同一个对象：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetsanimationstart', (ev) => {
    const a = ev.animation;
    if (a === null || !a.types.includes('ime')) return;
    const height = a.upperBound === null ? 0 : a.upperBound.bottom;
    console.log('键盘动画', a.duration, height);
  });
});
```

**效果**：键盘弹出、收起时，控制台输出动画的时长（毫秒）和键盘的高度（dp）。在 Pixel 6（Android 17）上用 Gboard，弹出和收起的时长都是 285，高度都约是 346.29。

在 Pixel 6（Android 17）上量到的：

- 弹出、收起都是 285 毫秒，`windowinsetsanimationprogress` 来 26 到 28 次，相邻两次隔 11 到 18 毫秒。
- 收起时 `lowerBound.bottom` 也是 0、`upperBound.bottom` 也是键盘的高，不是反过来的。
- 每一帧的 `ime.bottom` 等于 `lowerBound.bottom + (upperBound.bottom - lowerBound.bottom) * interpolatedFraction`，相差不到 1 dp。

## 没有动画的变化

有些变化系统不放动画，只派发 `windowinsetschange`，四个动画事件都不来。在 Pixel 6（Android 17）上用 Gboard 量到的：

- 切到表情面板：`ime.bottom` 从 346.3 dp 直接变成 470.1 dp。换回字母键盘时反过来。
- 表情面板展开：每 10 毫秒左右派发一次，`ime.bottom` 从 441.5 dp 一步步变到 547.4 dp。
- 同一个键盘里换中英文：键盘的高度不变，什么事件都没有。

所以除了动画事件，还要听 `windowinsetschange`，像第一个例子那样。

## 用返回手势收起键盘

用户从屏幕边上划返回手势，键盘跟着手指往下收。这时也派发四个动画事件，动画对象的 `duration` 是 `null`，因为它跟着手指走、没有固定的时长。在 Pixel 6（Android 17）上量到 56 到 84 帧。

用户划到一半放弃时，键盘回到原来的位置：

- 照样派发 `windowinsetsanimationend`，动画对象的 `fraction` 是 1。
- 紧接着派发一次 `windowinsetschange`，`ime.bottom` 回到键盘的高。键盘弹回来时没有动画。

所以看到 `end` 不能就当键盘收起了。`end` 的监听器里读一次 `activity.windowInsets`，按它摆放，第一个例子就是这么做的。

## 键盘弹着时转屏

在 Pixel 6（Android 17）上用 Gboard 量到的：

- 转成横屏时，Gboard 铺满整个屏幕，不占窗口边衬：`ime.bottom` 是 0。键盘动画照样来，200 毫秒，`upperBound.bottom` 是 0。
- 转回竖屏时，100 毫秒里来了三次 `windowinsetschange`，`ime.bottom` 依次是 482.3、0、346.3 dp，然后键盘照常弹出（285 毫秒）。

中间那两个值是系统给的，照它们移动的内容会跳一下。

## 弹出和收起键盘

键盘跟着输入框的焦点走：

- 用户点输入框，或者代码调 [`focus()`](../api/view/focus.md)，键盘弹出。
- 代码调 [`blur()`](../api/view/blur.md)，键盘收起。

拿到焦点时不想弹系统键盘，写输入框的 [`showSoftInputOnFocus`](../api/edit-text/showsoftinputonfocus.md) 为 `false`。详见[做一个输入框](text-input.md#用代码拿焦点和收起键盘)。

## 参见

- [`Activity`](../api/activity.md)：`softInputAdjust`、`windowInsets` 和这几个事件
- [`WindowInsetsAnimation`](../api/window-insets-animation.md)：一次键盘动画
- [`WindowInsetsAnimationEvent`](../api/window-insets-animation-event.md)、[`WindowInsetsAnimationProgressEvent`](../api/window-insets-animation-progress-event.md)：动画事件的事件对象
- [`WindowInsets`](../api/window-insets.md)：窗口边衬
- [避开系统栏和刘海](window-insets.md)：状态栏、导航条
- [做一个输入框](text-input.md)
