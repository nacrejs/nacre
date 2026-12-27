// Kotlin helpers and lazy event bridges for Activity window flags/focus/multiwindow/screenshot.
package nacre.runtime

import android.Manifest
import android.app.Activity
import android.app.Application
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.media.AudioManager
import android.os.Build
import android.view.ViewTreeObserver
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.core.app.MultiWindowModeChangedInfo
import androidx.core.util.Consumer
import java.lang.ref.WeakReference
import java.util.WeakHashMap

internal object WindowCoordinator {
    private val orientations = listOf(
        "unspecified" to ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED,
        "landscape" to ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE,
        "portrait" to ActivityInfo.SCREEN_ORIENTATION_PORTRAIT,
        "user" to ActivityInfo.SCREEN_ORIENTATION_USER,
        "behind" to ActivityInfo.SCREEN_ORIENTATION_BEHIND,
        "sensor" to ActivityInfo.SCREEN_ORIENTATION_SENSOR,
        "nosensor" to ActivityInfo.SCREEN_ORIENTATION_NOSENSOR,
        "sensorLandscape" to ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE,
        "sensorPortrait" to ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT,
        "reverseLandscape" to ActivityInfo.SCREEN_ORIENTATION_REVERSE_LANDSCAPE,
        "reversePortrait" to ActivityInfo.SCREEN_ORIENTATION_REVERSE_PORTRAIT,
        "fullSensor" to ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR,
        "userLandscape" to ActivityInfo.SCREEN_ORIENTATION_USER_LANDSCAPE,
        "userPortrait" to ActivityInfo.SCREEN_ORIENTATION_USER_PORTRAIT,
        "fullUser" to ActivityInfo.SCREEN_ORIENTATION_FULL_USER,
        "locked" to ActivityInfo.SCREEN_ORIENTATION_LOCKED,
    )

    private val baseStreams = listOf(
        "voiceCall" to AudioManager.STREAM_VOICE_CALL,
        "system" to AudioManager.STREAM_SYSTEM,
        "ring" to AudioManager.STREAM_RING,
        "music" to AudioManager.STREAM_MUSIC,
        "alarm" to AudioManager.STREAM_ALARM,
        "notification" to AudioManager.STREAM_NOTIFICATION,
        "dtmf" to AudioManager.STREAM_DTMF,
        "accessibility" to AudioManager.STREAM_ACCESSIBILITY,
    )

    private fun streams(sdkInt: Int): List<Pair<String, Int>> =
        if (sdkInt >= 37) baseStreams + ("assistant" to 11) else baseStreams

    fun orientationCode(name: String): Int? = orientations.firstOrNull { it.first == name }?.second

    fun orientationName(code: Int): String = orientations.firstOrNull { it.second == code }?.first ?: "unspecified"

    fun orientationChoices(): String = orientations.joinToString(" / ") { it.first }

    fun streamCode(name: String, sdkInt: Int = Build.VERSION.SDK_INT): Int? =
        streams(sdkInt).firstOrNull { it.first == name }?.second

    fun streamName(code: Int, sdkInt: Int = Build.VERSION.SDK_INT): String? =
        if (code == AudioManager.USE_DEFAULT_STREAM_TYPE) null
        else streams(sdkInt).firstOrNull { it.second == code }?.first

    fun streamChoices(sdkInt: Int = Build.VERSION.SDK_INT): String =
        streams(sdkInt).joinToString(" / ") { it.first }

    fun brightnessFloat(value: Double?): Float {
        if (value == null) return WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
        if (!value.isFinite() || value < 0.0 || value > 1.0) {
            throw NacreRangeError("screenBrightness: expected a number between 0 and 1, got $value")
        }
        return value.toFloat()
    }
}

internal class ActivityFocusCoordinator(
    private val emitter: NativeBridge.Emitter,
    private val register: (Any) -> Unit,
    private val unregister: (Any) -> Unit,
) {
    private val subscribed = WeakHashMap<Any, MutableSet<String>>()

    fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        if (type != "focus" && type != "blur") return false
        if (on) {
            val existing = subscribed[target]
            if (existing == null) {
                subscribed[target] = mutableSetOf(type)
                register(target)
            } else {
                existing.add(type)
            }
        } else {
            val existing = subscribed[target] ?: return true
            existing.remove(type)
            if (existing.isEmpty()) {
                subscribed.remove(target)
                unregister(target)
            }
        }
        return true
    }

    fun dispatchFocus(target: Any, hasFocus: Boolean) {
        val types = subscribed[target] ?: return
        val name = if (hasFocus) "focus" else "blur"
        if (name in types) emitter.plain(target, name)
    }
}

