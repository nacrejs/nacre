---
type: reference
native: "android.widget.TextView#setShowSoftInputOnFocus"
---

# `EditText`：`showSoftInputOnFocus` 属性

**`showSoftInputOnFocus`** 属性表示输入框拿到焦点时，屏幕底部的键盘弹不弹出来。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- `true`：拿到焦点时弹出键盘。用户点输入框、代码调 [`focus()`](../view/focus.md) 都算。
- `false`：拿到焦点，但不弹出键盘。`focus()` 照样返回 `true`。用自己做的数字面板、表情面板代替系统键盘时用它。

### 写错时

不报错。值按真假转换：`0` 得到 `false`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const amount = new EditText();
  amount.hint = '金额';
  amount.showSoftInputOnFocus = false;
  e.activity.contentView = amount;

  amount.addEventListener('focus', () => {
    console.log('拿到焦点了，系统键盘不弹出');
  });
});
```

**效果**：用户点输入框，它拿到焦点，控制台输出一行，屏幕底部没有键盘弹出来。要输入的内容由 App 自己的按键写进 `amount.text`。

## 对应的 Android API

`TextView.setShowSoftInputOnFocus(boolean)` 和 `getShowSoftInputOnFocus()`。Java 里用代码调 `requestFocus()` 不弹键盘；这里的 `focus()` 在这个属性是 `true` 时弹出键盘。

## 参见

- [`focus()`](../view/focus.md)：用代码拿焦点
- [做一个输入框](../../guides/text-input.md#拿到焦点时不弹键盘)
