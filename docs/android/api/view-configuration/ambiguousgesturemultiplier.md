---
type: reference
native: "android.view.ViewConfiguration#getAmbiguousGestureMultiplier"
---

# `ViewConfiguration`：`ambiguousGestureMultiplier` 属性

**`ambiguousGestureMultiplier`** 只读属性是手势的意图不明确时，判断手势的阈值要乘的倍数。

## 值

一个数，没有单位。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它是 [`activity.viewConfiguration`](../activity/viewconfiguration.md) 读出的一份快照里的值，读出来之后不变。页面销毁后再读 `activity.viewConfiguration`，得到的是销毁那一刻的值。
- 不小于 1。
- 在 Pixel 6（Android 17）上是 `2`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e.activity.viewConfiguration.ambiguousGestureMultiplier);
});
```

**结果**：在 Pixel 6（Android 17）上输出 `2`。

## 对应的 Android API

`ViewConfiguration.get(context).getAmbiguousGestureMultiplier()`。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