internal class WindowAndCaptureBridge(
    private val app: Application,
    private val emitter: NativeBridge.Emitter,
) {
    private val focusListeners = WeakHashMap<Activity, ViewTreeObserver.OnWindowFocusChangeListener>()
    private val modeListeners = WeakHashMap<Activity, Consumer<MultiWindowModeChangedInfo>>()
    private val captureCallbacks = WeakHashMap<Activity, Any>()
    private val recentsEnabledState = WeakHashMap<Activity, Boolean>()

    private val focusCoordinator = ActivityFocusCoordinator(
        emitter = emitter,
        register = { target ->
            val act = target as Activity
            val observer = act.window.decorView.viewTreeObserver
            val ref = WeakReference(act)
            val listener = ViewTreeObserver.OnWindowFocusChangeListener { hasFocus ->
                ref.get()?.let { focusCoordinatorDispatch(it, hasFocus) }
            }
            focusListeners[act] = listener
            observer.addOnWindowFocusChangeListener(listener)
        },
        unregister = { target ->
            val act = target as Activity
            val listener = focusListeners.remove(act) ?: return@ActivityFocusCoordinator
            val observer = act.window.decorView.viewTreeObserver
            if (observer.isAlive) observer.removeOnWindowFocusChangeListener(listener)
        },
    )

    private fun focusCoordinatorDispatch(act: Activity, hasFocus: Boolean) {
        focusCoordinator.dispatchFocus(act, hasFocus)
    }

    fun canDetectScreenCapture(): Boolean =
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE &&
            app.checkSelfPermission(Manifest.permission.DETECT_SCREEN_CAPTURE) == PackageManager.PERMISSION_GRANTED

    fun subscribe(activity: Activity, type: String, on: Boolean): Boolean {
        if (focusCoordinator.subscribe(activity, type, on)) return true
        if (type == "multiwindowmodechange") {
            val component = activity as? ComponentActivity ?: return false
            if (on) {
                if (!modeListeners.containsKey(activity)) {
                    val ref = WeakReference(activity)
                    val listener = Consumer<MultiWindowModeChangedInfo> {
                        ref.get()?.let { emitter.plain(it, "multiwindowmodechange") }
                    }
                    modeListeners[activity] = listener
                    component.addOnMultiWindowModeChangedListener(listener)
                }
            } else {
                modeListeners.remove(activity)?.let(component::removeOnMultiWindowModeChangedListener)
            }
            return true
        }
        if (type == "screenshot") {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return true
            if (!canDetectScreenCapture()) return true
            if (on) {
                if (!captureCallbacks.containsKey(activity)) {
                    val ref = WeakReference(activity)
                    val callback = Activity.ScreenCaptureCallback {
                        ref.get()?.let { emitter.plain(it, "screenshot") }
                    }
                    captureCallbacks[activity] = callback
                    activity.registerScreenCaptureCallback(activity.mainExecutor, callback)
                }
            } else {
                val cb = captureCallbacks.remove(activity) as? Activity.ScreenCaptureCallback ?: return true
                activity.unregisterScreenCaptureCallback(cb)
            }
            return true
        }
        return false
    }

    fun recentsScreenshotEnabled(activity: Activity): Boolean =
        recentsEnabledState[activity] ?: true

    fun setRecentsScreenshotEnabled(activity: Activity, enabled: Boolean) {
        if (Build.VERSION.SDK_INT < 33) {
            throw NacreTypeError("recentsScreenshotEnabled requires Android 13 (API 33)")
        }
        recentsEnabledState[activity] = enabled
        activity.setRecentsScreenshotEnabled(enabled)
    }

    fun requestedOrientation(activity: Activity): String =
        WindowCoordinator.orientationName(activity.requestedOrientation)

    fun setRequestedOrientation(activity: Activity, name: String): String {
        val code = WindowCoordinator.orientationCode(name)
            ?: return "requestedOrientation has no value \"$name\"; expected one of: ${WindowCoordinator.orientationChoices()}"
        activity.requestedOrientation = code
        return ""
    }

    fun isSecure(activity: Activity): Boolean =
        (activity.window.attributes.flags and WindowManager.LayoutParams.FLAG_SECURE) != 0

    fun setSecure(activity: Activity, secure: Boolean) {
        val flag = WindowManager.LayoutParams.FLAG_SECURE
        if (secure) activity.window.addFlags(flag) else activity.window.clearFlags(flag)
    }

    fun screenBrightness(activity: Activity): Double {
        val raw = activity.window.attributes.screenBrightness
        return if (raw < 0f) -1.0 else raw.toString().toDouble()
    }

    fun setScreenBrightness(activity: Activity, value: Double) {
        val attrs = activity.window.attributes
        attrs.screenBrightness = if (value < 0.0) {
            WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
        } else {
            WindowCoordinator.brightnessFloat(value)
        }
        activity.window.attributes = attrs
    }

    fun volumeControlStream(activity: Activity): String =
        WindowCoordinator.streamName(activity.volumeControlStream) ?: ""

    fun setVolumeControlStream(activity: Activity, name: String?): String {
        if (name == null) {
            activity.volumeControlStream = AudioManager.USE_DEFAULT_STREAM_TYPE
            return ""
        }
        val code = WindowCoordinator.streamCode(name)
            ?: return "volumeControlStream has no value \"$name\"; expected one of: ${WindowCoordinator.streamChoices()}"
        activity.volumeControlStream = code
        return ""
    }
}
