---
type: reference
native: android.graphics.drawable.RippleDrawable
status: partial
---

# `RippleDrawable`

**`RippleDrawable`** 表示按下时的水波：用户按住视图时，从手指的位置扩散开一片颜色，松手后淡出。水波画在 [`content`](ripple-drawable/content.md) 上面，`content` 是平时就显示的底，比如按钮的底色。

水波只在视图被按下时出现，所以视图要能点：加了 [`click`](view/click-event.md) 监听器，或者 [`isClickable`](view/isclickable.md) 是 `true`。

**继承关系**：`EventTarget` → [`Drawable`](drawable.md) → `RippleDrawable`

做一个带水波的按钮，见指南[设置背景、圆角、边框和阴影](../guides/appearance.md#按下时的水波)。

## 构造函数

[`RippleDrawable()`](ripple-drawable/constructor.md)

用一个颜色创建水波，没有底，没有遮罩。

## 实例属性

还继承 [`Drawable`](drawable.md) 的 [`alpha`](drawable/alpha.md) 和 [`colorFilter`](drawable/colorfilter.md)。

| 属性 | 说明 |
| --- | --- |
| [`color`](ripple-drawable/color.md) | 水波的颜色 |
| [`effectColor`](ripple-drawable/effectcolor.md) | 水波里闪烁的颗粒的颜色。Android 12 起才有 |
| [`radius`](ripple-drawable/radius.md) | 水波扩散的最大半径，dp |
| [`content`](ripple-drawable/content.md) | 画在水波下面的 `Drawable` |
| [`mask`](ripple-drawable/mask.md) | 限定水波只画在哪里的 `Drawable` |
| [`isAutoMirrored`](ripple-drawable/isautomirrored.md) | 视图从右往左排时是否左右翻过来画 |

## 水波画在哪

- 有 `mask` 时，水波只画在 `mask` 不透明的地方。`mask` 自己不显示，只用来限定范围。
- 没有 `mask`、有 `content` 时，水波限在 `content` 的范围里。
- 两个都没有时，水波限在视图的范围里。

`content` 是圆角的 [`GradientDrawable`](gradient-drawable.md) 时，水波也跟着限在圆角里。

## 示例

### 带水波的按钮

从空白 App 开始，做一个蓝色的圆角按钮，按下时有白色的水波。

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingStart = 24;
  root.paddingEnd = 24;

  const button = new TextView();
  button.text = '确认付款';
  button.textColor = '#ffffff';
  button.textSize = 17;
  button.gravity = ['centerHorizontal', 'centerVertical'];
  button.layout = { width: 'matchParent', height: 48 };

  const base = new GradientDrawable();
  base.color = '#3366cc';
  base.cornerRadius = 8;
  const ripple = new RippleDrawable('#ffffff40');
  ripple.content = base;
  button.background = ripple;

  button.addEventListener('click', () => {
    console.log('付款');
  });

  root.addView(button);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top + 24;
  });
});
```

**效果**

- 状态栏下面是一个撑满宽度、48 dp 高的蓝色圆角按钮，文字「确认付款」在正中。
- 按住按钮时，一片半透明的白色从手指的位置扩散开，限在圆角里；松手后淡出，控制台输出 `付款`。

### 透明的底

```js
const row = new TextView();
row.text = '退出登录';
row.background = new RippleDrawable('#00000020');
row.addEventListener('click', () => {
  console.log('退出');
});
```

**效果**：`row` 平时没有底色；按下时在它的范围里出现浅灰色的水波。

## 对应的 Android API

| Java | JS |
| --- | --- |
| `new RippleDrawable(ColorStateList.valueOf(c), content, mask)` | `const r = new RippleDrawable('#…'); r.content = content; r.mask = mask` |
| `r.setColor(ColorStateList.valueOf(c))` | `r.color = '#…'` |
| `r.setRadius(px)` / `RippleDrawable.RADIUS_AUTO` | `r.radius = 40`（dp） / `r.radius = null` |
| `r.setDrawableByLayerId(android.R.id.mask, d)` | `r.mask = d` |
| `r.setEffectColor(ColorStateList.valueOf(c))`（Android 12 起） | `r.effectColor = '#…'` |
| `r.setAutoMirrored(true)` | `r.isAutoMirrored = true` |

## 参见

- [设置背景、圆角、边框和阴影](../guides/appearance.md#按下时的水波)
- [`GradientDrawable`](gradient-drawable.md)：常用来做水波下面的底
- [`View`：`foreground`](view/foreground.md)：把水波放在内容上面
