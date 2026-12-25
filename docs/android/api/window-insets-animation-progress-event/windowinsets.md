---
type: reference
native: "android.view.WindowInsetsAnimation.Callback#onProgress"
---

# `WindowInsetsAnimationProgressEvent`：`windowInsets` 属性

**`windowInsets`** 只读属性是窗口边衬动画这一帧的边衬：键盘这一帧占了多高，状态栏、导航条各占多少。

## 值

一个 [`WindowInsets`](../window-insets.md)，或者 `null`。

- 只读。给它赋值抛 `TypeError`。
- 运行时派发的事件总是带着它，不会是 `null`。用 [`new`](constructor.md) 创建时没给，是 `null`。
- 七类边衬都在里面，单位是 [dp](../units.md)。在动的那几类（[`types`](../window-insets-animation/types.md)）是这一帧的值。
- 动画进行中，页面的 [`windowInsets`](../activity/windowinsets.md) 读出来的已经是动画终点的值，不是这一帧的。跟着键盘一帧一帧挪的界面，要用这里的值。
- 每一帧是一份新的快照。

在 Pixel 6（Android 17，Gboard）上，键盘弹出时 `ime.bottom` 每一帧依次是 0、0、14.9、80.4……一直增大到 346.3；收起时前两帧还是 346.3，之后减小到 0。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.softInputAdjust = 'resize';
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const spacer = new View();
  spacer.layout.height = 0;
  spacer.layout.weight = 1;
  const bar = new EditText();
  bar.hint = '说点什么';
  bar.layout.width = 'matchParent';
  root.addView(spacer);
  root.addView(bar);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets !== null) root.paddingBottom = insets.systemBars.bottom;
  });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    const insets = ev.windowInsets;
    if (insets === null) return;
    // 输入框已经在导航条上面了，只需再往上挪键盘比导航条高出的那一截
    bar.translationY = -Math.max(0, insets.ime.bottom - insets.systemBars.bottom);
  });
});
```

**效果**：点页面底下的输入框弹出键盘时，输入框跟着键盘一帧一帧往上移；收起时跟着往下回。在 Pixel 6 上录屏量过同样的做法：每一帧输入框的下沿和键盘的上沿差 1 像素以内。

切到表情面板这类不放动画的变化不派发这个事件，这段代码不跟着挪。两种都跟的写法见 [`WindowInsetsAnimation`](../window-insets-animation.md#输入栏跟着键盘移动) 的示例。

## 对应的 Android API

`WindowInsetsAnimation.Callback.onProgress(WindowInsets insets, List<WindowInsetsAnimation> runningAnimations)` 的参数 `insets`。Java 是像素，这里换成了 dp。Java 要求回调把边衬返回给系统，这里没有返回值，系统拿到的还是原来的边衬。

## 参见

- [`animations`](animations.md)：这一帧正在进行的动画
- [`WindowInsets`](../window-insets.md)
- [`windowinsetsanimationprogress`](../activity/windowinsetsanimationprogress-event.md)
