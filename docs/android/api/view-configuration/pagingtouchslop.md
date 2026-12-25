---
type: reference
native: "android.view.ViewConfiguration#getScaledPagingTouchSlop"
---

# `ViewConfiguration`：`pagingTouchSlop` 属性

**`pagingTouchSlop`** 只读属性是翻页时手指移动多远才算开始翻页，单位是 dp。

## 值

一个数，单位是 [dp](../units.md)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是 [`activity.viewConfiguration`](../activity/viewconfiguration.md) 读出的一份快照里的值，读出来之后不变。页面销毁后再读 `activity.viewConfiguration`，得到的是销毁那一刻的值。
- 是 [`touchSlop`](touchslop.md) 的两倍。
- 在 Pixel 6（Android 17）上是 `16`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.pagingTouchSlop);
});
```

**结果**：在 Pixel 6（Android 17）上输出 `16`。

## 对应的 Android API

`ViewConfiguration.get(context).getScaledPagingTouchSlop()`。Java 返回像素，这里换成了 dp。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [`touchSlop`](touchslop.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
