---
type: reference
native: "android.view.View#setAllowClickWhenDisabled"
---

# `View`：`allowClickWhenDisabled` 属性

**`allowClickWhenDisabled`** 属性表示视图不可用（[`isEnabled`](isenabled.md) 是 `false`）时还能不能被点。常用来做「还不能提交，点了提示还缺什么」的按钮。

> **注意**：从 Android 12 起才有这个属性。Android 11 上视图没有 `allowClickWhenDisabled`，用之前先判断 `'allowClickWhenDisabled' in View.prototype`。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`false`。
- `true`：`isEnabled` 是 `false` 时，用户点它照样派发 [`click`](click-event.md)，长按照样派发 [`longclick`](longclick-event.md)。
- `false`：不可用时点它不派发 `click`。
- 视图可用时两种取值没有区别。
- 它不改 `isEnabled`：读到的 `isEnabled` 还是 `false`。
- 只有 JS 自己会改它，所以没有变化事件。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
const submit = new TextView();
submit.text = '提交';
submit.isEnabled = false;
if ('allowClickWhenDisabled' in View.prototype) {
  submit.allowClickWhenDisabled = true;
}
submit.addEventListener('click', () => {
  console.log(submit.isEnabled ? '提交' : '还有必填项没填');
});
```

**效果**：`submit` 放进页面后，在 Android 12 起的手机上点它，控制台输出 `还有必填项没填`；Android 11 上点它没有输出。

## 对应的 Android API

`View.setAllowClickWhenDisabled(boolean)`。

## 参见

- [`isEnabled`](isenabled.md)：视图可不可用
- [`click` 事件](click-event.md)
- [响应触摸和手势](../../guides/touch.md#暂时不让点)
