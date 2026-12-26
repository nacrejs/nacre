---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback"
---

# `NetworkCallbackEvent`

**`NetworkCallbackEvent`** 是 [`ConnectivityManager`](connectivity-manager.md) 的 `available`、`lost` 事件携带的事件对象。

**继承关系**：[`Event`](event.md) → `NetworkCallbackEvent`

## 构造函数

`new NetworkCallbackEvent(type, { networkHandle })`（缺少 `networkHandle` 抛 `TypeError`）。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `networkHandle` <small>只读</small> | 系统网络句柄（对应 `Network.getNetworkHandle()`） |
