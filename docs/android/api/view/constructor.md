---
type: reference
native: "android.view.View#View(Context)"
---

# `View()` 构造函数

**`View()`** 构造函数创建一个自由的 [`View`](../view.md)：没有内容、没有背景，还不属于任何页面。

## 语法

```
new View()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个新的 `View`。它的每个属性都是默认值，[`activity`](activity.md) 和 [`parent`](parent.md) 是 `null`。

### 异常

无。

## 说明

建出来的视图是[自由](../native-classes.md#视图建出来是自由的)的：可以写内边距、背景、布局，加监听器，加进别的视图；放进页面之后才在屏幕上显示。

`View` 自己不画任何内容，也不能放子视图。它适合做色块、分隔线、占位的空白：设上背景和大小就能看见。要放子视图，用 [`ViewGroup`](../view-group.md) 的子类，比如 [`LinearLayout`](../linear-layout.md)。

`View` 是所有视图的基类，`TextView`、`LinearLayout` 这些类的构造函数也不收参数，建出来同样是自由的。

## 示例

```js
const divider = new View();
divider.layout = { width: 'matchParent', height: 1 };
divider.background = new ColorDrawable('#dddddd');
console.log(divider.activity, divider instanceof EventTarget);
```

**结果**：控制台输出 `null true`。放进竖排的 `LinearLayout` 之后，`divider` 是一条横跨父视图、1 dp 高的浅灰线。

## 对应的 Android API

`new View(context)`。JS 里不传 `Context`：视图放进哪个页面，就在哪个页面上建出原生的视图。建的时候不带系统主题的样式。

## 参见

- [原生类](../native-classes.md#视图建出来是自由的)：自由和挂上
- [`layout`](layout.md)：视图在父视图里的大小和位置
- [在屏幕上摆放视图](../../guides/views.md)
