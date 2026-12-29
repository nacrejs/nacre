// Biometric capability service, option validation, error mapping, and coordinator.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.hardware.biometrics.BiometricManager
import android.hardware.biometrics.BiometricPrompt
import android.os.Build
import android.os.CancellationSignal
import android.os.SystemClock
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger

internal object BiometricCodes {
    const val AUTHENTICATOR_BIOMETRIC_STRONG = BiometricManager.Authenticators.BIOMETRIC_STRONG
    const val AUTHENTICATOR_BIOMETRIC_WEAK = BiometricManager.Authenticators.BIOMETRIC_WEAK
    const val AUTHENTICATOR_DEVICE_CREDENTIAL = BiometricManager.Authenticators.DEVICE_CREDENTIAL
    const val AUTHENTICATOR_IDENTITY_CHECK = 1 shl 16

    const val BIOMETRIC_SUCCESS = BiometricManager.BIOMETRIC_SUCCESS
    const val BIOMETRIC_ERROR_HW_UNAVAILABLE = BiometricManager.BIOMETRIC_ERROR_HW_UNAVAILABLE
    const val BIOMETRIC_ERROR_NONE_ENROLLED = BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED
    const val BIOMETRIC_ERROR_NO_HARDWARE = BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE
    const val BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED =
        BiometricManager.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED
    const val BIOMETRIC_ERROR_IDENTITY_CHECK_NOT_ACTIVE = 20
    const val BIOMETRIC_ERROR_NOT_ENABLED_FOR_APPS = 21
    const val BIOMETRIC_NO_AUTHENTICATION = -1L

    const val BIOMETRIC_ACQUIRED_GOOD = BiometricPrompt.BIOMETRIC_ACQUIRED_GOOD
    const val BIOMETRIC_ACQUIRED_PARTIAL = BiometricPrompt.BIOMETRIC_ACQUIRED_PARTIAL
    const val BIOMETRIC_ACQUIRED_INSUFFICIENT = BiometricPrompt.BIOMETRIC_ACQUIRED_INSUFFICIENT
    const val BIOMETRIC_ACQUIRED_IMAGER_DIRTY = BiometricPrompt.BIOMETRIC_ACQUIRED_IMAGER_DIRTY
    const val BIOMETRIC_ACQUIRED_TOO_SLOW = BiometricPrompt.BIOMETRIC_ACQUIRED_TOO_SLOW
    const val BIOMETRIC_ACQUIRED_TOO_FAST = BiometricPrompt.BIOMETRIC_ACQUIRED_TOO_FAST
    const val BIOMETRIC_ACQUIRED_VENDOR = 6
}

internal data class BiometricStringsData(
    val buttonLabel: String?,
    val promptMessage: String?,
    val settingName: String?,
)

internal data class BiometricPromptConfig(
    val title: String,
    val subtitle: String?,
    val description: String?,
    val negativeButtonText: String?,
    val confirmationRequired: Boolean,
    val authenticatorsMask: Int,
)

internal interface PromptCallbacks {
    fun onSucceeded(authType: Int)
    fun onFailed()
    fun onHelp(helpCode: Int, helpString: String?)
    fun onError(errorCode: Int, errString: String?)
}

internal interface BiometricService {
    fun canAuthenticate(authenticatorsMask: Int): Int
    fun getStrings(authenticatorsMask: Int): BiometricStringsData?
    fun getLastAuthenticationTime(authenticatorsMask: Int): Long
    fun startPrompt(
        hostActivity: Any,
        config: BiometricPromptConfig,
        callbacks: PromptCallbacks,
    ): () -> Unit
}

internal class AndroidBiometricService(private val app: Application) : BiometricService {
    private val manager: BiometricManager?
        get() = app.getSystemService(BiometricManager::class.java)

    override fun canAuthenticate(authenticatorsMask: Int): Int {
        val mgr = manager ?: return BiometricCodes.BIOMETRIC_ERROR_NO_HARDWARE
        return mgr.canAuthenticate(authenticatorsMask)
    }

    override fun getStrings(authenticatorsMask: Int): BiometricStringsData? {
        val mgr = manager ?: return null
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return null
        val strings = mgr.getStrings(authenticatorsMask) ?: return null
        return BiometricStringsData(
            buttonLabel = strings.buttonLabel?.toString(),
            promptMessage = strings.promptMessage?.toString(),
            settingName = strings.settingName?.toString(),
        )
    }

