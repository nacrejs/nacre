---
type: reference
native: "android.content.ContentResolver#getPersistedUriPermissions"
---

# `ContentResolver`：`persistedUriPermissions` 属性

**`persistedUriPermissions`** 只读属性列出这个 App 用 [`takePersistableUriPermission()`](takepersistableuripermission.md) 保留着的授权。

## 值

一个冻结的数组，每一项是一个冻结的对象：

| 字段 | 类型 | 意思 |
| --- | --- | --- |
| `uri` | 字符串 | 授权的地址 |
| `isReadPermission` | 布尔值 | 保留着读的授权 |
| `isWritePermission` | 布尔值 | 保留着写的授权 |
| `persistedTime` | 数 | 保留下来的时刻，单位毫秒，从 1970 年 1 月 1 日（UTC）算起 |

- 可读：是。每次读都问系统，得到一个新的数组。
- 可写：否。给它赋值抛 `TypeError`；数组和每一项都是冻结的。
- 没有保留任何授权时是空数组 `[]`。
- 只有这个 App 自己会改它：调 `takePersistableUriPermission()` 多一项，调 [`releasePersistableUriPermission()`](releasepersistableuripermission.md) 少一项。所以没有变化事件，改完再读一次就是新的。

## 示例

### 看看保留着哪些授权

```js
for (const p of application.contentResolver.persistedUriPermissions) {
  console.log(p.uri, p.isReadPermission, p.isWritePermission, new Date(p.persistedTime).toISOString());
}
```

**结果**：每个保留着的授权输出一行：地址、能不能读、能不能写、保留下来的时刻。一个都没有时什么都不输出。

### 只在还有授权时读

```js
async function readAvatar() {
  const uri = application.storage.get('avatar');
  if (typeof uri !== 'string') return null;
  const kept = application.contentResolver.persistedUriPermissions.some((p) => p.uri === uri && p.isReadPermission);
  if (!kept) return null;
  return application.contentResolver.read(uri);
}
readAvatar().then((blob) => console.log(blob === null ? '没有头像' : blob.size));
```

**效果**：存过头像的地址、并且保留着读的授权时，输出头像的字节数；否则输出 `没有头像`。

## 对应的 Android API

`ContentResolver.getPersistedUriPermissions()`，返回 `List<UriPermission>`。这里是冻结的普通对象的数组：`getUri()`、`isReadPermission()`、`isWritePermission()`、`getPersistedTime()` 换成 `uri`、`isReadPermission`、`isWritePermission`、`persistedTime` 字段，地址是字符串。

## 参见

- [`takePersistableUriPermission()`](takepersistableuripermission.md)：保留授权
- [`releasePersistableUriPermission()`](releasepersistableuripermission.md)：放掉授权
- [`ContentResolver`](../content-resolver.md)
