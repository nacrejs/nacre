---
type: reference
native: "android.content.ContentResolver#openInputStream"
---

# `ContentResolver`：`read()` 方法

**`read()`** 方法在后台读出一个地址上的全部内容，得到一个 [`Blob`](../blob.md)。

## 语法

```
read(uri)
```

### 参数

**`uri`**

地址，字符串。先按字符串转换（`String()`）。能读三种地址：`content://…`、`android.resource://…`、`file://…`，见[能读哪些地址](../content-resolver.md#能读哪些地址)。

### 返回值

`Promise<Blob>`，兑现成地址上的全部内容。

- 读在后台的线程上进行，期间界面照常响应。
- 整个内容一次读进内存，没有分段读。
- `Blob` 的 `type` 是 [`getType()`](gettype.md) 的结果；没有类型时是空串。
- 同时发出的几次读各自进行，完成的先后不一定是调用的先后。

读不出来时 `Promise` 被拒绝，拒绝的值是一个 [`DOMException`](../dom-exception.md)，用 `name` 判断出了什么错：

| `name` | 什么时候 | `message` |
| --- | --- | --- |
| `'NotFoundError'` | 地址上什么都没有：没有这个地址指的 App，那个 App 不给这个地址的内容，文件不存在 | `read: there is nothing at this address: <地址>` |
| `'NotAllowedError'` | 保管内容的 App 不让这个 App 读 | `read: this App may not read it: <地址>` |
| `'NotReadableError'` | 别的原因读不出来 | `read: it could not be read: <地址>` |

`cause` 是一个 `Error`：`cause.name` 是 Java 抛的异常的类名，`NotFoundError` 时是 `'FileNotFoundException'`，`NotAllowedError` 时是 `'SecurityException'`；`cause.message` 是 Java 给的说明。

内容太大、内存不够时，以 `RangeError` 被拒绝：`out of memory: …`。

### 异常

不当场抛。没传参数时 `Promise` 以 `TypeError` 被拒绝：`Failed to execute 'read' on 'ContentResolver': 1 argument required, but only 0 present.`

## 示例

### 读系统自带的一个图标

```js
async function readIcon() {
  const blob = await application.contentResolver.read('android.resource://android/drawable/ic_menu_add');
  console.log(blob.size > 0);
}
readIcon();
```

**结果**：控制台输出 `true`。

### 分辨读不出来的原因

```js
async function readMissing() {
  try {
    await application.contentResolver.read('content://com.example.nothing/1');
  } catch (err) {
    if (err instanceof DOMException) {
      console.log(err.name, err.cause instanceof Error ? err.cause.name : '');
    }
  }
}
readMissing();
```

**结果**：控制台输出 `NotFoundError FileNotFoundException`：手机上没有 App 保管 `content://com.example.nothing/` 下的内容。

## 对应的 Android API

`ContentResolver.openInputStream(Uri)`，再把流读到末尾。Java 在调用的线程上打开，给一个要自己读完、关掉的 `InputStream`；这里在后台读完，给一个 `Blob`。Java 抛的 `FileNotFoundException` 对应 `NotFoundError`，`SecurityException` 对应 `NotAllowedError`。

## 参见

- [`getType()`](gettype.md)：只问类型，不读内容
- [`Blob`](../blob.md)：读到的内容
- [`AImageDecoder`](../a-image-decoder.md)：把读到的图片解码
- [`ContentResolver`](../content-resolver.md)