    override fun getLastAuthenticationTime(authenticatorsMask: Int): Long {
        val mgr = manager ?: return BiometricCodes.BIOMETRIC_NO_AUTHENTICATION
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            return BiometricCodes.BIOMETRIC_NO_AUTHENTICATION
        }
        return mgr.getLastAuthenticationTime(authenticatorsMask)
    }

    override fun startPrompt(
        hostActivity: Any,
        config: BiometricPromptConfig,
        callbacks: PromptCallbacks,
    ): () -> Unit {
        val activity = hostActivity as? Activity
            ?: throw IllegalStateException("BiometricPrompt requires a foreground Activity")
        val builder = BiometricPrompt.Builder(activity)
            .setTitle(config.title)
            .setConfirmationRequired(config.confirmationRequired)
            .setAllowedAuthenticators(config.authenticatorsMask)
        if (config.subtitle != null) builder.setSubtitle(config.subtitle)
        if (config.description != null) builder.setDescription(config.description)
        if (config.negativeButtonText != null) {
            builder.setNegativeButton(config.negativeButtonText, activity.mainExecutor) { _, _ ->
                callbacks.onError(BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED, "Canceled")
            }
        }
        val prompt = builder.build()
        val signal = CancellationSignal()
        val cb = object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                callbacks.onSucceeded(result.authenticationType)
            }

            override fun onAuthenticationFailed() {
                callbacks.onFailed()
            }

            override fun onAuthenticationHelp(helpCode: Int, helpString: CharSequence?) {
                callbacks.onHelp(helpCode, helpString?.toString())
            }

            override fun onAuthenticationError(errorCode: Int, errString: CharSequence?) {
                callbacks.onError(errorCode, errString?.toString())
            }
        }
        prompt.authenticate(signal, activity.mainExecutor, cb)
        return { signal.cancel() }
    }
}

internal class NacreBiometricManager

