package nacre.runtime

import android.app.Activity
import android.app.Application
import android.content.ComponentCallbacks
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class BiometricDomainTest {

    private class RecordingSettle : Settle {
        val jsonCalls = mutableListOf<Pair<Int, String>>()
        val rejections = mutableListOf<Triple<Int, String, String>>()

        override fun json(callId: Int, json: String) {
            jsonCalls += callId to json
        }

        override fun bytes(callId: Int, data: ByteArray) {
            error("unexpected bytes settlement")
        }

        override fun obj(callId: Int, value: Any) {
            error("unexpected obj settlement")
        }

        override fun reject(callId: Int, name: String, message: String) {
            rejections += Triple(callId, name, message)
        }
    }

    private class RecordingEmitter : NativeBridge.Emitter {
        val jsonEvents = mutableListOf<String>()

        override fun plain(target: Any, type: String) {}
        override fun json(target: Any, type: String, json: String, eventClass: String) {
            jsonEvents += "$type:$eventClass:$json"
        }

        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}
        override fun plainNow(target: Any, type: String) {}
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean = false
    }

    private class FakeApplication : Application() {
        override fun registerActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {}
        override fun unregisterActivityLifecycleCallbacks(callback: ActivityLifecycleCallbacks) {}
        override fun registerComponentCallbacks(callback: ComponentCallbacks) {}
        override fun unregisterComponentCallbacks(callback: ComponentCallbacks) {}
    }

    private class FakeActivity : Activity()

    private class NoopEmitter : NativeBridge.Emitter {
        override fun plain(target: Any, type: String) {}
        override fun json(target: Any, type: String, json: String, eventClass: String) {}
        override fun obj(target: Any, type: String, payload: Any, eventClass: String) {}
        override fun plainNow(target: Any, type: String) {}
        override fun jsonNow(target: Any, type: String, json: String, eventClass: String, cancelable: Boolean): Boolean = false
    }

    private class FakeBiometricService(
        var canAuthenticateResult: Int = BiometricCodes.BIOMETRIC_ERROR_NO_HARDWARE,
        var stringsResult: BiometricStringsData? = null,
        var lastAuthTimeResult: Long = BiometricCodes.BIOMETRIC_NO_AUTHENTICATION,
        var onStartPrompt: ((PromptCallbacks) -> Unit)? = null,
    ) : BiometricService {
        var startPromptCalls = 0
        var cancelCalls = 0

        override fun canAuthenticate(authenticatorsMask: Int): Int = canAuthenticateResult
        override fun getStrings(authenticatorsMask: Int): BiometricStringsData? = stringsResult
        override fun getLastAuthenticationTime(authenticatorsMask: Int): Long = lastAuthTimeResult
        override fun startPrompt(
            hostActivity: Any,
            config: BiometricPromptConfig,
            callbacks: PromptCallbacks,
        ): () -> Unit {
            startPromptCalls++
            onStartPrompt?.invoke(callbacks)
            return { cancelCalls++ }
        }
    }

    private fun newCoordinator(
        service: BiometricService? = null,
        settle: RecordingSettle = RecordingSettle(),
        emitter: RecordingEmitter = RecordingEmitter(),
    ): Triple<BiometricCoordinator, RecordingSettle, RecordingEmitter> {
        val managerHandle = Any()
        val authenticators = EnumTable(
            "biometricStrong" to BiometricCodes.AUTHENTICATOR_BIOMETRIC_STRONG,
            "biometricWeak" to BiometricCodes.AUTHENTICATOR_BIOMETRIC_WEAK,
            "deviceCredential" to BiometricCodes.AUTHENTICATOR_DEVICE_CREDENTIAL,
            "identityCheck" to BiometricCodes.AUTHENTICATOR_IDENTITY_CHECK,
        )
        val helpCodes = EnumTable(
            "acquiredGood" to BiometricCodes.BIOMETRIC_ACQUIRED_GOOD,
            "acquiredPartial" to BiometricCodes.BIOMETRIC_ACQUIRED_PARTIAL,
            "acquiredInsufficient" to BiometricCodes.BIOMETRIC_ACQUIRED_INSUFFICIENT,
            "acquiredImagerDirty" to BiometricCodes.BIOMETRIC_ACQUIRED_IMAGER_DIRTY,
            "acquiredTooSlow" to BiometricCodes.BIOMETRIC_ACQUIRED_TOO_SLOW,
            "acquiredTooFast" to BiometricCodes.BIOMETRIC_ACQUIRED_TOO_FAST,
            "acquiredVendor" to BiometricCodes.BIOMETRIC_ACQUIRED_VENDOR,
        )
        val coordinator = BiometricCoordinator(
            settle = settle,
            emitter = emitter,
            managerTarget = managerHandle,
            serviceProvider = { service },
            authenticators = authenticators,
            helpCodes = helpCodes,
            sdkIntProvider = { 36 },
            elapsedRealtimeMsProvider = { 100_000.0 },
        )
        return Triple(coordinator, settle, emitter)
    }

    @Test
    fun missingSystemServiceReturnsErrorNoHardwareAndNullSafeFallbacks() {
        val (coordinator, settle, _) = newCoordinator(service = null)

        assertEquals(
            "\"errorNoHardware\"",
            coordinator.call("canAuthenticate", listOf(listOf("biometricWeak"))),
        )
        assertEquals(
            "\"errorNoHardware\"",
            coordinator.call("canAuthenticate", listOf(listOf("deviceCredential"))),
        )

        val stringsJson = coordinator.call("getStrings", listOf(listOf("biometricWeak")))
        val strings = JSONObject(stringsJson!!)
        assertTrue(strings.isNull("buttonLabel"))
        assertTrue(strings.isNull("promptMessage"))
        assertTrue(strings.isNull("settingName"))

        assertEquals(
            "null",
            coordinator.call("getLastAuthenticationTime", listOf(listOf("biometricStrong"))),
        )

        coordinator.authenticateWithHost(
            hostActivity = Any(),
            options = mapOf(
                "title" to "Sign in",
                "negativeButtonText" to "Cancel",
                "allowedAuthenticators" to listOf("biometricWeak"),
            ),
            token = 1,
            callId = 42,
        )

        assertTrue(settle.rejections.isEmpty())
        assertEquals(1, settle.jsonCalls.size)
        val (id, json) = settle.jsonCalls.single()
        assertEquals(42, id)
        val err = JSONObject(json).getJSONObject("@error")
        assertEquals("NotSupportedError", err.getString("name"))
        assertEquals("hwNotPresent", err.getString("code"))
    }

    @Test
    fun nullableGetStringsFromPlatformDoesNotCrash() {
        val service = FakeBiometricService(
            canAuthenticateResult = BiometricCodes.BIOMETRIC_ERROR_NO_HARDWARE,
            stringsResult = null,
        )
        val (coordinator, _, _) = newCoordinator(service = service)

        assertEquals(
            "\"errorNoHardware\"",
            coordinator.call("canAuthenticate", listOf(listOf("biometricWeak"))),
        )
        val strings = JSONObject(coordinator.call("getStrings", listOf(listOf("biometricWeak")))!!)
        assertTrue(strings.isNull("buttonLabel"))
        assertTrue(strings.isNull("promptMessage"))
        assertTrue(strings.isNull("settingName"))
    }

    @Test
    fun canAuthenticateMapsStandardAndUnknownCodes() {
        val service = FakeBiometricService()
        val (coordinator, _, _) = newCoordinator(service = service)

        val expected = mapOf(
            BiometricCodes.BIOMETRIC_SUCCESS to "success",
            BiometricCodes.BIOMETRIC_ERROR_HW_UNAVAILABLE to "errorHwUnavailable",
            BiometricCodes.BIOMETRIC_ERROR_NONE_ENROLLED to "errorNoneEnrolled",
            BiometricCodes.BIOMETRIC_ERROR_NO_HARDWARE to "errorNoHardware",
            BiometricCodes.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED to "errorSecurityUpdateRequired",
            BiometricCodes.BIOMETRIC_ERROR_IDENTITY_CHECK_NOT_ACTIVE to "errorIdentityCheckNotActive",
            BiometricCodes.BIOMETRIC_ERROR_NOT_ENABLED_FOR_APPS to "errorNotEnabledForApps",
            9999 to "errorUnknown",
        )
        for ((code, name) in expected) {
            service.canAuthenticateResult = code
            assertEquals(JSONObject.quote(name), coordinator.call("canAuthenticate", listOf(listOf("biometricWeak"))))
        }
    }

    @Test
    fun authenticateValidatesOptionsEvenWithoutSystemService() {
        val (coordinator, _, _) = newCoordinator(service = null)

        assertThrows(NacreTypeError::class.java) {
            coordinator.authenticateWithHost(
                hostActivity = Any(),
                options = mapOf("title" to "", "negativeButtonText" to "Cancel", "allowedAuthenticators" to listOf("biometricWeak")),
                token = 1,
                callId = 1,
            )
        }
        assertThrows(NacreTypeError::class.java) {
            coordinator.authenticateWithHost(
                hostActivity = Any(),
                options = mapOf("title" to "Sign in", "allowedAuthenticators" to listOf("biometricWeak")),
                token = 2,
                callId = 2,
            )
        }
        assertThrows(NacreTypeError::class.java) {
            coordinator.authenticateWithHost(
                hostActivity = Any(),
                options = mapOf(
                    "title" to "Sign in",
                    "negativeButtonText" to "Cancel",
                    "allowedAuthenticators" to listOf("deviceCredential"),
                ),
                token = 3,
                callId = 3,
            )
        }
    }

    @Test
    fun synchronousThrowDuringStartPromptCleansSessionAndRejectsCleanly() {
        val service = FakeBiometricService(
            canAuthenticateResult = BiometricCodes.BIOMETRIC_ERROR_NO_HARDWARE,
            onStartPrompt = { _ -> throw IllegalStateException("rom biometric service unavailable") },
        )
        val (coordinator, settle, _) = newCoordinator(service = service)

        coordinator.authenticateWithHost(
            hostActivity = Any(),
            options = mapOf(
                "title" to "Sign in",
                "negativeButtonText" to "Cancel",
                "allowedAuthenticators" to listOf("biometricWeak"),
            ),
            token = 7,
            callId = 99,
        )

        assertEquals(1, settle.jsonCalls.size)
        val err = JSONObject(settle.jsonCalls.single().second).getJSONObject("@error")
        assertEquals("UnknownError", err.getString("name"))
        assertEquals("unknown", err.getString("code"))
        assertEquals(0, coordinator.activeSessionCount())
        assertNull(coordinator.call("cancelAuthentication", listOf(7)).let { if (it == "null") null else it })
    }

    @Test
    fun closeCancelsActivePromptClearsSessionAndIsIdempotent() {
        val service = FakeBiometricService()
        val (coordinator, _, _) = newCoordinator(service = service)
        coordinator.subscribedAuthHelp = true

        coordinator.authenticateWithHost(
            hostActivity = FakeActivity(),
            options = mapOf(
                "title" to "Sign in",
                "negativeButtonText" to "Cancel",
                "allowedAuthenticators" to listOf("biometricWeak"),
            ),
            token = 11,
            callId = 12,
        )

        assertEquals(1, service.startPromptCalls)
        assertEquals(1, coordinator.activeSessionCount())

        coordinator.close()
        coordinator.close()

        assertEquals(1, service.cancelCalls)
        assertEquals(0, coordinator.activeSessionCount())
        assertFalse(coordinator.subscribedAuthHelp)
    }

    @Test
    fun nativeBridgeCloseWithHostActivityAliveCancelsActiveBiometricPrompt() {
        val service = FakeBiometricService()
        val settle = RecordingSettle()
        val bridge = NativeBridge(
            app = FakeApplication(),
            settle = settle,
            emitter = NoopEmitter(),
            biometricServiceOverride = service,
        )
        val activity = FakeActivity()
        val activityId = bridge.intern(activity)

        val optionsJson = JSONObject()
            .put("title", "Sign in")
            .put("negativeButtonText", "Cancel")
            .toString()
            .toByteArray(Charsets.UTF_8)

        bridge.biometricStart(activityId, optionsJson, 77)
        assertEquals(1, service.startPromptCalls)
        assertEquals(1, bridge.biometricCoordinator.activeSessionCount())
        assertFalse(bridge.isGone(activity))

        // Host keeps Activity alive while closing Nacre runtime / NativeBridge.
        bridge.close()

        assertFalse(bridge.isGone(activity))
        assertEquals(1, service.cancelCalls)
        assertEquals(0, bridge.biometricCoordinator.activeSessionCount())
    }

    @Test
    fun authenticateAfterCloseOrClosedMidStartDoesNotLeakPrompt() {
        val closedService = FakeBiometricService()
        val (closedCoord, closedSettle, _) = newCoordinator(service = closedService)
        closedCoord.close()

        closedCoord.authenticateWithHost(
            hostActivity = FakeActivity(),
            options = mapOf(
                "title" to "Sign in",
                "negativeButtonText" to "Cancel",
                "allowedAuthenticators" to listOf("biometricWeak"),
            ),
            token = 1,
            callId = 55,
        )
        assertEquals(0, closedService.startPromptCalls)
        assertEquals(0, closedCoord.activeSessionCount())
        assertEquals(1, closedSettle.jsonCalls.size)
        val err = JSONObject(closedSettle.jsonCalls.single().second).getJSONObject("@error")
        assertEquals("AbortError", err.getString("name"))
        assertEquals("canceled", err.getString("code"))

        lateinit var midCoord: BiometricCoordinator
        val midService = FakeBiometricService(onStartPrompt = {
            midCoord.close()
        })
        midCoord = newCoordinator(service = midService).first
        midCoord.authenticateWithHost(
            hostActivity = FakeActivity(),
            options = mapOf(
                "title" to "Sign in",
                "negativeButtonText" to "Cancel",
                "allowedAuthenticators" to listOf("biometricWeak"),
            ),
            token = 2,
            callId = 56,
        )
        assertEquals(1, midService.startPromptCalls)
        assertEquals(1, midService.cancelCalls)
        assertEquals(0, midCoord.activeSessionCount())
    }
}
