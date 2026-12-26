---
type: reference
native: "android.net.ConnectivityManager.NetworkCallback#onBlockedStatusChanged"
---

# `NetworkBlockedStatusEvent`

**`NetworkBlockedStatusEvent`** 是 [`ConnectivityManager`](connectivity-manager.md) 的 `blockedstatuschange` 事件携带的事件对象。

**继承关系**：[`Event`](event.md) → `NetworkBlockedStatusEvent`

## 构造函数

`new NetworkBlockedStatusEvent(type, { networkHandle, blocked })`（缺少 `networkHandle` 抛 `TypeError`）。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `networkHandle` <small>只读</small> | 系统网络句柄 |
| `blocked` <small>只读</small> | 当前网络对该应用是否被阻塞（布尔值） |
