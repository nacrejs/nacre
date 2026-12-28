---
type: concept
---

# 原生类

**原生类**把 Android 系统提供的类直接暴露给 V8：视图（`View`、`TextView`）、布局容器（`LinearLayout`、`FrameLayout`）、布局参数（`LayoutParams`、`LinearLayoutParams`）、页面（`Activity`）以及系统服务和绘图对象等。它们挂在全局作用域上，名字与 Android Java 类名一致。

这一页讲所有原生类共同的规则：构造与生命周期、类名与成员名、视图树与布局参数、不能 `new` 的类以及继承。各个类自己的成员见它们的类页。

## 类名和成员名

**类名通常是 Java 的类名，不带包名。** `android.widget.TextView` 在 JS 里是 `TextView`，`android.graphics.drawable.GradientDrawable` 是 `GradientDrawable`。

**和 JS、Web 已有的名字重名的，前面加 `A`。** 例如 `android.graphics.ImageDecoder` 在 JS 里叫 [`AImageDecoder`](a-image-decoder.md)，`android.location.Location` 叫 [`ALocation`](a-location.md)，`android.app.Notification` 叫 [`ANotification`](a-notification.md)。

**顶层布局参数类。** Android Java 中的嵌套类 `ViewGroup.LayoutParams`、`ViewGroup.MarginLayoutParams`、`LinearLayout.LayoutParams`、`FrameLayout.LayoutParams`、`ConstraintLayout.LayoutParams` 在 JS 里均作为顶层全局类暴露：`LayoutParams`、`MarginLayoutParams`、`LinearLayoutParams`、`FrameLayoutParams`、`ConstraintLayoutParams`。

**属性与方法直接对应底层类。** Java 的 getter/setter 通常合成属性（如 `text`、`visibility`、`isClickable`、`paddingTop`），方法保留原生名称和重载（如 `setPadding(left, top, right, bottom)`、`addView(child)` / `addView(child, index)` / `addView(child, params)`）。

## 视图需要 `Activity` 来创建

所有 [`View`](view.md) 及其具体子类（如 `TextView`、`LinearLayout`、`FrameLayout`、`ImageView`、`EditText`、`ScrollView`、`WebView`）的构造函数都**必须传入一个 [`Activity`](activity.md)**，不能无参构造：

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout(activity);
  const label = new TextView(activity);
  label.text = 'Hello';
  root.addView(label);
  activity.setContentView(root);
});
```

- 省略参数或传入非 `Activity` 值（如 `new View()`、`new View(123)`）直接抛出 `TypeError`。
- 视图在创建时即持有对应原生 Android `View` 对象，生命周期与所传入的 `Activity` 绑定。
- 把视图树放进页面显示时调用 `activity.setContentView(root)`。

## 视图树与 `LayoutParams`

视图的父子关系由底层 [`ViewGroup`](view-group.md) 管理：

- `addView(child)`、`addView(child, index)`、`addView(child, params)`、`addView(child, index, params)`：添加子视图。
- `childCount` 与 `getChildAt(index)`：读取子视图数量和指定位置的子视图。
- `removeView(view)` 与 `removeAllViews()`：移除子视图。
- `view.layoutParams`：读写视图的布局参数对象（如 `LayoutParams`、`MarginLayoutParams`、`LinearLayoutParams`、`FrameLayoutParams`、`ConstraintLayoutParams`）。读回时返回精确的子类实例。

```js
const lp = new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT, 1);
lp.setMargins(16, 8, 16, 8);
child.layoutParams = lp;
```

- `LayoutParams.MATCH_PARENT`（`-1`）和 `LayoutParams.WRAP_CONTENT`（`-2`）是 `LayoutParams` 上的静态常量。
- 所有具体像素尺寸和边距均使用[原生物理像素（`px`）](units.md)。

## 默认值是 Android 的默认值

视图建出来直接使用 Android 原生的默认属性与行为，不额外套用 Material 主题或 CSS 默认规则。具体默认值参见各成员说明或 Android 原生文档。

## 不能 `new` 的类和抽象类

以下两类原生类不能直接用 `new` 构造，调用 `new` 会抛出 `TypeError`：

- **由系统或入口方法提供的类**（私有构造函数）：[`Application`](application.md)（使用全局 `application`）、[`Activity`](activity.md)（来自 `activitycreate` 事件或 `application.activities`）、[`WindowInsets`](window-insets.md)、[`WindowInsetsController`](window-insets-controller.md)、[`WindowInsetsAnimation`](window-insets-animation.md)、[`WindowInsetsType`](window-insets-type.md)、[`Insets`](insets.md)、[`ConnectivityManager`](connectivity-manager.md)、[`Network`](network.md)、[`NetworkCapabilities`](network-capabilities.md)、[`Choreographer`](choreographer.md) 等。
- **抽象基类**：如 [`ViewGroup`](view-group.md)、[`Drawable`](drawable.md)、[`Animator`](animator.md)、[`BaseInterpolator`](base-interpolator.md)。请使用它们的具体子类（如 `LinearLayout`、`FrameLayout`、`ColorDrawable`、`ValueAnimator`）。

## 继承与自定义数据

- 同一个底层原生对象每次读回都对应同一个 JS 包装对象，可以用 `===` 比较（例如 `root.getChildAt(0) === label`）。
- 可以用 JS 类继承具体原生类来组织界面组件（调用 `super(activity)`），但 Android 原生层只把实例视为最近的原生父类，不会回调 JS 子类中新增或覆写的原生方法（如 `onDraw`）。系统通知始终通过 `EventTarget` 事件派发。
- 原生包装对象上没有任何 JS 引用且已脱离界面时，会被 GC 自动回收。

## 与 Android 原生写法的对照

| Java | JS |
| --- | --- |
| `new TextView(activity)` | `new TextView(activity)` |
| `tv.setText("Hi")` / `tv.getText()` | `tv.text = 'Hi'` / `tv.text` |
| `v.setEnabled(false)` / `v.isEnabled()` | `v.isEnabled = false` / `v.isEnabled` |
| `layout.setOrientation(LinearLayout.VERTICAL)` | `layout.orientation = 'vertical'` |
| `new LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT)` | `new LinearLayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.WRAP_CONTENT)` |
| `parent.addView(child, 0)` | `parent.addView(child, 0)` |
| `parent.getChildAt(0)` / `getChildCount()` | `parent.getChildAt(0)` / `parent.childCount` |
| `activity.setContentView(root)` | `activity.setContentView(root)` |
| `android.graphics.ImageDecoder` | `AImageDecoder` |

## 参见

- [运行时怎么工作](how-it-works.md)：页面的生命周期、事件、报错与类型转换
- [单位](units.md)：原生像素 `px` 与 `activity.density`
- [枚举](enums.md)：字符串枚举与常量标志
- [`View`](view.md)：所有视图的基类
- [在屏幕上摆放视图](../guides/views.md)
