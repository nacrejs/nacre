# 用视图拼弹窗和菜单

这一篇讲怎么在页面的最上层用视图做浮层：居中的弹窗、从底部升起的面板、贴着按钮弹出的菜单、过一会儿自己消失的提示，以及点外面关掉、按返回关掉、让读屏只在浮层里转。用到 [`FrameLayout`](../api/frame-layout.md)、[`View`](../api/view.md) 和页面的 `handlesBack` 与 `back` 事件。

浮层就是后加进页面根视图的几个视图：它们画在原来的内容上面，也先收到触摸。

## 推荐的做法

- **页面的根用 `FrameLayout`。** 原来的内容是它的第一个子视图，浮层打开时加在后面，盖在内容上；关掉时拿掉。
- **浮层分两层：遮罩和面板。** 遮罩铺满整个页面、半透明，点它关掉浮层；面板放在遮罩里，用 `FrameLayoutParams` 的 `gravity` 摆在正中或底部。
- **打开时把 `handlesBack` 设成 `true`，在 `back` 里关掉浮层**，关掉之后按页面的情况改回去。用户按返回时先关浮层，不会直接离开页面。
- **打开时让读屏只在浮层里转**：后面的内容写 `importantForAccessibility = 'noHideDescendants'`，浮层写 `accessibilityPaneTitle`；关掉时改回来。
- **打开、关掉都写成函数**，用状态标记避免重复打开或重复移除。

## 第一个例子

从空白 App 开始：页面上一个「删除」，点它弹出一个居中的确认框。点「取消」、点框外面、按返回都能关掉。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);

  const content = new LinearLayout(activity);
  content.orientation = 'vertical';
  content.setPadding(dp(24), dp(80), dp(24), 0);
  const remove = new TextView(activity);
  remove.text = '删除';
  remove.setTextSize(0, dp(20));
  remove.setPadding(0, dp(16), 0, dp(16));
  remove.isClickable = true;
  content.addView(remove);
  root.addView(content, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.argb(102, 0, 0, 0));
  overlay.isClickable = true;
  overlay.accessibilityPaneTitle = '删除这条记录？';

  const panel = new LinearLayout(activity);
  panel.orientation = 'vertical';
  panel.background = new ColorDrawable(Color.WHITE);
  panel.isClickable = true;
  panel.setPadding(dp(24), dp(24), dp(24), dp(8));

  const message = new TextView(activity);
  message.text = '删除这条记录？删除之后不能恢复。';

  const actions = new LinearLayout(activity);
  actions.orientation = 'horizontal';
  const actionsLp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT);
  actionsLp.topMargin = dp(16);

  const spacer = new View(activity);
  const spacerLp = new LinearLayoutParams(0, 1, 1);

  const cancel = new TextView(activity);
  cancel.text = '取消';
  cancel.isClickable = true;
  cancel.setPadding(0, dp(12), dp(24), dp(12));

  const confirm = new TextView(activity);
  confirm.text = '删除';
  confirm.isClickable = true;
  confirm.setTextColor(Color.parseColor('#FFD32F2F'));
  confirm.setPadding(0, dp(12), 0, dp(12));

  actions.addView(spacer, spacerLp);
  actions.addView(cancel);
  actions.addView(confirm);
  panel.addView(message);
  panel.addView(actions, actionsLp);

  const panelLp = new FrameLayoutParams(dp(280), LayoutParams.WRAP_CONTENT, Gravity.CENTER);
  overlay.addView(panel, panelLp);

  let isOpen = false;
  function open() {
    if (isOpen) return;
    isOpen = true;
    root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
    activity.handlesBack = true;
    content.importantForAccessibility = 'noHideDescendants';
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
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

  activity.setContentView(root);
});
```

**效果**

- 点「删除」，整个页面盖上一层半透明黑色遮罩，正中是一个白色确认框。
- 点「取消」、点遮罩、按返回键或返回手势，框都关掉，回到原页面。
- 框开着时，读屏只在框里转，不会念后面的「删除」。

## 用返回键关掉

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.argb(102, 0, 0, 0));
  activity.setContentView(root);

  let overlayOpen = false;
  /** @type {View[]} */
  const pages = [];
  const syncBack = () => {
    activity.handlesBack = overlayOpen || pages.length > 0;
  };

  activity.addEventListener('back', () => {
    if (overlayOpen) {
      overlayOpen = false;
      root.removeView(overlay);
    } else {
      const top = pages.pop();
      if (top !== undefined) root.removeView(top);
    }
    syncBack();
  });

  overlayOpen = true;
  root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  syncBack();
});
```

**效果**：浮层开着时按返回，先关浮层；App 自己的页面栈里还有页面时，再按返回退一层；都没有了，`handlesBack` 回到 `false`，再按返回由系统处理。

## 让读屏只在浮层里转

浮层盖住了后面的内容，但读屏（TalkBack）还能摸到被盖住的视图。打开时：

```js
content.importantForAccessibility = 'noHideDescendants';
overlay.accessibilityPaneTitle = '选择支付方式';
root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
```

关掉时：

```js
root.removeView(overlay);
content.importantForAccessibility = 'auto';
```

