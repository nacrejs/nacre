---
type: reference
native: "android.view.View#setOnApplyWindowInsetsListener"
---

# `Activity`：`windowinsetschange` 事件

**`windowinsetschange`** 事件在页面的窗口边衬变了时派发：转屏、分屏、键盘弹出或收起、切到表情面板。监听器里读 [`activity.windowInsets`](windowinsets.md) 拿新的值。

## 语法

```
activity.addEventListener('windowinsetschange', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)，除 `type`、`target` 外不带字段。新的边衬从 [`activity.windowInsets`](windowinsets.md) 读。

- `target` 是页面。
- 不能取消：`cancelable` 是 `false`。

## 什么时候派发

- 当场派发：系统排这一帧时分发边衬，等监听器执行完再接着排。监听器里改的内边距、位置，这一帧就生效。
- 页面的窗口挂上屏幕之后，系统第一次分发边衬时派发一次。所以在 `application` 的 `activitycreate` 里加监听器，就能在第一次有值时收到它。之后才加监听器的，先自己读一次 `activity.windowInsets`。
- 之后读到的值变了才派发。系统常常重复分发同样的值，那几次不派发。偶尔也会连着派发两次、读到的值一样（在分屏时见过），监听器按读到的值去设，多设一遍没有影响。
- 键盘弹出、收起放动画时，它在 [`windowinsetsanimationprepare`](windowinsetsanimationprepare-event.md) 和 [`windowinsetsanimationstart`](windowinsetsanimationstart-event.md) 之间派发，这时读到的已经是动画终点的值：弹出时 `ime` 已经是键盘的高。照它挪的话第一帧就跳到终点。跟着键盘一帧一帧挪的界面，收到 `windowinsetsanimationprepare` 之后先不照这个事件挪，等 [`windowinsetsanimationend`](windowinsetsanimationend-event.md) 之后再照常处理。
- 切到表情面板、换回字母键盘这类变化系统不放动画，只派发这个事件。
- 页面销毁之后不再派发。在销毁的页面上加监听器不抛异常。

在 Pixel 6（Android 17）上：

| 变化 | `systemBars` 的左、上、右、下（dp） |
| --- | --- |
| 竖屏启动 | 0、约 48.8、0、24 |
| 横过来 | 0、约 28.2、0、24 |
| 分屏，在上半 | 0、约 48.8、0、0 |
| 分屏，在下半 | 0、0、0、24 |

每一次变化都派发了这个事件。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const title = new TextView();
  title.text = '标题';
  root.addView(title);
  activity.contentView = root;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    root.paddingTop = insets.systemBars.top;
    root.paddingBottom = insets.systemBars.bottom;
  });
});
```

**效果**：标题显示在状态栏下面。转屏、分屏之后状态栏和导航条占的边变了，内边距跟着重设。按 `systemBars` 加了内边距之后顶上的文字点得到。

## 对应的 Android API

`View.setOnApplyWindowInsetsListener(listener)`。运行时在页面最外层的视图上装这个监听器，系统每次分发边衬都先经过它，值变了才派发这个事件；分发本身原样交给视图默认的处理，往子视图照常传。JS 里不在视图上装监听器，也没有 `onApplyWindowInsets` 的返回值：边衬往页面里的视图怎么分，由 JS 自己决定。

## 参见

- [`windowInsets`](windowinsets.md)：现在的边衬
- [`WindowInsets`](../window-insets.md)
- [`windowinsetsanimationprepare`](windowinsetsanimationprepare-event.md)：键盘的动画要开始了
- [避开系统栏和刘海](../../guides/window-insets.md)
