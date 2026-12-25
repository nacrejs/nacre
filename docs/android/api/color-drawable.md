---
type: reference
native: android.graphics.drawable.ColorDrawable
status: partial
---

# `ColorDrawable`

**`ColorDrawable`** 表示一块纯色：它用一种颜色填满它所在的范围。用作视图的 [`background`](view/background.md) 就是视图的底色。

要圆角、边框或者渐变，用 [`GradientDrawable`](gradient-drawable.md)。

**继承关系**：`EventTarget` → [`Drawable`](drawable.md) → `ColorDrawable`

## 构造函数

[`ColorDrawable()`](color-drawable/constructor.md)

创建一块纯色。不给颜色时是全透明的。

## 实例属性

还继承 [`Drawable`](drawable.md) 的 [`alpha`](drawable/alpha.md)。

| 属性 | 说明 |
| --- | --- |
| [`color`](color-drawable/color.md) | 颜色 |

## 示例

### 给页面设底色

从空白 App 开始，页面是浅灰色，中间一段文字是白底。

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.background = new ColorDrawable('#f2f2f7');

  const note = new TextView();
  note.text = '白底的一段文字';
  note.background = new ColorDrawable('#ffffff');
  note.layout = { width: 'matchParent' };
  note.layout.margin = 16;

  root.addView(note);
  const activity = e.activity;
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
  });
});
```

**效果**：整页是浅灰色，状态栏下面是 `note`：撑满宽度、四周留 16 dp，背景是白色。

### 换颜色

```js
const bar = new View();
const fill = new ColorDrawable('#4caf50');
bar.background = fill;
fill.color = '#f44336';
console.log(fill.color);
```

**结果**：控制台输出 `#f44336`。`bar` 的背景从绿色变成红色，不用重新写 `background`。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new ColorDrawable(Color.parseColor("#336699"))` | `new ColorDrawable('#336699')` |
| `new ColorDrawable()` | `new ColorDrawable()` |
| `d.setColor(c)` / `d.getColor()` | `d.color = '#…'` / `d.color` |
| `view.setBackgroundColor(c)` | `view.background = new ColorDrawable('#…')` |

## 参见

- [`GradientDrawable`](gradient-drawable.md)：带圆角、边框、渐变的形状
- [颜色](colors.md)：颜色的写法
- [设置背景、圆角、边框和阴影](../guides/appearance.md)
