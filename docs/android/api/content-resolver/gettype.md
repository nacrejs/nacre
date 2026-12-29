---
type: reference
native: "android.content.ContentResolver#getType"
---

# `ContentResolver`：`getType()` 方法

**`getType()`** 方法返回一个地址上的内容的 MIME 类型，比如 `'image/gif'`。它只问类型，不读内容。

## 语法

```
getType(uri)
```

### 参数

**`uri`**

地址，字符串，比如 `'content://…'`。先按字符串转换（`String()`）。

### 返回值

字符串或者 `null`。

- 保管内容的 App 说了类型：是这个类型，比如 `'image/png'`。
- 保管内容的 App 没说：`null`。
- 不是 `content://` 的地址，比如 `'https://example.com/a.png'`：`null`。

它当场返回，不返回 `Promise`。

### 异常

**`TypeError`**

没传参数：`Failed to execute 'getType' on 'ContentResolver': 1 argument required, but only 0 present.`

## 说明

[`read()`](read.md) 得到的 `Blob` 的 `type` 就是 `getType()` 的结果，没有类型时是空串。只想按类型决定读不读、怎么处理时，先调 `getType()`，不用把内容读出来。

## 示例

### 不是 `content://` 的地址

```js
console.log(application.contentResolver.getType('https://example.com/a.png'));
```

**结果**：控制台输出 `null`。

### 只处理收到的图片

```js
application.addEventListener('activitycreate', (e) => {
  const field = new EditText(e.activity);
  if ('receiveContentMimeTypes' in View.prototype) {
    field.receiveContentMimeTypes = ['image/*'];
    field.addEventListener('receivecontent', (ev) => {
      for (const item of ev.clip.items) {
        if (item.uri === null) continue;
        console.log(item.uri, application.contentResolver.getType(item.uri));
      }
    });
  }
  e.activity.setContentView(field);
});
```

**效果**：放进页面后，键盘发来一张 GIF 时，控制台输出它的地址和 `image/gif`。

## 对应的 Android API

`ContentResolver.getType(Uri)`。Java 收一个 `Uri` 对象，这里收字符串。

## 参见

- [`read()`](read.md)：读出内容
- [`ContentResolver`](../content-resolver.md)
