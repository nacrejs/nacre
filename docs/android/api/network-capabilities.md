---
type: reference
native: android.net.NetworkCapabilities
status: partial
---

# `NetworkCapabilities`

**`NetworkCapabilities`** 表示一个网络在某时刻的传输方式、能力标志、带宽估计与信号强度快照，由 [`ConnectivityManager.activeNetworkCapabilities`](connectivity-manager.md#实例属性) 或 [`NetworkCapabilitiesEvent`](network-capabilities-event.md) 提供。

## 构造函数

不能用 `new` 创建。`new NetworkCapabilities()` 抛 `TypeError`。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| `linkDownstreamBandwidthKbps` <small>只读</small> | 估算下行带宽（Kbps） |
| `linkUpstreamBandwidthKbps` <small>只读</small> | 估算上行带宽（Kbps） |
| `signalStrength` <small>只读</small> | 信号强度（dBm），未指定时为 `null` |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `hasTransport(transport)` | 是否包含该传输方式（`'cellular'`、`'wifi'`、`'bluetooth'`、`'ethernet'`、`'vpn'`、`'wifiAware'`、`'lowpan'`、`'usb'`；`'usb'` 从 Android 12 起支持） |
| `hasCapability(capability)` | 是否具备该能力标志（`'internet'`、`'notMetered'`、`'validated'`、`'notRestricted'`、`'trusted'`、`'notVpn'`、`'captivePortal'`、`'notRoaming'`、`'foreground'`、`'notCongested'`、`'notSuspended'`、`'temporarilyNotMetered'`、`'mms'`、`'supl'`、`'dun'`、`'fota'`、`'ims'`、`'cbs'`、`'wifiP2p'`、`'ia'`、`'rcs'`、`'xcap'`、`'eims'`、`'mcx'`） |

传入缺参或不认识的枚举名时抛 `TypeError`。

## 对应的 Android API

`android.net.NetworkCapabilities`。
