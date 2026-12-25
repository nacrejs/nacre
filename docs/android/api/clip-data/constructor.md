---
type: reference
native: "android.content.ClipData#ClipData(android.content.ClipDescription,android.content.ClipData.Item)"
---

# `ClipData()` 构造函数

**`ClipData()`** 构造函数用一个标签和一项或几项内容创建一个 [`ClipData`](../clip-data.md)。

## 语法

```
new ClipData({ label, items, isSensitive })
```

### 参数

**`options.label`**

可选。给用户看的标签，说明这是什么，比如 `'订单号'`。字符串；别的值照 `String()` 转成字符串。不给、给 `null` 或 `undefined` 时是 `null`。

**`options.items`**

必填。几项内容，一个数组，至少一项。每一项是一个对象，有下面三个成员，至少给一个：

| 成员 | 意思 |
| --- | --- |
| `text` | 一段文字 |
| `htmlText` | 这段文字的 HTML 写法。给了它就必须也给 `text`：读不了 HTML 的 App 粘贴的是 `text` |
| `uri` | 一个网址 |

每个成员是字符串，别的值照 `String()` 转成字符串，`null` 和 `undefined` 当没给。

**`options.isSensitive`**

可选。布尔值，照 `Boolean()` 转换，默认 `false`。`true` 表示内容是密码、验证码这类不该显示出来的东西：从 Android 13 起，放上剪贴板时系统弹出的「已复制」预览里不显示它的内容。

### 返回值

一个新的 `ClipData`，冻结的。

- [`items`](items.md) 是给的那几项，按顺序，每项都有 `text`、`htmlText`、`uri` 三个成员，没给的是 `null`。
- [`description`](description.md) 的 [`mimeTypes`](../clip-description/mimetypes.md) 按项算出来：有 `htmlText` 的项算 `'text/html'`，只有 `text` 的项算 `'text/plain'`，有 `uri` 的项算 `'text/uri-list'`。按第一次出现的顺序，不重复。
- 还没放上剪贴板，所以 `description` 的 [`timestamp`](../clip-description/timestamp.md) 和 [`isStyledText`](../clip-description/isstyledtext.md) 是 `null`，[`isRemoteDevice`](../clip-description/isremotedevice.md) 是 `false`。

### 异常

**`TypeError`**

- 没有参数：`Failed to construct 'ClipData': 1 argument required, but only 0 present.`
- 参数不是对象，比如一个字符串：`Failed to construct 'ClipData': the argument is not an object.`
- 没给 `items`：`Failed to construct 'ClipData': required member items is undefined.`
- `items` 不是数组：`Failed to construct 'ClipData': items must be an array, got "abc"`
- `items` 是空数组：`Failed to construct 'ClipData': items must not be empty`
- 某一项不是对象：`Failed to construct 'ClipData': items[0]: expected an object, got "x"`
- 某一项三个成员都没给：`Failed to construct 'ClipData': items[0]: an item needs text, htmlText or uri`
- 某一项有 `htmlText` 没有 `text`：`Failed to construct 'ClipData': items[0]: htmlText needs text too (the plain text for receivers that do not read HTML)`

## 示例

### 一段文字

```js
const clip = new ClipData({ label: '订单号', items: [{ text: 'A-1024' }] });
console.log(clip.description.label, clip.description.mimeTypes.join(','), JSON.stringify(clip.items[0]));
```

**结果**：控制台输出 `订单号 text/plain {"text":"A-1024","htmlText":null,"uri":null}`。

### 几项内容

```js
const clip = new ClipData({
  items: [{ text: '一' }, { text: '二', htmlText: '<i>二</i>' }, { uri: 'https://example.com/' }],
});
console.log(clip.description.mimeTypes.join(','));
```

**结果**：控制台输出 `text/plain,text/html,text/uri-list`。

### 验证码标成敏感

```js
application.clipboardManager.primaryClip = new ClipData({
  label: '验证码',
  items: [{ text: '123456' }],
  isSensitive: true,
});
```

**效果**：从 Android 13 起，系统弹出的「已复制」预览里看不到 `123456`。

## 对应的 Android API

Java 先建一个 `ClipDescription(label, mimeTypes)`，再 `new ClipData(description, item)`，后面几项用 `addItem()` 加；`ClipData.newPlainText()`、`newHtmlText()`、`newRawUri()` 是只有一项时的简写。这里一个构造函数都包了，MIME 类型自动算。`isSensitive: true` 对应在说明的 extras 里放 `ClipDescription.EXTRA_IS_SENSITIVE`。

## 参见

- [`ClipboardManager.primaryClip`](../clipboard-manager/primaryclip.md)：把它放上剪贴板
- [`items`](items.md)、[`description`](description.md)
