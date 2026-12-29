---
type: reference
native: android.webkit.WebStorage
---

# `WebStorage`

**`WebStorage`** 管理 [`WebView`](web-view.md) 使用的站点离线存储（`localStorage`、IndexedDB 等），按站点 origin 查询用量与配额或清理数据。通过 `WebStorage.getInstance()` 获取单例。

## 构造函数

不能用 `new` 创建，调用 `new WebStorage()` 抛 `TypeError`。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| `getInstance()` | 返回全局唯一的 `WebStorage` 实例 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `getOrigins(callback)` | 异步读取所有存在数据的站点，回调参数为 `Record<string, { origin, quota, usage }>` |
| `getQuotaForOrigin(origin, callback)` | 异步读取指定 origin 的存储配额字节数 |
| `getUsageForOrigin(origin, callback)` | 异步读取指定 origin 的已用字节数 |
| `deleteOrigin(origin)` | 删除指定 origin 的存储数据 |
| `deleteAllData()` | 清空所有 origin 的 Web Storage 数据 |

## 示例

```js
const storage = WebStorage.getInstance();
storage.getOrigins((origins) => {
  for (const origin of Object.keys(origins)) {
    console.log(origin, origins[origin].usage, '/', origins[origin].quota);
  }
});
```

## 对应的 Android API

`android.webkit.WebStorage`。

## 参见

- [`CookieManager`](cookie-manager.md)
- [管理网页的登录状态](../guides/web-login.md)
