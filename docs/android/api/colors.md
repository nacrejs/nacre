---
type: concept
---

# 颜色

在 Nacre 的 Android API 里，颜色统一用 **32 位 ARGB 整数**（`number`）表示，与 Android 原生 `android.graphics.Color` 一致。可以通过 `Color` 类的静态常量与方法构造或解析颜色值。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const label = new TextView(activity);
  label.text = '彩色文字';
  label.setTextColor(Color.parseColor('#FF3366CC'));
  label.background = new ColorDrawable(Color.argb(40, 51, 102, 204));
  activity.setContentView(label);
});
```

## `Color` 常量与方法

`Color` 不能用 `new` 创建（`new Color()` 抛 `TypeError`），所有成员都是静态的：

### 静态常量

| 常量 | 含义 |
| --- | --- |
| `Color.BLACK` | 不透明纯黑 |
| `Color.BLUE` | 不透明纯蓝 |
| `Color.CYAN` | 不透明青色 |
| `Color.DKGRAY` | 不透明深灰 |
| `Color.GRAY` | 不透明灰色 |
| `Color.GREEN` | 不透明纯绿 |
| `Color.LTGRAY` | 不透明浅灰 |
| `Color.MAGENTA` | 不透明洋红 |
| `Color.RED` | 不透明纯红 |
| `Color.TRANSPARENT` | 全透明（`0x00000000`） |
| `Color.WHITE` | 不透明纯白 |
| `Color.YELLOW` | 不透明纯黄 |

### 构造与拆解颜色

| 方法 | 说明 |
| --- | --- |
| `Color.argb(alpha, red, green, blue)` | 用四个 0–255 整数合成 32 位 ARGB 颜色整数 |
| `Color.rgb(red, green, blue)` | 用红、绿、蓝（0–255）合成不透明（alpha 为 255）的颜色整数 |
| `Color.parseColor(colorString)` | 解析 `#RRGGBB`、`#AARRGGBB` 或 Android 标准颜色名（如 `'red'`、`'blue'`），格式非法时抛错 |
| `Color.alpha(color)` | 取出 0–255 的透明度分量 |
| `Color.red(color)` | 取出 0–255 的红色分量 |
| `Color.green(color)` | 取出 0–255 的绿色分量 |
| `Color.blue(color)` | 取出 0–255 的蓝色分量 |

> **注意**：`Color.parseColor()` 遵循 Android 规则，8 位十六进制字符串的透明度在**最前**（`#AARRGGBB`），与 CSS 的 `#RRGGBBAA` 相反。例如半透明红色是 `'#80FF0000'`，而不是 `'#FF000080'`。

## 在 JS 中直接写整数

也可以直接传 32 位有符号整数（在 JS 位运算中通常写作 `0xff112233 | 0` 或直接使用 `Color.argb` / `Color.parseColor`）：

```js
const c = Color.argb(0xff, 0x12, 0x34, 0x56);
console.log(Color.alpha(c), Color.red(c), Color.green(c), Color.blue(c));
// 255 18 52 86
```

对于需要按状态着色的属性（如 `ImageView.imageTintList`、`View.backgroundTintList`、`View.foregroundTintList`），使用 `ColorStateList.valueOf(color)` 或 `colorStateList.withAlpha(alpha)`。

## 深色模式

视图和颜色值不会随系统的深色模式自动切换。要适配深色模式，读页面配置的 `activity.configuration.isNightModeActive`，并在页面的 `configurationchange` 事件里重新设置颜色：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new FrameLayout(activity);
  const label = new TextView(activity);
  label.text = '跟随深色模式';
  root.addView(label);
  activity.setContentView(root);

  const applyTheme = () => {
    const dark = activity.configuration.isNightModeActive;
    root.background = new ColorDrawable(dark ? Color.parseColor('#FF121212') : Color.WHITE);
    label.setTextColor(dark ? Color.WHITE : Color.BLACK);
  };
  applyTheme();
  activity.addEventListener('configurationchange', applyTheme);
});
```

## 与 Android 原生写法的对照

| Java | JS |
| --- | --- |
| `tv.setTextColor(Color.parseColor("#3366CC"))` | `tv.setTextColor(Color.parseColor('#3366CC'))` |
| `tv.setTextColor(Color.argb(128, 255, 0, 0))` | `tv.setTextColor(Color.argb(128, 255, 0, 0))` |
| `Color.TRANSPARENT` | `Color.TRANSPARENT` |
| `view.setBackground(new ColorDrawable(Color.RED))` | `view.background = new ColorDrawable(Color.RED)` |

## 参见

- [`ColorDrawable`](color-drawable.md)：用纯色填充的背景
- [`GradientDrawable`](gradient-drawable.md)：圆角、描边与渐变背景
- [`Activity`](activity.md)：`configuration.isNightModeActive` 与 `configurationchange`
- [设置背景、圆角、边框和阴影](../guides/appearance.md)
