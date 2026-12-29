---
type: reference
native: android.view.WindowInsetsController
---

# `WindowInsetsController`

**`WindowInsetsController`** 控制页面的系统栏（状态栏、导航条与标题栏）：隐藏或显示指定系统栏、设置隐藏后通过边缘滑动唤出的行为，以及设置系统栏图标的深浅外观。

从 [`Activity`](activity.md) 的 `activity.windowInsetsController` 获取（可能为 `null`）。

**继承关系**：`WindowInsetsController` 不继承其他类。

详见指南[避开系统栏和刘海](../guides/window-insets.md)。

## 构造函数

不能用 `new` 创建。`new WindowInsetsController()` 抛 `TypeError`，请使用 `activity.windowInsetsController`。

## 静态属性

| 常量 | 说明 |
| --- | --- |
| `APPEARANCE_LIGHT_STATUS_BARS` <small>只读</small> | 对应 `'lightStatusBars'` 的原生整数标志 |
| `APPEARANCE_LIGHT_NAVIGATION_BARS` <small>只读</small> | 对应 `'lightNavigationBars'` 的原生整数标志 |
| `APPEARANCE_TRANSPARENT_CAPTION_BAR_BACKGROUND` <small>只读</small> | 对应 `'transparentCaptionBarBackground'` 的原生整数标志 |
| `APPEARANCE_LIGHT_CAPTION_BARS` <small>只读</small> | 对应 `'lightCaptionBars'` 的原生整数标志 |
| `BEHAVIOR_DEFAULT` <small>只读</small> | 对应 `'default'` 的原生整数常量 |
| `BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE` <small>只读</small> | 对应 `'showTransientBarsBySwipe'` 的原生整数常量 |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `systemBarsAppearance` <small>只读</small> | 当前启用的系统栏外观选项数组，元素为 `'lightStatusBars'`、`'lightNavigationBars'`、`'transparentCaptionBarBackground'`、`'lightCaptionBars'` |
| `systemBarsBehavior` | 隐藏系统栏后边缘滑动的行为：`'default'` 或 `'showTransientBarsBySwipe'` |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `hide(types)` | 隐藏由 [`WindowInsetsType`](window-insets-type.md) 位掩码指定的系统栏（例如 `WindowInsetsType.systemBars()`） |
| `show(types)` | 显示由 [`WindowInsetsType`](window-insets-type.md) 位掩码指定的系统栏 |
| `setSystemBarsAppearance(appearance, mask)` | 设置系统栏外观：`appearance` 为要启用的字符串数组，`mask` 为本次要修改的标志字符串数组 |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const page = new FrameLayout(activity);
  page.background = new ColorDrawable(Color.WHITE);
  activity.setContentView(page);

  const ic = activity.windowInsetsController;
  if (!ic) return;
  ic.setSystemBarsAppearance(
    ['lightStatusBars', 'lightNavigationBars'],
    ['lightStatusBars', 'lightNavigationBars'],
  );
  ic.systemBarsBehavior = 'showTransientBarsBySwipe';
  ic.hide(WindowInsetsType.systemBars());
});
```

## 对应的 Android API

`android.view.WindowInsetsController`。

## 参见

- [`Activity`](activity.md)
- [`WindowInsets`](window-insets.md)
- [`WindowInsetsType`](window-insets-type.md)
- [避开系统栏和刘海](../guides/window-insets.md)
