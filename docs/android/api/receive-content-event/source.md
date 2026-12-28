---
type: reference
native: "android.view.ContentInfo#getSource"
---

# `ReceiveContentEvent`：`source` 属性

**`source`** 只读属性说明内容从哪来：用户粘贴的、键盘发来的、拖进来的，还是 App 自己的代码交过来的。

## 值

下面的字符串之一：

| 取值 | 内容从哪来 |
| --- | --- |
| `'app'` | App 自己的代码调了 [`performReceiveContent()`](../view.md#实例方法)，没给 `source` |
| `'clipboard'` | 用户粘贴了剪贴板上的内容 |
| `'inputMethod'` | 键盘（输入法）发来的，比如用户在键盘里选了一张图片或 GIF |
| `'dragAndDrop'` | 用户把内容拖到视图上放下 |
| `'autofill'` | 自动填充服务填进来的 |
| `'processText'` | 用户选中文字后，在菜单里选的文字操作（比如翻译）交回来的结果 |

- 只读。给它赋值抛 `TypeError`。
- 用户粘贴时是 `'clipboard'`。
- [`performReceiveContent()`](../view.md#实例方法) 派发的：是传进去的 `source`，没传是 `'app'`。
- 用 [`new`](constructor.md) 创建的：是给的值，没给是 `'app'`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if (Build.VERSION.SDK_INT >= 31) {
    field.receiveContentMimeTypes = ['text/*'];
    field.addEventListener('receivecontent', (ev) => {
      if (ev.source === 'clipboard') console.log('用户粘贴了');
    });
  }
  e.activity.setContentView(field);
});
```

**效果**：放进页面后，用户在输入框里粘贴，控制台输出 `用户粘贴了`。

## 对应的 Android API

`ContentInfo.getSource()`。Java 是整数常量，这里是字符串：`ContentInfo.SOURCE_CLIPBOARD` 写成 `'clipboard'`，`SOURCE_INPUT_METHOD` 写成 `'inputMethod'`，其余同理。

## 参见

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`performReceiveContent()`](../view.md#实例方法)：自己交内容时给 `source`
