---
type: reference
native: "androidx.constraintlayout.widget.ConstraintLayout#ConstraintLayout(Context)"
---

# `ConstraintLayout()` 构造函数

**`ConstraintLayout()`** 构造函数建一个新的 [`ConstraintLayout`](../constraint-layout.md)：按约束摆子视图的容器，每个子视图的边对齐到容器或别的子视图的边。

## 语法

```
new ConstraintLayout()
```

### 参数

无。传了参数也不用。

### 返回值

一个新的 `ConstraintLayout`，是自由的：不属于任何页面，没有子视图。没有背景，透明。

### 异常

不用 `new`、直接调 `ConstraintLayout()` 抛 `TypeError`。

## 说明

子视图怎么摆写在它的 [`layout.constraints`](../view/layout.md#constraints) 上，全部写法见 [`ConstraintLayout`](../constraint-layout.md#约束)。

- 子视图没写 `layout` 的宽高时，默认是 `'wrapContent'` × `'wrapContent'`。
- 子视图没写约束时摆在左上角。`layout.gravity` 在这里不起作用。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const card = new ConstraintLayout();
  const avatar = new View();
  const name = new TextView();
  avatar.layout = {
    width: 48,
    height: 48,
    margin: 16,
    constraints: { start: 'parent', top: 'parent' },
  };
  avatar.background = new ColorDrawable('#90caf9');
  name.text = '某某';
  name.layout = {
    margin: { start: 12 },
    constraints: { start: { to: avatar, edge: 'end' }, top: avatar, bottom: avatar },
  };
  card.addView(avatar);
  card.addView(name);
  e.activity.contentView = card;
});
```

**效果**：页面左上角离两边 16 dp 处是一个 48 × 48 dp 的浅蓝方块，「某某」两个字在它右边 12 dp，上下对齐方块的顶边和底边，所以在方块的高度里竖直居中。方块可能有一截在状态栏底下，要避开见[避开系统栏和刘海](../../guides/window-insets.md)。

## 对应的 Android API

`ConstraintLayout(Context)`，在 AndroidX 的 `androidx.constraintlayout` 库里。Java 建视图要传页面；这里 `new` 不收参数，放进哪个页面的树才属于哪个页面，见[原生类](../native-classes.md#视图建出来是自由的)。

## 参见

- [`ConstraintLayout`](../constraint-layout.md)：全部成员和约束的写法
- [`View`：`layout`](../view/layout.md#constraints)：子视图的约束
- [用布局容器排版](../../guides/layouts.md)
