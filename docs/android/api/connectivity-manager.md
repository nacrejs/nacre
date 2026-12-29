---
type: reference
native: android.net.ConnectivityManager
status: partial
---

# `ConnectivityManager`

**`ConnectivityManager`** 对应系统的网络连接服务，用来获取当前默认 [`Network`](network.md)、查询 [`NetworkCapabilities`](network-capabilities.md) 与是否按流量计费，并监听默认网络的连接变化。入口是 [`application.connectivityManager`](application.md#实例属性)。

**继承关系**：[`EventTarget`](event-target.md) → `ConnectivityManager`

## 构造函数

不能用 `new` 创建。`new ConnectivityManager()` 抛 `TypeError`，请通过 `application.connectivityManager` 获取。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `activeNetwork` <small>只读</small> | 当前默认 [`Network`](network.md) 实例；没有可用默认网络时为 `null` |

## 实例方法

还继承 [`EventTarget`](event-target.md) 的 `addEventListener()`、`removeEventListener()` 和 `dispatchEvent()`。

| 方法 | 说明 |
| --- | --- |
| `isActiveNetworkMetered()` | 返回当前活跃网络是否按流量计费（`boolean`） |
| `getNetworkCapabilities(network)` | 返回指定 [`Network`](network.md)（或 `null`）对应的 [`NetworkCapabilities`](network-capabilities.md) 快照，不可用时返回 `null` |

## 事件

至少有一个事件监听器时，运行时向系统注册默认网络回调（`registerDefaultNetworkCallback`）；监听器全部移除后注销回调（`unregisterNetworkCallback`）。

| 事件 | 事件对象 | 什么时候派发 |
| --- | --- | --- |
| `available` | [`NetworkEvent`](network-event.md) | 默认网络变为可用（刚注册监听且已联网时也会派发） |
| `lost` | [`NetworkEvent`](network-event.md) | 当前默认网络丢失 |
| `capabilitieschange` | [`NetworkCapabilitiesEvent`](network-capabilities-event.md) | 默认网络的传输类型、能力或信号强度变化 |
| `blockedstatuschange` | [`NetworkBlockedEvent`](network-blocked-event.md) | 默认网络对当前 App 是否被阻塞的状态变化 |

## 权限

运行时库已合并普通权限 `android.permission.ACCESS_NETWORK_STATE`，安装即生效，无需运行时弹窗申请。

## 示例

```js
const cm = application.connectivityManager;
const net = cm.activeNetwork;
if (net !== null) {
  const caps = cm.getNetworkCapabilities(net);
  console.log('metered:', cm.isActiveNetworkMetered(), 'wifi:', caps?.hasTransport('wifi'));
}

cm.addEventListener('capabilitieschange', (e) => {
  console.log(
    'wifi:', e.capabilities.hasTransport('wifi'),
    'internet:', e.capabilities.hasCapability('internet'),
  );
});
```

## 对应的 Android API

`android.net.ConnectivityManager` 的 `getActiveNetwork()`、`isActiveNetworkMetered()`、`getNetworkCapabilities(Network)` 与 `registerDefaultNetworkCallback(NetworkCallback)`。
