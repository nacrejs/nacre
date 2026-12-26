// Network connectivity: application.connectivityManager (Android's ConnectivityManager and
// NetworkCapabilities). The JS side is in builtin/parts/68-connectivity.js.
package nacre.runtime

import android.app.Application
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Handler
import android.os.Looper
import org.json.JSONObject
import java.util.WeakHashMap

internal class ConnectivityDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        Application::class.java to "Application",
        ConnectivityManager::class.java to "ConnectivityManager",
        NetworkCapabilities::class.java to "NetworkCapabilities",
    )

    private val transports = EnumTable(
        *buildList<Pair<String, Int>> {
            add("cellular" to NetworkCapabilities.TRANSPORT_CELLULAR)
            add("wifi" to NetworkCapabilities.TRANSPORT_WIFI)
            add("bluetooth" to NetworkCapabilities.TRANSPORT_BLUETOOTH)
            add("ethernet" to NetworkCapabilities.TRANSPORT_ETHERNET)
            add("vpn" to NetworkCapabilities.TRANSPORT_VPN)
            add("wifiAware" to NetworkCapabilities.TRANSPORT_WIFI_AWARE)
            add("lowpan" to NetworkCapabilities.TRANSPORT_LOWPAN)
            if (Build.VERSION.SDK_INT >= 31) add("usb" to NetworkCapabilities.TRANSPORT_USB)
        }.toTypedArray(),
    )

    private val capabilities = EnumTable(
        "mms" to NetworkCapabilities.NET_CAPABILITY_MMS,
        "supl" to NetworkCapabilities.NET_CAPABILITY_SUPL,
        "dun" to NetworkCapabilities.NET_CAPABILITY_DUN,
        "fota" to NetworkCapabilities.NET_CAPABILITY_FOTA,
        "ims" to NetworkCapabilities.NET_CAPABILITY_IMS,
        "cbs" to NetworkCapabilities.NET_CAPABILITY_CBS,
        "wifiP2p" to NetworkCapabilities.NET_CAPABILITY_WIFI_P2P,
        "ia" to NetworkCapabilities.NET_CAPABILITY_IA,
        "rcs" to NetworkCapabilities.NET_CAPABILITY_RCS,
        "xcap" to NetworkCapabilities.NET_CAPABILITY_XCAP,
        "eims" to NetworkCapabilities.NET_CAPABILITY_EIMS,
        "notMetered" to NetworkCapabilities.NET_CAPABILITY_NOT_METERED,
        "internet" to NetworkCapabilities.NET_CAPABILITY_INTERNET,
        "notRestricted" to NetworkCapabilities.NET_CAPABILITY_NOT_RESTRICTED,
        "trusted" to NetworkCapabilities.NET_CAPABILITY_TRUSTED,
        "notVpn" to NetworkCapabilities.NET_CAPABILITY_NOT_VPN,
        "validated" to NetworkCapabilities.NET_CAPABILITY_VALIDATED,
        "captivePortal" to NetworkCapabilities.NET_CAPABILITY_CAPTIVE_PORTAL,
        "notRoaming" to NetworkCapabilities.NET_CAPABILITY_NOT_ROAMING,
        "foreground" to NetworkCapabilities.NET_CAPABILITY_FOREGROUND,
        "notCongested" to NetworkCapabilities.NET_CAPABILITY_NOT_CONGESTED,
        "notSuspended" to NetworkCapabilities.NET_CAPABILITY_NOT_SUSPENDED,
        "mcx" to NetworkCapabilities.NET_CAPABILITY_MCX,
        "temporarilyNotMetered" to NetworkCapabilities.NET_CAPABILITY_TEMPORARILY_NOT_METERED,
    )

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "networkTransport" to transports,
        "networkCapability" to capabilities,
    )

    private val manager: ConnectivityManager by lazy {
        host.app.getSystemService(ConnectivityManager::class.java)
    }

    // Network handle recorded alongside each cloned NetworkCapabilities dispatched via
    // @capabilitieschange so JS can attach both networkHandle and networkCapabilities
    private val callbackHandles = WeakHashMap<NetworkCapabilities, Long>()

    private val mainHandler by lazy { Handler(Looper.getMainLooper()) }
    private val callbacks = mutableMapOf<String, ConnectivityManager.NetworkCallback>()
    private var closed = false

    private fun createCallback(type: String): ConnectivityManager.NetworkCallback = when (type) {
        "available" -> object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                if (closed || callbacks[type] !== this) return
                val json = JSONObject().put("networkHandle", network.networkHandle.toDouble()).toString()
                host.emitter.json(manager, "available", json, "NetworkCallbackEvent")
            }
        }
        "lost" -> object : ConnectivityManager.NetworkCallback() {
            override fun onLost(network: Network) {
                if (closed || callbacks[type] !== this) return
                val json = JSONObject().put("networkHandle", network.networkHandle.toDouble()).toString()
                host.emitter.json(manager, "lost", json, "NetworkCallbackEvent")
            }
        }
        "capabilitieschange" -> object : ConnectivityManager.NetworkCallback() {
            override fun onCapabilitiesChanged(network: Network, networkCapabilities: NetworkCapabilities) {
                if (closed || callbacks[type] !== this) return
                val copy = NetworkCapabilities(networkCapabilities)
                synchronized(callbackHandles) {
                    callbackHandles[copy] = network.networkHandle
                }
                host.emitter.obj(manager, "@capabilitieschange", copy, "CustomEvent")
            }
        }
        "blockedstatuschange" -> object : ConnectivityManager.NetworkCallback() {
            override fun onBlockedStatusChanged(network: Network, blocked: Boolean) {
                if (closed || callbacks[type] !== this) return
                val json = JSONObject()
                    .put("networkHandle", network.networkHandle.toDouble())
                    .put("blocked", blocked)
                    .toString()
                host.emitter.json(manager, "blockedstatuschange", json, "NetworkBlockedStatusEvent")
            }
        }
        else -> throw IllegalArgumentException("Unknown callback event: $type")
    }

    override fun read(target: Any, name: String): String? {
        if (target !is NetworkCapabilities) return null
        return when (name) {
            "linkDownstreamBandwidthKbps" -> target.linkDownstreamBandwidthKbps.toString()
            "linkUpstreamBandwidthKbps" -> target.linkUpstreamBandwidthKbps.toString()
            "signalStrength" -> {
                val strength = target.signalStrength
                if (strength == NetworkCapabilities.SIGNAL_STRENGTH_UNSPECIFIED) "null" else strength.toString()
            }
            "@networkHandle" -> {
                val handle = synchronized(callbackHandles) { callbackHandles[target] }
                handle?.toDouble()?.toString() ?: "0"
            }
            else -> null
        }
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target !is NetworkCapabilities) return null
        return when (name) {
            "hasTransport" -> target.hasTransport(transports.forArgument("transport", args.getOrNull(0))).toString()
            "hasCapability" -> target.hasCapability(capabilities.forArgument("capability", args.getOrNull(0))).toString()
            else -> null
        }
    }

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = when {
        target is Application && name == "connectivityManager" -> manager
        target is ConnectivityManager && name == "@activeNetworkCapabilities" -> {
            try {
                target.activeNetwork?.let { target.getNetworkCapabilities(it) }
            } catch (e: SecurityException) {
                throw NacreTypeError(e.message ?: "missing ACCESS_NETWORK_STATE permission")
            }
        }
        else -> NOT_MINE
    }

    override fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (target !is ConnectivityManager) return false
        if (type !in CALLBACK_EVENTS) return false
        if (on) {
            if (closed || type in callbacks) return true
            val cb = createCallback(type)
            callbacks[type] = cb
            try {
                target.registerDefaultNetworkCallback(cb, mainHandler)
            } catch (e: SecurityException) {
                callbacks.remove(type)
                throw NacreTypeError(e.message ?: "missing ACCESS_NETWORK_STATE permission")
            }
        } else {
            val cb = callbacks.remove(type) ?: return true
            try {
                target.unregisterNetworkCallback(cb)
            } catch (_: IllegalArgumentException) {
                // Already unregistered by the system
            }
        }
        return true
    }

    override fun close() {
        if (closed) return
        closed = true
        for (cb in callbacks.values) {
            try {
                manager.unregisterNetworkCallback(cb)
            } catch (_: IllegalArgumentException) {
            }
        }
        callbacks.clear()
        synchronized(callbackHandles) {
            callbackHandles.clear()
        }
    }

    companion object {
        private val CALLBACK_EVENTS = setOf("available", "lost", "capabilitieschange", "blockedstatuschange")
    }
}
