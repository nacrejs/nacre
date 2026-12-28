---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback#onCapabilitiesChanged"
---

# `NetworkCapabilitiesEvent`

**`NetworkCapabilitiesEvent`** 是 [`ConnectivityManager`](connectivity-manager.md) 的 `capabilitieschange` 事件携带的事件对象。

**继承关系**：[`Event`](event.md) → `NetworkCapabilitiesEvent`

## 构造函数

```js
new NetworkCapabilitiesEvent(type, init?)
```

- `type`：`string`。
- `init`：可选 `{ capabilities?: NetworkCapabilities, cancelable?: boolean }`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `capabilities` <small>只读</small> | 该网络此刻的 [`NetworkCapabilities`](network-capabilities.md) 快照 |
