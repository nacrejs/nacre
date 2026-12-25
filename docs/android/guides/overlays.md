# 用视图拼弹窗和菜单

这一篇讲怎么在页面的最上层用视图做浮层：居中的弹窗、从底部升起的面板、贴着按钮弹出的菜单、过一会儿自己消失的提示，以及点外面关掉、按返回关掉、让读屏只在浮层里转。用到 [`FrameLayout`](../api/frame-layout.md)、[`View`](../api/view.md) 的 [`layout`](../api/view/layout.md) 和 [`animate()`](../api/view/animate.md)、页面的 [`handlesBack`](../api/activity/handlesback.md) 和 [`back`](../api/activity/back-event.md) 事件。

浮层就是后加进页面根视图的几个视图：它们画在原来的内容上面，也先收到触摸。

## 推荐的做法

- **页面的根用 `FrameLayout`。** 原来的内容是它的第一个子视图，浮层打开时加在后面，盖在内容上；关掉时拿掉。
- **浮层分两层：遮罩和面板。** 遮罩铺满整个页面、半透明，点它关掉浮层；面板放在遮罩里，按 `layout.gravity` 摆在正中或底部。
- **打开时把 `handlesBack` 设成 `true`，在 `back` 里关掉浮层**，关掉之后按页面的情况改回去。用户按返回时先关浮层，不会直接离开页面。
- **打开时让读屏只在浮层里转**：后面的内容写 `importantForAccessibility = 'noHideDescendants'`，浮层写 `accessibilityPaneTitle`；关掉时改回来。
- **打开、关掉都写成函数**，几个入口（遮罩、按钮、返回）都调同一个关闭函数。

## 第一个例子

从空白 App 开始：页面上一个「删除」，点它弹出一个居中的确认框。点「取消」、点框外面、按返回都能关掉。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout();

  const content = new LinearLayout();
  content.orientation = 'vertical';
  content.paddingStart = 24;
  const remove = new TextView();
  remove.text = '删除';
  remove.textSize = 20;
  remove.paddingTop = 16;
  remove.paddingBottom = 16;
  content.addView(remove);
  root.addView(content);

  const overlay = new FrameLayout();
  overlay.background = new ColorDrawable('#00000066');
  overlay.accessibilityPaneTitle = '删除这条记录？';

  const panel = new LinearLayout();
  panel.orientation = 'vertical';
  panel.background = new ColorDrawable('#ffffff');
  panel.isClickable = true;
  panel.layout = { width: 280, height: 'wrapContent', gravity: ['centerHorizontal', 'centerVertical'] };
  panel.paddingTop = 24;
  panel.paddingBottom = 8;
  panel.paddingStart = 24;
  panel.paddingEnd = 24;

  const message = new TextView();
  message.text = '删除这条记录？删除之后不能恢复。';
  const actions = new LinearLayout();
  actions.gravity = ['end'];
  actions.layout = { width: 'matchParent', height: 'wrapContent', margin: { top: 16 } };
  const cancel = new TextView();
  cancel.text = '取消';
  cancel.paddingTop = 12;
  cancel.paddingBottom = 12;
  cancel.paddingEnd = 24;
  const confirm = new TextView();
  confirm.text = '删除';
  confirm.textColor = '#d32f2f';
  confirm.paddingTop = 12;
  confirm.paddingBottom = 12;
  actions.addView(cancel);
  actions.addView(confirm);
  panel.addView(message);
  panel.addView(actions);
  overlay.addView(panel);

  function open() {
    if (overlay.parent !== null) return;
    root.addView(overlay);
    activity.handlesBack = true;
    content.importantForAccessibility = 'noHideDescendants';
  }

  function close() {
    if (overlay.parent === null) return;
    root.removeView(overlay);
    activity.handlesBack = false;
    content.importantForAccessibility = 'auto';
  }

  remove.addEventListener('click', open);
  overlay.addEventListener('click', close);
  cancel.addEventListener('click', close);
  confirm.addEventListener('click', () => {
    console.log('删除了');
    close();
  });
  activity.addEventListener('back', close);

  activity.contentView = root;
});
```

**效果**

- 点「删除」，整个页面盖上一层半透明的黑色，正中是一个 280 dp 宽的白色框，上面是提示，右下角是「取消」和红色的「删除」。
- 点「取消」、点白框外面的黑色区域、按返回键或者用返回手势，框都关掉，回到原来的页面。
- 点框里的「删除」，控制台输出「删除了」，框关掉。
- 框开着时，读屏摸不到后面的「删除」，只在框里转。

各部分的作用：

- `overlay` 没写 `layout`，在 `FrameLayout` 里默认铺满整个 `root`，它的背景就是遮罩。`'#00000066'` 是黑色、透明度 `66`（约 40%），见[颜色](../api/colors.md)。
- `overlay` 听着 `click`，所以点在遮罩上的触摸由它收下，传不到后面的内容。
- `panel.isClickable = true`：点在白框的空白处，这一下由白框收下，不会落到遮罩上把框关掉。
- `open()`、`close()` 开头先判断，重复调也不会出错：拿掉一个已经不在的视图会抛 `NotFoundError`。

单独试下面某一节时，先写这几行，再把那一节的代码接在后面：

```js
const root = new FrameLayout();
const content = new LinearLayout();
root.addView(content);
const overlay = new FrameLayout();
overlay.background = new ColorDrawable('#00000066');
const panel = new LinearLayout();
panel.orientation = 'vertical';
panel.background = new ColorDrawable('#ffffff');
panel.isClickable = true;
overlay.addView(panel);
```

## 用返回键关掉

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.contentView = root;

  /** @type {View[]} */
  const pages = [];
  const syncBack = () => {
    activity.handlesBack = overlay.parent !== null || pages.length > 0;
  };

  activity.addEventListener('back', () => {
    if (overlay.parent !== null) {
      root.removeView(overlay);
    } else {
      const top = pages.pop();
      if (top !== undefined) root.removeView(top);
    }
    syncBack();
  });

  root.addView(overlay);
  syncBack();
});
```

