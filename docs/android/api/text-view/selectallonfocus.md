---
type: reference
native: "android.widget.TextView#setSelectAllOnFocus"
---

# `TextView`：`selectAllOnFocus` 属性

**`selectAllOnFocus`** 属性表示视图拿到焦点时，是否把里面的文字全部选中。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- `true`：拿到焦点时选中全部文字。在 [`EditText`](../edit-text.md) 上，调 [`focus()`](../view/focus.md) 之后，[`selection`](../edit-text/selection.md) 是从 0 到文字的长度。
- `false`：拿到焦点时不改选中的范围。
- 希望用户一打字就整个换掉旧内容的输入框用它，比如搜索框、金额：全部选中之后，用户打的字替换掉选中的内容。
- 用在能输入的 `EditText` 上。不能输入的 `TextView` 上，要文字能选中（[`isTextSelectable`](istextselectable.md) 是 `true`）才有意义。

### 写错时

不报错。值按真假值转换：`1` 得到 `true`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const search = new EditText();
  search.text = 'hello';
  search.selectAllOnFocus = true;
  e.activity.contentView = search;

  setTimeout(() => {
    search.focus();
    setTimeout(() => {
      const sel = search.selection;
      console.log(sel.start, sel.end);
    }, 300);
  }, 400);
});
```

**结果**：控制台输出 `0 5`：`hello` 全部选中。键盘弹出来。

## 对应的 Android API

`TextView.setSelectAllOnFocus(boolean)`。Java 没有对应的 getter；这里读回的是写进去的值。

## 参见

- [`selection`](../edit-text/selection.md)：选中的范围
- [`focus()`](../view/focus.md)：用代码拿焦点
- [做一个输入框](../../guides/text-input.md#光标和选中的文字)
