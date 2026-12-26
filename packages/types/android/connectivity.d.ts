// Network connectivity: application.connectivityManager (Android's ConnectivityManager and
// NetworkCapabilities).

/** Network transport types, following NetworkCapabilities.TRANSPORT_* constants. */
type NetworkTransport =
  | 'cellular'
  | 'wifi'
  | 'bluetooth'
  | 'ethernet'
  | 'vpn'
  | 'wifiAware'
  | 'lowpan'
  | 'usb';

/** Network capability flags, following NetworkCapabilities.NET_CAPABILITY_* constants. */
type NetworkCapability =
  | 'mms'
  | 'supl'
  | 'dun'
  | 'fota'
  | 'ims'
  | 'cbs'
  | 'wifiP2p'
  | 'ia'
  | 'rcs'
  | 'xcap'
  | 'eims'
  | 'notMetered'
  | 'internet'
  | 'notRestricted'
  | 'trusted'
  | 'notVpn'
  | 'validated'
  | 'captivePortal'
  | 'notRoaming'
  | 'foreground'
  | 'notCongested'
  | 'notSuspended'
  | 'mcx'
  | 'temporarilyNotMetered';

/** Snapshot of a network's transports, capabilities, bandwidth estimates, and signal strength. */
declare class NetworkCapabilities {
  private constructor();
  /** Whether the network uses this transport (`'usb'` exists from Android 12). */
  hasTransport(transport: NetworkTransport): boolean;
  /** Whether the network has this capability. */
  hasCapability(capability: NetworkCapability): boolean;
  /** Estimated downstream bandwidth, in Kbps. */
  readonly linkDownstreamBandwidthKbps: number;
  /** Estimated upstream bandwidth, in Kbps. */
  readonly linkUpstreamBandwidthKbps: number;
  /** Signal strength in dBm, or `null` when unspecified. */
  readonly signalStrength: number | null;
}

interface NetworkCallbackEventInit extends EventInit {
  networkHandle: number;
}

/** Event carried by `available` and `lost` on `ConnectivityManager`. */
declare class NetworkCallbackEvent extends Event {
  constructor(type: string, init: NetworkCallbackEventInit);
  /** The system's network handle (`Network.getNetworkHandle()`). */
  readonly networkHandle: number;
}

interface NetworkCapabilitiesEventInit extends NetworkCallbackEventInit {
  networkCapabilities: NetworkCapabilities;
}

/** Event carried by `capabilitieschange` on `ConnectivityManager`. */
declare class NetworkCapabilitiesEvent extends Event {
  constructor(type: string, init: NetworkCapabilitiesEventInit);
  readonly networkHandle: number;
  readonly networkCapabilities: NetworkCapabilities;
}

interface NetworkBlockedStatusEventInit extends NetworkCallbackEventInit {
  blocked?: boolean;
}

/** Event carried by `blockedstatuschange` on `ConnectivityManager`. */
declare class NetworkBlockedStatusEvent extends Event {
  constructor(type: string, init: NetworkBlockedStatusEventInit);
  readonly networkHandle: number;
  readonly blocked: boolean;
}

interface ConnectivityManagerEventMap {
  /** A default network became available. */
  'available': NetworkCallbackEvent;
  /** The default network was lost. */
  'lost': NetworkCallbackEvent;
  /** Capabilities changed on the default network. */
  'capabilitieschange': NetworkCapabilitiesEvent;
  /** Whether the default network is blocked for this app changed. */
  'blockedstatuschange': NetworkBlockedStatusEvent;
}

/** Android's `ConnectivityManager` (`application.connectivityManager`). */
declare class ConnectivityManager extends EventTarget {
  private constructor();
  /** Snapshot of the current active default network's capabilities, or `null` when none. */
  readonly activeNetworkCapabilities: NetworkCapabilities | null;

  addEventListener<K extends keyof ConnectivityManagerEventMap>(
    type: K,
    callback: ((event: ConnectivityManagerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ConnectivityManagerEventMap>(
    type: K,
    callback: ((event: ConnectivityManagerEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

interface Application {
  /** System connectivity manager (`ConnectivityManager`). */
  readonly connectivityManager: ConnectivityManager;
}
