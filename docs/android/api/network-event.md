---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback"
---

# `NetworkEvent`

**`NetworkEvent`** 是 [`ConnectivityManager`](connectivity-manager.md) 的 `available` 和 `lost` 事件携带的事件对象。

**继承关系**：[`Event`](event.md) → `NetworkEvent`

## 构造函数

```js
new NetworkEvent(type, init?)
```

- `type`：`string`。
- `init`：可选 `{ network?: Network, cancelable?: boolean }`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `network` <small>只读</small> | 关联的 [`Network`](network.md) 实例 |
