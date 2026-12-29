// Lazy ConnectivityManager.NetworkCallback and Choreographer.FrameCallback coordinators.
package nacre.runtime

import android.app.Application
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.view.Choreographer
import org.json.JSONObject
import java.util.concurrent.atomic.AtomicInteger

internal class NacreConnectivityManager(private val provider: () -> ConnectivityManager?) {
    val system: ConnectivityManager? by lazy(provider)
}

internal class ConnectivityBridge(
    private val emitter: NativeBridge.Emitter,
    val managerTarget: Any,
    private val registerCallback: () -> Boolean,
    private val unregisterCallback: () -> Unit,
) {
    private val subscribed = HashSet<String>()
    private var registered = false

    fun subscribe(type: String, on: Boolean): Boolean {
        if (type !in SUPPORTED) return false
        if (on) subscribed.add(type) else subscribed.remove(type)
        val want = subscribed.isNotEmpty()
        if (want && !registered) {
            registered = registerCallback()
        } else if (!want && registered) {
            registered = false
            unregisterCallback()
        }
        return true
    }

    fun dispatchAvailable(network: Any) {
        if ("available" in subscribed) emitter.obj(managerTarget, "available", network, "NetworkEvent")
    }

    fun dispatchLost(network: Any) {
        if ("lost" in subscribed) emitter.obj(managerTarget, "lost", network, "NetworkEvent")
    }

    fun dispatchCapabilitiesChanged(network: Any, capabilities: Any) {
        if ("capabilitieschange" in subscribed) {
            emitter.obj(managerTarget, "capabilitieschange", capabilities, "NetworkCapabilitiesEvent")
        }
    }

    fun dispatchBlockedStatusChanged(network: Any, blocked: Boolean) {
        if ("blockedstatuschange" in subscribed) {
            val payload = JSONObject().put("blocked", blocked).toString()
            emitter.json(managerTarget, "blockedstatuschange", payload, "NetworkBlockedEvent")
        }
    }

    fun close() {
        subscribed.clear()
        if (registered) {
            registered = false
            unregisterCallback()
        }
    }

    companion object {
        private val SUPPORTED = setOf("available", "lost", "capabilitieschange", "blockedstatuschange")

        fun create(app: Application, emitter: NativeBridge.Emitter): ConnectivityBridge {
            val target = NacreConnectivityManager { app.getSystemService(ConnectivityManager::class.java) }
            lateinit var bridge: ConnectivityBridge
            val callback = object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) = bridge.dispatchAvailable(network)
                override fun onLost(network: Network) = bridge.dispatchLost(network)
                override fun onCapabilitiesChanged(network: Network, networkCapabilities: NetworkCapabilities) =
                    bridge.dispatchCapabilitiesChanged(network, networkCapabilities)
                override fun onBlockedStatusChanged(network: Network, blocked: Boolean) =
                    bridge.dispatchBlockedStatusChanged(network, blocked)
            }
            bridge = ConnectivityBridge(
                emitter = emitter,
                managerTarget = target,
                registerCallback = {
                    val cm = target.system
                    if (cm == null) false
                    else {
                        cm.registerDefaultNetworkCallback(callback)
                        true
                    }
                },
                unregisterCallback = {
                    val cm = target.system
                    if (cm != null) {
                        try {
                            cm.unregisterNetworkCallback(callback)
                        } catch (_: IllegalArgumentException) {
                        }
                    }
                },
            )
            return bridge
        }
    }
}

internal class FrameCallbackCoordinator(
    private val schedulePlatform: () -> Unit,
    private val cancelPlatform: () -> Unit,
    private val onFrame: (callbackId: Int, frameTimeNanos: Long) -> Unit,
) {
    private val pending = LinkedHashMap<Int, Int>()
    private val nextToken = AtomicInteger(1)
    private var platformScheduled = false

    fun post(callbackId: Int): Int {
        val token = nextToken.getAndIncrement()
        pending[token] = callbackId
        if (!platformScheduled) {
            platformScheduled = true
            schedulePlatform()
        }
        return token
    }

    fun remove(token: Int) {
        pending.remove(token)
        if (pending.isEmpty() && platformScheduled) {
            platformScheduled = false
            cancelPlatform()
        }
    }

    fun dispatchFrame(frameTimeNanos: Long) {
        platformScheduled = false
        if (pending.isEmpty()) return
        val snapshot = pending.entries.toList()
        pending.clear()
        for ((_, cbId) in snapshot) {
            onFrame(cbId, frameTimeNanos)
        }
    }

    companion object {
        fun create(onFrame: (callbackId: Int, frameTimeNanos: Long) -> Unit): FrameCallbackCoordinator {
            lateinit var coordinator: FrameCallbackCoordinator
            val callback = Choreographer.FrameCallback { frameTimeNanos ->
                coordinator.dispatchFrame(frameTimeNanos)
            }
            coordinator = FrameCallbackCoordinator(
                schedulePlatform = { Choreographer.getInstance().postFrameCallback(callback) },
                cancelPlatform = { Choreographer.getInstance().removeFrameCallback(callback) },
                onFrame = onFrame,
            )
            return coordinator
        }
    }
}
