---
type: reference
native: android.net.NetworkCapabilities
status: partial
---

# `NetworkCapabilities`

**`NetworkCapabilities`** is a snapshot of a network's transports, capability flags, estimated bandwidth, and signal strength, returned by [`ConnectivityManager.activeNetworkCapabilities`](connectivity-manager.md#instance-properties) or [`NetworkCapabilitiesEvent`](network-capabilities-event.md).

## Constructor

Cannot be constructed with `new`. `new NetworkCapabilities()` throws `TypeError`.

## Instance properties

| Property | Description |
| --- | --- |
| `linkDownstreamBandwidthKbps` <small>read-only</small> | Estimated downstream bandwidth, in Kbps |
| `linkUpstreamBandwidthKbps` <small>read-only</small> | Estimated upstream bandwidth, in Kbps |
| `signalStrength` <small>read-only</small> | Signal strength in dBm, or `null` when unspecified |

## Instance methods

| Method | Description |
| --- | --- |
| `hasTransport(transport)` | Whether the network uses this transport (`'cellular'`, `'wifi'`, `'bluetooth'`, `'ethernet'`, `'vpn'`, `'wifiAware'`, `'lowpan'`, `'usb'`; `'usb'` requires Android 12+) |
| `hasCapability(capability)` | Whether the network has this capability (`'internet'`, `'notMetered'`, `'validated'`, `'notRestricted'`, `'trusted'`, `'notVpn'`, `'captivePortal'`, `'notRoaming'`, `'foreground'`, `'notCongested'`, `'notSuspended'`, `'temporarilyNotMetered'`, `'mms'`, `'supl'`, `'dun'`, `'fota'`, `'ims'`, `'cbs'`, `'wifiP2p'`, `'ia'`, `'rcs'`, `'xcap'`, `'eims'`, `'mcx'`) |

Missing arguments or unrecognized enum names throw `TypeError`.

## Corresponding Android API

`android.net.NetworkCapabilities`.
