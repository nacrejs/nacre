---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback#onBlockedStatusChanged"
---

# `NetworkBlockedEvent`

**`NetworkBlockedEvent`** 是 [`ConnectivityManager`](connectivity-manager.md) 的 `blockedstatuschange` 事件携带的事件对象。

**继承关系**：[`Event`](event.md) → `NetworkBlockedEvent`

## 构造函数

```js
new NetworkBlockedEvent(type, init?)
```

- `type`：`string`。
- `init`：可选 `{ blocked?: boolean, cancelable?: boolean }`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `blocked` <small>只读</small> | 当前网络对该应用是否被阻塞（布尔值） |
