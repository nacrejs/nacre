---
type: reference
native: "android.view.ViewGroup#setClipToPadding"
---

# `ScrollView`：`clipToPadding` 属性

**`clipToPadding`** 属性决定内容滚进 `ScrollView` 的内边距时，要不要裁掉。

内边距是视图的边和它的内容之间留的空白，见 [`paddingTop`](../view/paddingtop.md)。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`：内容只画在内边距以内，滚到内边距里的部分看不见。
- 写入时按 `Boolean()` 转换。
- 是 `false` 时，内容滚进内边距里也画出来。常见的用法是 `ScrollView` 铺满屏幕、用内边距让开状态栏：内容一开始在状态栏下面，往上滚时从状态栏底下滑过去。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const scroller = new ScrollView();
  scroller.clipToPadding = false;
  const column = new LinearLayout();
  column.orientation = 'vertical';
  for (let i = 1; i <= 60; i++) {
    const row = new TextView();
    row.text = '第 ' + i + ' 行';
    row.textSize = 20;
    column.addView(row);
  }
  scroller.contentView = column;
  activity.contentView = scroller;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    scroller.paddingTop = insets.systemBars.top;
    scroller.paddingBottom = insets.systemBars.bottom;
  });
});
```

**效果**：一开始第 1 行在状态栏下面，不被挡住；往上滚时，内容从状态栏底下滑过去，不在状态栏的下沿被切掉。

## 对应的 Android API

`ViewGroup.setClipToPadding(boolean)` 和 `getClipToPadding()`。Java 的 `ScrollView` 是 `ViewGroup`，这一项从 `ViewGroup` 继承；JS 的 `ScrollView` 不是 `ViewGroup`，这一项单独定义在它上面。

## 参见

- [`clipChildren`](clipchildren.md)
- [避开系统栏和刘海](../../guides/window-insets.md)
- [做一个能滚动的页面](../../guides/scrolling.md#让内容滚到系统栏底下)
