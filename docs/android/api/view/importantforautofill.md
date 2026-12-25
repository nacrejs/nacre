---
type: reference
native: "android.view.View#setImportantForAutofill"
---

# `View`：`importantForAutofill` 属性

**`importantForAutofill`** 属性表示自动填充服务看不看这个视图，以及看不看它里面的视图。服务不看的输入框，它不在上面给出候选，也不记它的内容。

自动填充服务是用户在系统设置里选的一个程序，比如密码管理器，见 [`AutofillManager`](../autofill-manager.md)。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'auto'` | 由系统决定：输入框服务要看，布局容器这类本身不放内容的视图不看。它里面的视图各自决定 |
| `'yes'` | 服务看这个视图。它里面的视图各自决定 |
| `'no'` | 服务不看这个视图。它里面的视图各自决定 |
| `'yesExcludeDescendants'` | 服务看这个视图，不看它里面的任何视图 |
| `'noExcludeDescendants'` | 服务不看这个视图，也不看它里面的任何视图 |

- 可读：是。读回的永远是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`'auto'`。
- 不该被填、也不该被记下来的输入框写 `'no'`：搜索框、验证码、聊天的输入框。一整块和表单无关的内容写在它的容器上：`'noExcludeDescendants'`。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] importantForAutofill has no value "never"; expected one of: auto / yes / no / yesExcludeDescendants / noExcludeDescendants, ignored
```

## 示例

```js
const search = new EditText();
search.hint = '搜索';
search.importantForAutofill = 'no';
console.log(search.importantForAutofill, new LinearLayout().importantForAutofill);
```

**结果**：控制台输出 `no auto`。放进页面后，服务不在搜索框上给出候选。

```js
const chat = new LinearLayout();
chat.orientation = 'vertical';
chat.importantForAutofill = 'noExcludeDescendants';
const message = new EditText();
chat.addView(message);
```

**效果**：放进页面后，服务不看 `chat`，也不看它里面的 `message`。

## 对应的 Android API

`View.setImportantForAutofill(int)` 和 `getImportantForAutofill()`。`View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS` 写成 `'noExcludeDescendants'`，其余同理。

## 参见

- [`autofillHints`](autofillhints.md)：这个视图里该填什么
- [`AutofillManager`](../autofill-manager.md)
- [`importantForAccessibility`](importantforaccessibility.md)：读屏停不停在这个视图上
