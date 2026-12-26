---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback#onCapabilitiesChanged"
---

# `NetworkCapabilitiesEvent`

**`NetworkCapabilitiesEvent`** 是 [`ConnectivityManager`](connectivity-manager.md) 的 `capabilitieschange` 事件携带的事件对象。

**继承关系**：[`Event`](event.md) → `NetworkCapabilitiesEvent`

## 构造函数

`new NetworkCapabilitiesEvent(type, { networkHandle, networkCapabilities })`（缺少字段或类型错误抛 `TypeError`）。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `networkHandle` <small>只读</small> | 系统网络句柄 |
| `networkCapabilities` <small>只读</small> | 该网络此刻的 [`NetworkCapabilities`](network-capabilities.md) 快照 |
