---
type: reference
native: android.net.NetworkCapabilities
status: partial
---

# `NetworkCapabilities`

**`NetworkCapabilities`** represents a snapshot of a network's transports, capability flags, bandwidth estimates, and signal strength, returned by [`ConnectivityManager.getNetworkCapabilities()`](connectivity-manager.md#instance-methods) or [`NetworkCapabilitiesEvent`](network-capabilities-event.md).

## Constructor

Cannot be constructed with `new`. `new NetworkCapabilities()` throws `TypeError`.

## Instance properties

| Property | Description |
| --- | --- |
| `linkDownstreamBandwidthKbps` <small>read-only</small> | Estimated downstream bandwidth in Kbps |
| `linkUpstreamBandwidthKbps` <small>read-only</small> | Estimated upstream bandwidth in Kbps |
| `signalStrength` <small>read-only</small> | Signal strength value |

## Instance methods

| Method | Description |
| --- | --- |
| `hasTransport(transportType)` | Whether the network uses that transport: `'cellular'`, `'wifi'`, `'bluetooth'`, `'ethernet'`, `'vpn'`, `'wifiAware'`, `'lowpan'`, `'usb'`, `'thread'`, `'satellite'` |
| `hasCapability(capability)` | Whether the network has that capability: `'mms'`, `'supl'`, `'dun'`, `'fota'`, `'ims'`, `'cbs'`, `'wifiP2p'`, `'ia'`, `'rcs'`, `'xcap'`, `'eims'`, `'notMetered'`, `'internet'`, `'notRestricted'`, `'trusted'`, `'notVpn'`, `'captivePortal'`, `'notRoaming'`, `'foreground'`, `'notCongested'`, `'notSuspended'`, `'mcx'`, `'temporarilyNotMetered'`, `'enterprise'`, `'headUnit'`, `'mmtel'`, `'prioritizeLatency'`, `'prioritizeBandwidth'`, `'localNetwork'`, `'notBandwidthConstrained'`, `'prioritizeUnifiedCommunications'` |

Missing arguments or unknown enum names throw `TypeError`.

## Corresponding Android API

`android.net.NetworkCapabilities`.
