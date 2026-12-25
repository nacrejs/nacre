---
type: reference
native: "android.view.View#setEnabled"
---

# `View`：`isEnabled` 属性

**`isEnabled`** 属性表示视图可不可用。不可用的视图收不到触摸事件，也不派发 [`click`](click-event.md)。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- 是 `false` 时，用户点这个视图，它收不到 [`touchstart`](touchstart-event.md)、[`touchend`](touchend-event.md) 这些触摸事件，也不派发 `click`。
- 要让用户看出它不可用，同时改它的外观，比如把 [`alpha`](alpha.md) 调低。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
const submit = new TextView();
submit.text = '提交';
submit.addEventListener('click', () => console.log('提交了'));
submit.isEnabled = false;
console.log(submit.isEnabled);
```

**效果**：控制台输出 `false`。`submit` 放进页面后，点它不输出 `提交了`。

```js
const save = new TextView();
save.text = '保存';
save.addEventListener('click', () => console.log('保存了'));
save.isEnabled = false;
save.alpha = 0.4;
// 内容填好之后
save.isEnabled = true;
save.alpha = 1;
```

**效果**：`save` 放进页面后，一开始是半透明的，点它不输出；改回 `true`、恢复不透明之后，点它输出 `保存了`。

## 对应的 Android API

`View.setEnabled(boolean)`、`View.isEnabled()`，合成了一个可读写的属性。

## 参见

- [`isClickable`](isclickable.md)
- [`click` 事件](click-event.md)
- [响应触摸和手势](../../guides/touch.md#暂时不让点)