**效果**：浮层开着时按返回，先关浮层；App 自己的页面栈里还有页面时，再按返回退一层；都没有了，`handlesBack` 回到 `false`，再按返回由系统处理。

- 系统在用户开始返回之前就要知道这一次由谁处理，所以打开、关掉浮层之后马上把 `handlesBack` 改对，不能等到 `back` 里再决定。
- `handlesBack` 是 `true` 时按返回键派发 `back`，App 不离开前台。
- 返回的全部事件和跟着返回手势做动画，见[处理返回键和返回手势](back.md)。

## 让读屏只在浮层里转

浮层盖住了后面的内容，但读屏（TalkBack）还能摸到被盖住的视图。打开时：

```js
content.importantForAccessibility = 'noHideDescendants';
overlay.accessibilityPaneTitle = '选择支付方式';
root.addView(overlay);
```

关掉时：

```js
root.removeView(overlay);
content.importantForAccessibility = 'auto';
```

**效果**

- 打开后，`content` 连同它里面的视图从读屏里消失，读屏只在浮层里转；改回 `'auto'` 后又能摸到。
- 浮层出现时，读屏念 [`accessibilityPaneTitle`](../api/view/accessibilitypanetitle.md) 写的标题；消失时，读屏念页面所在窗口的标题。

[`importantForAccessibility`](../api/view/importantforaccessibility.md) 的默认值是 `'auto'`；你给 `content` 写过别的值，关掉时改回那个值。详见[让读屏念对你的界面](accessibility.md#弹出浮层时)。

## 淡入淡出

```js
application.addEventListener('activitycreate', async (e) => {
  e.activity.contentView = root;

  overlay.alpha = 0;
  root.addView(overlay);
  await overlay.animate({ alpha: 1 }, { duration: 150 });

  const finished = await overlay.animate({ alpha: 0 }, { duration: 150 });
  if (overlay.parent === root) root.removeView(overlay);
  console.log(finished);
});
```

**效果**：浮层在 150 毫秒里从透明变成不透明，再在 150 毫秒里淡出、拿掉。控制台输出 `true`。

- `animate()` 要在视图放进页面之后调，自由时它拒绝成 `InvalidStateError`。所以先 `addView()`，再动画。
- 淡出时先等动画结束再拿掉视图，不然动画还没播就看不见了。动画被打断（比如又调了一次 `animate()`）时 Promise 兑现 `false`，这时也照样拿掉，所以拿掉之前判断一下它还在不在。
- 动画时长会乘上系统的「动画时长缩放」，见 [`animate()`](../api/view/animate.md)。

## 从底部升起的面板

```js
panel.layout = { width: 'matchParent', height: 'wrapContent', gravity: ['bottom'] };
panel.paddingTop = 16;
panel.paddingBottom = 16;
const item = new TextView();
item.text = '分享';
item.paddingTop = 12;
item.paddingBottom = 12;
item.paddingStart = 24;
panel.addView(item);

application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  activity.contentView = root;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    panel.paddingBottom = 16 + insets.systemBars.bottom;
  });

  overlay.alpha = 0;
  panel.translationY = 48;
  root.addView(overlay);
  await Promise.all([
    overlay.animate({ alpha: 1 }, { duration: 200 }),
    panel.animate({ translationY: 0 }, { duration: 200 }),
  ]);
});
```

**效果**：遮罩淡入，同时白色的面板从下面 48 dp 处升到贴着屏幕底边。面板和屏幕一样宽，下内边距加上了导航栏的高度，最后一项不会被导航栏盖住。

- `gravity: ['bottom']` 让面板在遮罩里贴着底边。
- [`translationY`](../api/view/translationy.md) 只改画在哪，不改排版的位置；动画结束时是 0，面板回到排版给的位置。

## 贴着按钮弹出的菜单

菜单要出现在某个按钮的正下方，而按钮和菜单不在同一个父视图里。用两者在窗口里的位置算出菜单的外边距：

```js
const more = new TextView();
more.text = '更多';
content.addView(more);

const menu = new LinearLayout();
menu.orientation = 'vertical';
menu.background = new ColorDrawable('#ffffff');
menu.isClickable = true;
for (const label of ['重命名', '移动', '删除']) {
  const item = new TextView();
  item.text = label;
  item.paddingTop = 12;
  item.paddingBottom = 12;
  item.paddingStart = 16;
  item.paddingEnd = 16;
  menu.addView(item);
}
overlay.background = new ColorDrawable('#00000000');
overlay.addView(menu);

more.addEventListener('click', () => {
  const at = more.locationInWindow;
  const base = root.locationInWindow;
  const size = more.frame;
  if (at === null || base === null || size === null) return;
  menu.layout = {
    width: 'wrapContent',
    height: 'wrapContent',
    margin: { start: at.x - base.x, top: at.y - base.y + size.height },
  };
  root.addView(overlay);
});
overlay.addEventListener('click', () => {
  root.removeView(overlay);
});
```

**效果**：`root` 放进页面后，点「更多」，菜单出现在它正下方，左边和它对齐；点菜单外面任何地方，菜单关掉。这里遮罩是全透明的，只用来接住「点外面」。

- [`locationInWindow`](../api/view/locationinwindow.md) 是视图左上角在窗口里的位置（dp）。两个视图的位置相减，就是一个相对另一个的距离。
- `menu` 在 `overlay` 这个 `FrameLayout` 里，没写 `gravity` 时靠左上，所以外边距就是它离 `overlay` 左上角的距离。`overlay` 铺满 `root`，左上角和 `root` 的重合。
- 这里把 `margin.start` 当成离左边的距离，只在从左往右写的语言里成立。从右往左写的语言里 start 在右边，要用 `root` 的宽减去按钮的右边算。
- 菜单靠近屏幕底边、放不下时，可以先用 [`measure()`](../api/view/measure.md) 量出菜单多高，放到按钮上方。

## 过一会儿自己消失的提示

页面底部出现一行提示，几秒后自己消失：

```js
application.addEventListener('activitycreate', (e) => {
  e.activity.contentView = root;

  const hint = new TextView();
  hint.text = '已复制';
  hint.textColor = '#ffffff';
  hint.background = new ColorDrawable('#323232');
  hint.paddingTop = 12;
  hint.paddingBottom = 12;
  hint.paddingStart = 16;
  hint.paddingEnd = 16;
  hint.layout = { width: 'wrapContent', height: 'wrapContent', gravity: ['centerHorizontal', 'bottom'], margin: { bottom: 64 } };
  hint.accessibilityLiveRegion = 'polite';
  root.addView(hint);

  const wait = application.accessibilityManager.getRecommendedTimeoutMillis(3000, ['text']);
  setTimeout(() => {
    if (hint.parent === root) root.removeView(hint);
  }, wait);
});
```

**效果**：页面底部往上 64 dp 处，水平居中出现一块深灰底、白字的「已复制」，3 秒后消失。

- 提示不挡后面的内容：它不听 `click`，没有遮罩，后面的内容照常能点。
- [`getRecommendedTimeoutMillis()`](../api/accessibility-manager/getrecommendedtimeoutmillis.md) 在用户调过无障碍设置里的「操作等待时间」时，返回比 3000 毫秒长的时长；没调过时原样返回 3000。
- [`accessibilityLiveRegion`](../api/view/accessibilityliveregion.md) 写 `'polite'`，读屏在念完手上的内容后念出这条提示。
- 提示是页面上的视图，只在这个页面上显示。

## 参见

- [`FrameLayout`](../api/frame-layout.md)：叠层的容器
- [`View`：`layout`](../api/view/layout.md)：浮层和面板摆在哪
- [`Activity`：`handlesBack`](../api/activity/handlesback.md)、[`back`](../api/activity/back-event.md)
- [`importantForAccessibility`](../api/view/importantforaccessibility.md)、[`accessibilityPaneTitle`](../api/view/accessibilitypanetitle.md)
- [`animate()`](../api/view/animate.md)：淡入淡出和升起
- [处理返回键和返回手势](back.md)
- [让读屏念对你的界面](accessibility.md)
- [用布局容器排版](layouts.md)