internal class BiometricCoordinator(
    private val settle: Settle,
    private val emitter: NativeBridge.Emitter,
    val managerTarget: Any,
    private val serviceProvider: () -> BiometricService?,
    private val authenticators: EnumTable<Int> = DEFAULT_AUTHENTICATORS,
    private val helpCodes: EnumTable<Int> = DEFAULT_HELP_CODES,
    private val sdkIntProvider: () -> Int = { Build.VERSION.SDK_INT },
    private val elapsedRealtimeMsProvider: () -> Double = { SystemClock.elapsedRealtime().toDouble() },
) {
    private val activeSessions = ConcurrentHashMap<Int, () -> Unit>()
    private val nextToken = AtomicInteger(1)
    private val closed = AtomicBoolean(false)
    @Volatile
    var subscribedAuthHelp: Boolean = false

    fun activeSessionCount(): Int = activeSessions.size
    fun allocateToken(): Int = nextToken.getAndIncrement()

    /** Closes the coordinator and cancels every active prompt session idempotently. */
    fun close() {
        if (!closed.compareAndSet(false, true)) return
        subscribedAuthHelp = false
        val tokens = activeSessions.keys.toList()
        for (token in tokens) {
            activeSessions.remove(token)?.let { cancel ->
                runCatching { cancel() }
            }
        }
    }

    fun call(name: String, args: List<*>): String? = when (name) {
        "canAuthenticate" -> {
            val mask = parseAuthenticatorsMask(args.getOrNull(0), "canAuthenticate")
            val service = serviceProvider()
            val code = service?.canAuthenticate(mask) ?: BiometricCodes.BIOMETRIC_ERROR_NO_HARDWARE
            JSONObject.quote(mapCanAuthenticateCode(code))
        }
        "getStrings" -> {
            val mask = parseAuthenticatorsMask(args.getOrNull(0), "getStrings")
            val data = if (sdkIntProvider() >= 31) serviceProvider()?.getStrings(mask) else null
            JSONObject()
                .put("buttonLabel", data?.buttonLabel ?: JSONObject.NULL)
                .put("promptMessage", data?.promptMessage ?: JSONObject.NULL)
                .put("settingName", data?.settingName ?: JSONObject.NULL)
                .toString()
        }
        "getLastAuthenticationTime" -> {
            val mask = parseAuthenticatorsMask(args.getOrNull(0), "getLastAuthenticationTime")
            val t = if (sdkIntProvider() >= 35) {
                serviceProvider()?.getLastAuthenticationTime(mask)
                    ?: BiometricCodes.BIOMETRIC_NO_AUTHENTICATION
            } else {
                BiometricCodes.BIOMETRIC_NO_AUTHENTICATION
            }
            if (t == BiometricCodes.BIOMETRIC_NO_AUTHENTICATION || t < 0L) {
                "null"
            } else {
                val ageMs = (elapsedRealtimeMsProvider() - t.toDouble()).coerceAtLeast(0.0)
                val epochMs = System.currentTimeMillis().toDouble() - ageMs
                epochMs.toString()
            }
        }
        "cancelAuthentication" -> {
            val raw = args.getOrNull(0)
            val token = (raw as? Number)?.toInt()
            if (token != null) {
                activeSessions.remove(token)?.invoke()
            }
            "null"
        }
        else -> null
    }

    fun authenticateWithHost(
        hostActivity: Any?,
        options: Map<*, *>,
        token: Int,
        callId: Int,
    ) {
        val config = validateOptions(options)
        if (closed.get()) {
            settle.json(callId, errorJson("AbortError", "canceled", "Runtime is closed"))
            return
        }
        val service = serviceProvider()
        if (service == null) {
            settle.json(
                callId,
                errorJson("NotSupportedError", "hwNotPresent", "Biometric hardware is not present"),
            )
            return
        }
        if (hostActivity == null) {
            settle.json(
                callId,
                errorJson("InvalidStateError", "noForegroundActivity", "No foreground Activity for BiometricPrompt"),
            )
            return
        }

        val finished = AtomicBoolean(false)
        val callbacks = object : PromptCallbacks {
            override fun onSucceeded(authType: Int) {
                if (!finished.compareAndSet(false, true)) return
                activeSessions.remove(token)
                if (closed.get()) return
                val authTypeName = when (authType) {
                    BiometricPrompt.AUTHENTICATION_RESULT_TYPE_DEVICE_CREDENTIAL -> "deviceCredential"
                    else -> "biometric"
                }
                settle.json(
                    callId,
                    JSONObject().put("authenticationType", authTypeName).toString(),
                )
            }

            override fun onFailed() {
                // System keeps prompt open until success, lockout, or cancel.
            }

            override fun onHelp(helpCode: Int, helpString: String?) {
                if (closed.get() || !subscribedAuthHelp) return
                val codeName = helpCodes.name(helpCode) ?: "acquiredVendor"
                val json = JSONObject()
                    .put("helpCode", codeName)
                    .put("helpString", helpString ?: "")
                    .toString()
                emitter.json(managerTarget, "authhelp", json, "BiometricAuthHelpEvent")
            }

            override fun onError(errorCode: Int, errString: String?) {
                if (!finished.compareAndSet(false, true)) return
                activeSessions.remove(token)
                if (closed.get()) return
                val (name, code) = mapPromptError(errorCode)
                settle.json(callId, errorJson(name, code, errString ?: code))
            }
        }

        try {
            val cancelFn = service.startPrompt(hostActivity, config, callbacks)
            if (!finished.get()) {
                activeSessions[token] = cancelFn
                if (closed.get()) {
                    activeSessions.remove(token)?.let { cancel -> runCatching { cancel() } }
                    finished.set(true)
                }
            }
        } catch (t: Throwable) {
            if (finished.compareAndSet(false, true)) {
                activeSessions.remove(token)
                if (!closed.get()) {
                    settle.json(
                        callId,
                        errorJson("UnknownError", "unknown", t.message ?: "BiometricPrompt failed"),
                    )
                }
            }
        }
    }

    private fun parseAuthenticatorsMask(raw: Any?, where: String): Int {
        val list = when (raw) {
            null -> emptyList<Any?>()
            is List<*> -> raw
            is JSONArray -> List(raw.length()) { raw.opt(it) }
            else -> throw NacreTypeError("$where: authenticators must be an array of strings")
        }
        if (list.isEmpty()) return BiometricCodes.BIOMETRIC_SUCCESS
        var mask = 0
        for (item in list) {
            val name = item as? String
                ?: throw NacreTypeError("$where: each authenticator must be a string")
            mask = mask or authenticators.forArgument(where, name)
        }
        return mask
    }

    private fun validateOptions(options: Map<*, *>): BiometricPromptConfig {
        val title = options["title"] as? String
        if (title.isNullOrBlank()) {
            throw NacreTypeError("authenticate: title must be a non-empty string")
        }
        val subtitle = options["subtitle"] as? String
        val description = options["description"] as? String
        val confirmationRequired = (options["confirmationRequired"] as? Boolean) ?: true
        val rawAuths = options["allowedAuthenticators"]
            ?: listOf("biometricWeak")
        val mask = parseAuthenticatorsMask(rawAuths, "allowedAuthenticators")
        val hasDeviceCredential = (mask and BiometricCodes.AUTHENTICATOR_DEVICE_CREDENTIAL) != 0
        val negativeButton = options["negativeButtonText"] as? String
        if (hasDeviceCredential && !negativeButton.isNullOrEmpty()) {
            throw NacreTypeError("authenticate: negativeButtonText cannot be used with deviceCredential")
        }
        if (!hasDeviceCredential && negativeButton.isNullOrEmpty()) {
            throw NacreTypeError("authenticate: negativeButtonText is required unless deviceCredential is allowed")
        }
        return BiometricPromptConfig(
            title = title,
            subtitle = subtitle,
            description = description,
            negativeButtonText = if (hasDeviceCredential) null else negativeButton,
            confirmationRequired = confirmationRequired,
            authenticatorsMask = mask,
        )
    }

    private fun mapCanAuthenticateCode(code: Int): String = when (code) {
        BiometricCodes.BIOMETRIC_SUCCESS -> "success"
        BiometricCodes.BIOMETRIC_ERROR_HW_UNAVAILABLE -> "errorHwUnavailable"
        BiometricCodes.BIOMETRIC_ERROR_NONE_ENROLLED -> "errorNoneEnrolled"
        BiometricCodes.BIOMETRIC_ERROR_NO_HARDWARE -> "errorNoHardware"
        BiometricCodes.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED -> "errorSecurityUpdateRequired"
        BiometricCodes.BIOMETRIC_ERROR_IDENTITY_CHECK_NOT_ACTIVE -> "errorIdentityCheckNotActive"
        BiometricCodes.BIOMETRIC_ERROR_NOT_ENABLED_FOR_APPS -> "errorNotEnabledForApps"
        else -> "errorUnknown"
    }

    private fun mapPromptError(code: Int): Pair<String, String> = when (code) {
        BiometricPrompt.BIOMETRIC_ERROR_HW_UNAVAILABLE -> "NotReadableError" to "hwUnavailable"
        BiometricPrompt.BIOMETRIC_ERROR_UNABLE_TO_PROCESS -> "OperationError" to "unableToProcess"
        BiometricPrompt.BIOMETRIC_ERROR_TIMEOUT -> "TimeoutError" to "timeout"
        BiometricPrompt.BIOMETRIC_ERROR_NO_SPACE -> "QuotaExceededError" to "noSpace"
        BiometricPrompt.BIOMETRIC_ERROR_CANCELED -> "AbortError" to "canceled"
        BiometricPrompt.BIOMETRIC_ERROR_LOCKOUT -> "SecurityError" to "lockout"
        BiometricPrompt.BIOMETRIC_ERROR_LOCKOUT_PERMANENT -> "SecurityError" to "lockoutPermanent"
        BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED -> "AbortError" to "userCanceled"
        BiometricPrompt.BIOMETRIC_ERROR_NO_BIOMETRICS -> "NotAllowedError" to "noBiometrics"
        BiometricPrompt.BIOMETRIC_ERROR_HW_NOT_PRESENT -> "NotSupportedError" to "hwNotPresent"
        BiometricPrompt.BIOMETRIC_ERROR_NO_DEVICE_CREDENTIAL -> "NotAllowedError" to "noDeviceCredential"
        BiometricPrompt.BIOMETRIC_ERROR_SECURITY_UPDATE_REQUIRED -> "SecurityError" to "securityUpdateRequired"
        BiometricCodes.BIOMETRIC_ERROR_IDENTITY_CHECK_NOT_ACTIVE -> "SecurityError" to "identityCheckNotActive"
        BiometricCodes.BIOMETRIC_ERROR_NOT_ENABLED_FOR_APPS -> "NotAllowedError" to "notEnabledForApps"
        else -> "UnknownError" to "unknown"
    }

    private fun errorJson(name: String, code: String, message: String): String =
        JSONObject().put(
            "@error",
            JSONObject()
                .put("name", name)
                .put("code", code)
                .put("message", message),
        ).toString()

    companion object {
        val DEFAULT_AUTHENTICATORS = EnumTable(
            "biometricStrong" to BiometricCodes.AUTHENTICATOR_BIOMETRIC_STRONG,
            "biometricWeak" to BiometricCodes.AUTHENTICATOR_BIOMETRIC_WEAK,
            "deviceCredential" to BiometricCodes.AUTHENTICATOR_DEVICE_CREDENTIAL,
            "identityCheck" to BiometricCodes.AUTHENTICATOR_IDENTITY_CHECK,
        )

        val DEFAULT_HELP_CODES = EnumTable(
            "acquiredGood" to BiometricCodes.BIOMETRIC_ACQUIRED_GOOD,
            "acquiredPartial" to BiometricCodes.BIOMETRIC_ACQUIRED_PARTIAL,
            "acquiredInsufficient" to BiometricCodes.BIOMETRIC_ACQUIRED_INSUFFICIENT,
            "acquiredImagerDirty" to BiometricCodes.BIOMETRIC_ACQUIRED_IMAGER_DIRTY,
            "acquiredTooSlow" to BiometricCodes.BIOMETRIC_ACQUIRED_TOO_SLOW,
            "acquiredTooFast" to BiometricCodes.BIOMETRIC_ACQUIRED_TOO_FAST,
            "acquiredVendor" to BiometricCodes.BIOMETRIC_ACQUIRED_VENDOR,
        )
    }
}
