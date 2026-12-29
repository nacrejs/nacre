---
type: reference
native: android.view.WindowInsets
status: partial
---

# `WindowInsets`

**`WindowInsets`** 表示窗口四条边上被系统栏、摄像头开孔、软键盘与系统手势占用的区域。所有边衬数值均以**原生物理像素（`px`）**表示，返回值类型是 [`Insets`](insets.md)。

页面的内容默认铺满整个窗口（包括状态栏和导航条下方）。在 [`View`](view.md) 上监听 [`insetschange`](window-insets-event.md) 事件，或读取 `view.rootWindowInsets`，并通过 [`WindowInsetsType`](window-insets-type.md) 掩码查询对应类型的边衬。需要手动重新触发一次边衬分发时，调用 `view.requestApplyInsets()`。

**继承关系**：`WindowInsets` 不继承其他类。

详见指南[避开系统栏和刘海](../guides/window-insets.md)和[跟着键盘移动界面](../guides/keyboard.md)。

## 构造函数

不能用 `new` 创建。`new WindowInsets()` 抛 `TypeError`。

`WindowInsets` 实例来自：

- [`View`](view.md) 上 [`insetschange`](window-insets-event.md) 事件的 `event.insets`。
- [`View`](view.md) 的只读属性 `view.rootWindowInsets`（尚未挂载到窗口前为 `null`）。
- [`WindowInsetsAnimationProgressEvent`](window-insets-animation-progress-event.md) 的 `event.windowInsets`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `isConsumed` <small>只读</small> | 边衬是否已被消费 |
| `isRound` <small>只读</small> | 设备屏幕是否为圆形 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `getInsets(typeMask)` | 返回指定 [`WindowInsetsType`](window-insets-type.md) 掩码当前可见区域占用的 [`Insets`](insets.md)（原生 `px`） |
| `getInsetsIgnoringVisibility(typeMask)` | 返回忽略当前是否可见后的 [`Insets`](insets.md)（例如系统栏暂时隐藏时仍返回其占位尺寸；不支持用于 `ime()`） |
| `hasInsets()` | 是否存在任意非零边衬 |
| `isVisible(typeMask)` | 指定 [`WindowInsetsType`](window-insets-type.md) 当前是否可见 |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const label = new TextView(activity);
  label.text = 'Safe content';
  root.addView(label);

  root.addEventListener('insetschange', (ev) => {
    const safe = ev.insets.getInsets(
      WindowInsetsType.systemBars() | WindowInsetsType.displayCutout(),
    );
    root.setPadding(safe.left, safe.top, safe.right, safe.bottom);
    console.log('status bar visible:', ev.insets.isVisible(WindowInsetsType.statusBars()));
  });

  activity.setContentView(root);
  root.requestApplyInsets();
});
```

## 对应的 Android API

`android.view.WindowInsets`。

## 参见

- [`WindowInsetsType`](window-insets-type.md)
- [`WindowInsetsEvent`](window-insets-event.md)
- [`Insets`](insets.md)
- [`WindowInsetsController`](window-insets-controller.md)
- [`WindowInsetsAnimation`](window-insets-animation.md)
- [单位](units.md)：原生 `px`
