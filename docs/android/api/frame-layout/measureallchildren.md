---
type: reference
native: "android.widget.FrameLayout#setMeasureAllChildren"
---

# `FrameLayout`：`measureAllChildren` 属性

**`measureAllChildren`** 属性决定 `FrameLayout` 算自己多大时，[`visibility`](../view/visibility.md) 是 `'gone'` 的子视图算不算进去。

## 值

一个布尔值。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时就能写，放进页面之后生效。
- 默认值：`false`，`'gone'` 的子视图不算。
- 写的值照 `Boolean()` 转：`1` 是 `true`。不会抛。

说明：

- 只在 `FrameLayout` 自己的宽或高是 `'wrapContent'` 时有用：这时它的大小由子视图定。
- `false` 时，几个子视图轮流显示（一个 `'visible'`，其余 `'gone'`），`FrameLayout` 的大小跟着显示的那个变。
- `true` 时，`'gone'` 的子视图也算，`FrameLayout` 一直和其中最大的那个一样大，切换时周围的内容不跳。
- `'gone'` 的子视图算进大小，但还是不显示。

## 示例

```js
const status = new FrameLayout();
status.layout = { width: 'wrapContent', height: 'wrapContent' };
status.measureAllChildren = true;
const loading = new TextView();
const done = new TextView();
loading.text = '正在加载，请稍候';
done.text = '好了';
done.visibility = 'gone';
status.addView(loading);
status.addView(done);
console.log(status.measureAllChildren);
```

**效果**：控制台输出 `true`。`status` 放进页面后，把 `loading` 换成 `'gone'`、`done` 换成 `'visible'`，`status` 还是「正在加载，请稍候」那么宽，旁边的内容不跟着挪。

## 对应的 Android API

`FrameLayout.setMeasureAllChildren(boolean)` 和 `getMeasureAllChildren()`。

## 参见

- [`View`：`visibility`](../view/visibility.md)：`'gone'` 和 `'invisible'`
- [`FrameLayout`](../frame-layout.md)：全部成员
