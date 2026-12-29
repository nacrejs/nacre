package nacre.runtime

import android.content.pm.PackageManager
import android.widget.Toast
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class DeviceServicesBridgeTest {

    private class RecordingEmitter : NativeBridge.Emitter {
        val events = mutableListOf<String>()
        override fun plain(target: Any, type: String) {
            events += "plain:$type"
        }

        override fun json(target: Any, type: String, json: String, eventClass: String) {
            events += "json:$type:$eventClass:$json"
        }

        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {
            events += "obj:$type:$eventClass"
        }

        override fun plainNow(target: Any, type: String) {
            events += "plainNow:$type"
        }

        override fun jsonNow(
            target: Any,
            type: String,
            json: String,
            eventClass: String,
            cancelable: Boolean,
        ): Boolean {
            events += "jsonNow:$type:$eventClass:$cancelable:$json"
            return false
        }
    }

    private class RecordingSettle : Settle {
        val results = mutableListOf<String>()
        override fun json(callId: Int, json: String) {
            results += "json:$callId:$json"
        }

        override fun bytes(callId: Int, data: ByteArray) {
            results += "bytes:$callId:${data.size}"
        }

        override fun obj(callId: Int, value: Any) {
            results += "obj:$callId"
        }

        override fun reject(callId: Int, name: String, message: String) {
            results += "reject:$callId:$name:$message"
        }
    }

    @Test
    fun storageCoordinatorSubscribesLazilyAndFormatsChangePayloads() {
        val emitter = RecordingEmitter()
        val target = Any()
        var registered = 0
        var unregistered = 0
        val coordinator = StorageCoordinator(
            emitter = emitter,
            target = target,
            registerListener = { registered++; true },
            unregisterListener = { unregistered++ },
        )

        assertFalse(coordinator.subscribe("other", true))
        assertEquals(0, registered)

        assertTrue(coordinator.subscribe("change", true))
        assertEquals(1, registered)

        coordinator.onChanged("alpha")
        coordinator.onChanged(null)
        assertEquals(
            listOf(
                "json:change:SharedPreferencesChangeEvent:{\"key\":\"alpha\"}",
                "json:change:SharedPreferencesChangeEvent:{\"key\":null}",
            ),
            emitter.events,
        )

        assertTrue(coordinator.subscribe("change", false))
        assertEquals(1, unregistered)
        coordinator.onChanged("ignored")
        assertEquals(2, emitter.events.size)
    }

    @Test
    fun clipboardCoordinatorSubscribesLazilyAndDispatchesPrimaryClipChange() {
        val emitter = RecordingEmitter()
        val target = Any()
        var registered = 0
        var unregistered = 0
        val coordinator = ClipboardCoordinator(
            emitter = emitter,
            target = target,
            registerListener = { registered++; true },
            unregisterListener = { unregistered++ },
        )

        assertFalse(coordinator.subscribe("clip", true))
        assertEquals(0, registered)

        assertTrue(coordinator.subscribe("primaryclipchange", true))
        assertEquals(1, registered)
        coordinator.onPrimaryClipChanged()
        assertEquals(listOf("plain:primaryclipchange"), emitter.events)

        assertTrue(coordinator.subscribe("primaryclipchange", false))
        assertEquals(1, unregistered)
        coordinator.onPrimaryClipChanged()
        assertEquals(1, emitter.events.size)
    }

    @Test
    fun toastCoordinatorMapsDurationsAndDispatchesShowAndClose() {
        assertEquals(Toast.LENGTH_SHORT, ToastCoordinator.durationValue("short"))
        assertEquals(Toast.LENGTH_LONG, ToastCoordinator.durationValue("long"))
        var threw = false
        try {
            ToastCoordinator.durationValue("forever")
        } catch (_: NacreTypeError) {
            threw = true
        }
        assertTrue(threw)

        val emitter = RecordingEmitter()
        val toastTarget = Any()
        ToastCoordinator.emitShown(emitter, toastTarget)
        ToastCoordinator.emitHidden(emitter, toastTarget)
        assertEquals(listOf("plain:show", "plain:close"), emitter.events)
    }

    @Test
    fun permissionsCoordinatorNormalizesChecksShortCircuitsAndHandlesCancellation() {
        val settle = RecordingSettle()
        val grantedSet = mutableSetOf("android.permission.INTERNET")
        var launchCount = 0
        var lastLaunched: Array<String>? = null
        var callback: ((Map<String, Boolean>) -> Unit)? = null

        val names = PermissionsCoordinator.normalizeNames(
            listOf("android.permission.CAMERA", "android.permission.CAMERA", "android.permission.INTERNET"),
        )
        assertEquals(listOf("android.permission.CAMERA", "android.permission.INTERNET"), names)

        assertNull(
            PermissionsCoordinator.checkResult(PackageManager.PERMISSION_GRANTED).takeUnless { it == "granted" },
        )
        assertEquals("denied", PermissionsCoordinator.checkResult(PackageManager.PERMISSION_DENIED))

        // Short-circuit when all already granted
        PermissionsCoordinator.startRequest(
            callId = 1,
            names = listOf("android.permission.INTERNET"),
            isGranted = { it in grantedSet },
            isDestroyed = { false },
            settle = settle,
            launch = { req, cb ->
                launchCount++
                lastLaunched = req
                callback = cb
            },
        )
        assertEquals(0, launchCount)
        assertEquals(listOf("""json:1:{"android.permission.INTERNET":"granted"}"""), settle.results)

        // Launch for missing permission and settle in requested order
        settle.results.clear()
        PermissionsCoordinator.startRequest(
            callId = 2,
            names = listOf("android.permission.CAMERA", "android.permission.INTERNET"),
            isGranted = { it in grantedSet },
            isDestroyed = { false },
            settle = settle,
            launch = { req, cb ->
                launchCount++
                lastLaunched = req
                callback = cb
            },
        )
        assertEquals(1, launchCount)
        assertEquals(listOf("android.permission.CAMERA", "android.permission.INTERNET"), lastLaunched?.toList())
        callback?.invoke(mapOf("android.permission.CAMERA" to true, "android.permission.INTERNET" to true))
        assertEquals(
            listOf("""json:2:{"android.permission.CAMERA":"granted","android.permission.INTERNET":"granted"}"""),
            settle.results,
        )

        // Empty map from Android cancels -> AbortError
        settle.results.clear()
        PermissionsCoordinator.startRequest(
            callId = 3,
            names = listOf("android.permission.RECORD_AUDIO"),
            isGranted = { false },
            isDestroyed = { false },
            settle = settle,
            launch = { _, cb -> callback = cb },
        )
        callback?.invoke(emptyMap())
        assertTrue(settle.results.single().startsWith("reject:3:AbortError:"))
    }
}
