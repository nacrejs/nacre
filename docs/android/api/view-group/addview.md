---
type: reference
native: "android.view.ViewGroup#addView"
---

# `ViewGroup`：`addView()` 方法

**`addView()`** 方法把一个视图加进容器，成为它的子视图。视图已经在别处时是挪过来。

## 语法

```
addView(child)
addView(child, { index })
```

### 参数

**`child`**

要加的视图，任何 [`View`](../view.md) 都可以：普通的视图、文字、图片，或者另一个容器。

**`options.index`** 可选

加完之后它排第几，从 0 开始。不给时加到最后。

- 照 `Number()` 转、向零取整：`'1'` 是 1，`1.7` 是 1。值是 `undefined` 当成没给；`null` 照 `Number()` 是 0。
- 范围是 0 到子视图的个数。`child` 本来就在这个容器里时，是挪位置，范围是 0 到个数减 1。

整个 `options` 不给、给 `null` 或 `undefined`，都当成空的。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'addView' on 'ViewGroup': 1 argument required, but only 0 present.`
- `child` 不是视图：`Failed to execute 'addView' on 'ViewGroup': parameter 1 is not of type 'View'.`
- `options` 不是对象：`Failed to execute 'addView' on 'ViewGroup': parameter 2 is not of type 'object'.`
- `index` 转不成有限的数（`NaN`、`Infinity`、`'abc'`）：`addView: expected a finite number, got NaN`。

**`RangeError`**

- `index` 超出范围：`Failed to execute 'addView' on 'ViewGroup': index 4 is out of range [0, 3]`。

**`DOMException`（`HierarchyRequestError`）**

- `child` 是这个容器自己，或者是它的父视图、隔了几层的祖先：加进去会成环。`Failed to execute 'addView' on 'ViewGroup': the new child is this view or one of its ancestors`

抛了之后树不变。

## 说明

`child` 本来在哪，就先从哪拿出来：

- 在另一个容器里：从那个容器里拿出来，挪到这里。
- 在这个容器里：挪到 `index` 指的位置。不给 `index` 是挪到最后。
- 是某个页面的 [`contentView`](../activity/contentview.md)：那个页面的内容变成空的（`contentView` 读到 `null`）。
- 是一个滚动视图的 `contentView`：从那个滚动视图里拿出来。

加进去之后：

- 容器在页面上时，`child` 和它的整棵子树当场放进同一个页面：调完马上读 `child.activity` 就是那个页面。之前写在它们上面的状态、加的监听器都生效。
- 容器是自由的时，`child` 也是自由的。`child` 原来在页面上的话，它从页面上拿下来。
- `child` 怎么摆照它的 [`layout`](../view/layout.md)，由新的父视图来读。写过的字段带过去；宽高没写过的，换成新父视图的默认值。

## 示例

```js
const row = new LinearLayout();
const icon = new View();
const title = new TextView();
const badge = new TextView();
title.text = '收件箱';
badge.text = '3';
row.addView(title);
row.addView(badge);
row.addView(icon, { index: 0 });
console.log(row.children.map((v) => v.constructor.name).join(','));
```

**结果**：控制台输出 `View,TextView,TextView`：`icon` 插到了最前面。

```js
const left = new LinearLayout();
const right = new LinearLayout();
const card = new View();
left.addView(card);
right.addView(card);
console.log(left.children.length, card.parent === right);
```

**结果**：控制台输出 `0 true`：加到 `right` 下面是从 `left` 挪过来。

```js
const outer = new LinearLayout();
const inner = new LinearLayout();
outer.addView(inner);
try {
  inner.addView(outer);
} catch (err) {
  console.log(err instanceof DOMException && err.name, inner.children.length);
}
```

**结果**：控制台输出 `HierarchyRequestError 0`：`outer` 是 `inner` 的父视图，加进去会成环，树不变。

```js
const page = new FrameLayout();
const a = new View();
try {
  page.addView(a, { index: 1 });
} catch (err) {
  console.log(err instanceof RangeError, page.children.length);
}
```

**结果**：控制台输出 `true 0`：容器是空的，`index` 只能是 0。

## 对应的 Android API

`ViewGroup.addView(View)`、`addView(View, int)`。Java 的几个重载里还有带 `LayoutParams` 和宽高的；这里怎么摆写在子视图的 [`layout`](../view/layout.md) 上，`addView()` 只管加在哪。

Java 加一个已经有父视图的视图抛 `IllegalStateException`，要先从原来的父视图里拿掉；这里直接挪过来。Java 的 `index` 给 -1 表示加到最后；这里不给 `index` 就是加到最后，-1 抛 `RangeError`。

## 参见

- [`removeView()`](removeview.md)：拿掉一个子视图
- [`children`](children.md)：全部子视图
- [`View`：`layout`](../view/layout.md)：子视图在父视图里怎么摆
- [原生类](../native-classes.md#树记在-js-里)：树记在 JS 里
