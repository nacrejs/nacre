---
type: reference
native: "android.view.View#isFocused"
---

# `View`：`isFocused` 属性

**`isFocused`** 只读属性表示视图现在有没有焦点。

## 值

布尔值，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。从页面上拿下来之后也是 `null`。
- 在页面上时：有焦点是 `true`，没有是 `false`。
- [`focus()`](focus.md) 返回 `true` 之后马上读，是 `true`。[`blur()`](blur.md) 之后马上读，是 `false`。用户点输入框拿到焦点之后，也是 `true`。
- 只看视图自己：容器里的子视图有焦点时，容器读到的是 `false`。
- 变了的时候派发 [`focus`](focus-event.md) 和 [`blur`](blur-event.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText();
  console.log(field.isFocused);
  e.activity.contentView = field;
  field.addEventListener('focus', () => {
    console.log(field.isFocused);
  });
});
```

**结果**：控制台先输出 `null`（还没放进页面）。用户点输入框之后输出 `true`。

## 对应的 Android API

`View.isFocused()`。

## 参见

- [`focus`](focus-event.md)、[`blur`](blur-event.md)：拿到焦点、失去焦点的事件
- [`focus()`](focus.md)、[`blur()`](blur.md)
