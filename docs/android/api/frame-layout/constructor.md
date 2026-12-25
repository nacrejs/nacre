---
type: reference
native: "android.widget.FrameLayout#FrameLayout(Context)"
---

# `FrameLayout()` 构造函数

**`FrameLayout()`** 构造函数建一个新的 [`FrameLayout`](../frame-layout.md)：把子视图一层层叠起来的容器，每个子视图按自己的 [`layout.gravity`](../view/layout.md#gravity) 摆。

## 语法

```
new FrameLayout()
```

### 参数

无。传了参数也不用。

### 返回值

一个新的 `FrameLayout`，是自由的：不属于任何页面，没有子视图。没有背景，透明。

### 异常

不用 `new`、直接调 `FrameLayout()` 抛 `TypeError`。

## 说明

子视图没写 `layout` 的宽高时，在 `FrameLayout` 里默认是 `'matchParent'` × `'matchParent'`，铺满整个 `FrameLayout`。没写 `layout.gravity` 时摆在左上角（从右往左写的语言里是右上角）。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const content = new LinearLayout();
  const fab = new View();
  fab.layout = { width: 56, height: 56, gravity: ['end', 'bottom'], margin: 16 };
  fab.background = new ColorDrawable('#1e88e5');
  root.addView(content);
  root.addView(fab);
  e.activity.contentView = root;
});
```

**效果**：`content` 铺满页面，`fab` 是一个 56 × 56 dp 的蓝色方块，叠在它上面、离右下角 16 dp。后加的盖在先加的上面。方块离屏幕底边的距离还要算上系统导航栏，见[避开系统栏和刘海](../../guides/window-insets.md)。

## 对应的 Android API

`FrameLayout(Context)`。Java 建视图要传页面；这里 `new` 不收参数，放进哪个页面的树才属于哪个页面，见[原生类](../native-classes.md#视图建出来是自由的)。

## 参见

- [`FrameLayout`](../frame-layout.md)：全部成员
- [`View`：`layout`](../view/layout.md)：子视图的大小、外边距、对齐
- [用视图拼弹窗和菜单](../../guides/overlays.md)：在页面最上层叠一层视图
