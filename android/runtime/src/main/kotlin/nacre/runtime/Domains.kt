// The registry: core Web domains + class name lookup during C++ bindgen migration.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView

private class CoreSystemDomain(host: DomainHost) : Domain(host) {
    override val classes: Map<Class<*>, String> = mapOf(
        Activity::class.java to "Activity",
        Application::class.java to "Application",
        View::class.java to "View",
        ViewGroup::class.java to "ViewGroup",
        LinearLayout::class.java to "LinearLayout",
        NacreLinearLayout::class.java to "LinearLayout",
        TextView::class.java to "TextView",
        NacreBiometricManager::class.java to "BiometricManager",
    )

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? =
        if (className == "Application") host.app else null

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? =
        if (target is Application && name == "@biometricManager") host.biometricManager else NOT_MINE

    override fun read(target: Any, name: String): String? {
        if (target !is Application) return null
        val lifecycle = host.appLifecycle ?: return null
        return when (name) {
            "@packageInfo" -> lifecycle.packageInfoJson()
            "isForeground" -> lifecycle.isForeground.toString()
            else -> null
        }
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target !is Application) return false
        val lifecycle = host.appLifecycle ?: return false
        return when (name) {
            "openURL" -> {
                val url = args.getOrNull(0) as? String ?: throw NacreTypeError("openURL: expected a string")
                lifecycle.openURL(url, callId)
                true
            }
            "openSettings" -> {
                lifecycle.openSettings(callId)
                true
            }
            else -> false
        }
    }
}

internal fun registeredDomains(host: DomainHost): List<Domain> = listOf(
    CoreSystemDomain(host),
    BlobDomain(host),
    WebSocketDomain(host),
    IntlDomain(host),
)
