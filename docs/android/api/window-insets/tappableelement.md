---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`：`tappableElement` 属性

**`tappableElement`** 只读属性是系统栏上能点的东西占了窗口四条边的多少。系统栏上的按钮（比如三键导航的返回键）在这个区域里，用户点这里点到的是系统，不是 App。

## 值

一个 [`Insets`](../insets.md)，四条边的单位是 [dp](../units.md)，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 四条边都是不小于 0 的数。
- `WindowInsets` 是快照，这个值拿到之后不会变。边衬变了时页面派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)。

要放在屏幕边上、让用户点的按钮，摆在这个区域以内。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log('能点的系统栏占了底下', insets.tappableElement.bottom);
  });
});
```

**结果**：输出系统栏上能点的东西在底边占了多少 dp。

## 对应的 Android API

`WindowInsets.getInsets(WindowInsets.Type.tappableElement())`。Java 返回整数像素，这里是 dp。

## 参见

- [`systemBars`](systembars.md)：系统栏占的边
- [`navigationBars`](navigationbars.md)：导航条