**效果**：打开后 `content` 及其子视图对读屏隐藏，读屏播报 `accessibilityPaneTitle`；关掉并改回 `'auto'` 后恢复。

## 淡入淡出

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.argb(102, 0, 0, 0));
  activity.setContentView(root);

  let isOpen = true;
  overlay.alpha = 0;
  root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  await overlay.animate({ alpha: 1 }, { duration: 150 });

  const finished = await overlay.animate({ alpha: 0 }, { duration: 150 });
  if (isOpen) {
    isOpen = false;
    root.removeView(overlay);
  }
  console.log(finished);
});
```

**效果**：浮层在 150 毫秒内淡入，再在 150 毫秒内淡出并移除。

## 从底部升起的面板

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);

  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.argb(102, 0, 0, 0));

  const panel = new LinearLayout(activity);
  panel.orientation = 'vertical';
  panel.background = new ColorDrawable(Color.WHITE);
  panel.isClickable = true;
  panel.setPadding(0, dp(16), 0, dp(16));

  const item = new TextView(activity);
  item.text = '分享';
  item.setPadding(dp(24), dp(12), dp(24), dp(12));
  panel.addView(item);

  overlay.addView(
    panel,
    new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT, Gravity.BOTTOM),
  );
  activity.setContentView(root);

  root.addEventListener('insetschange', (ev) => {
    const bars = ev.insets.getInsets(WindowInsetsType.systemBars());
    panel.setPadding(0, dp(16), 0, dp(16) + bars.bottom);
  });

  overlay.alpha = 0;
  panel.translationY = dp(48);
  root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  await Promise.all([
    overlay.animate({ alpha: 1 }, { duration: 200 }),
    panel.animate({ translationY: 0 }, { duration: 200 }),
  ]);
});
```

**效果**：遮罩淡入，同时白色面板从下方 `48 dp` 对应的原生像素位置升到底部，底部内边距加上了导航条高度。

## 贴着按钮弹出的菜单

用按钮与父容器排完版后的 `left`、`top`、`height`（单位原生 `px`）计算菜单在 `FrameLayout` 里的 `leftMargin` 和 `topMargin`：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);

  const content = new LinearLayout(activity);
  content.orientation = 'vertical';
  content.setPadding(dp(24), dp(80), dp(24), 0);

  const more = new TextView(activity);
  more.text = '更多';
  more.isClickable = true;
  content.addView(more);
  root.addView(content, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));

  const overlay = new FrameLayout(activity);
  overlay.background = new ColorDrawable(Color.TRANSPARENT);
  overlay.isClickable = true;

  const menu = new LinearLayout(activity);
  menu.orientation = 'vertical';
  menu.background = new ColorDrawable(Color.WHITE);
  menu.elevation = dp(4);
  menu.isClickable = true;
  for (const label of ['重命名', '移动', '删除']) {
    const item = new TextView(activity);
    item.text = label;
    item.setPadding(dp(16), dp(12), dp(16), dp(12));
    menu.addView(item);
  }
  const menuLp = new FrameLayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT);
  overlay.addView(menu, menuLp);

  let menuOpen = false;
  more.addEventListener('click', () => {
    if (menuOpen) return;
    menuOpen = true;
    menuLp.leftMargin = content.left + more.left;
    menuLp.topMargin = content.top + more.top + more.height;
    menu.layoutParams = menuLp;
    root.addView(overlay, new FrameLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT));
  });
  overlay.addEventListener('click', () => {
    if (!menuOpen) return;
    menuOpen = false;
    root.removeView(overlay);
  });

  activity.setContentView(root);
});
```

**效果**：点「更多」后，菜单出现在它正下方并左对齐；点菜单外任意位置关闭菜单。

## 过一会儿自己消失的提示

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const dp = (n) => Math.round(n * activity.density);
  const root = new FrameLayout(activity);
  activity.setContentView(root);

  const hint = new TextView(activity);
  hint.text = '已复制';
  hint.setTextColor(Color.WHITE);
  hint.background = new ColorDrawable(Color.parseColor('#FF323232'));
  hint.setPadding(dp(16), dp(12), dp(16), dp(12));
  hint.accessibilityLiveRegion = 'polite';

  const lp = new FrameLayoutParams(
    LayoutParams.WRAP_CONTENT,
    LayoutParams.WRAP_CONTENT,
    Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM,
  );
  lp.bottomMargin = dp(64);
  root.addView(hint, lp);

  let attached = true;
  const wait = application.accessibilityManager.getRecommendedTimeoutMillis(3000, ['text']);
  setTimeout(() => {
    if (attached) {
      attached = false;
      root.removeView(hint);
    }
  }, wait);
});
```

**效果**：底部居中偏上显示「已复制」，经过无障碍建议时长后自动移除，且不拦截背后内容的点击。

## 参见

- [`FrameLayout`](../api/frame-layout.md)
- [`View`](../api/view.md)
- [`Activity`](../api/activity.md)：`handlesBack` 与 `back`
- [`AccessibilityManager`](../api/accessibility-manager.md)：`getRecommendedTimeoutMillis()`
- [处理返回键和返回手势](back.md)
- [让读屏念对你的界面](accessibility.md)
- [用布局容器排版](layouts.md)
