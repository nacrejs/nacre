// The registry: core Web domains + class name lookup during C++ bindgen migration.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.graphics.Insets
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.net.Network
import android.net.NetworkCapabilities
import android.view.Choreographer
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

private class CoreSystemDomain(host: DomainHost) : Domain(host) {
    override val classes: Map<Class<*>, String> = mapOf(
        Activity::class.java to "Activity",
        Application::class.java to "Application",
        View::class.java to "View",
        ViewGroup::class.java to "ViewGroup",
        LinearLayout::class.java to "LinearLayout",
        NacreLinearLayout::class.java to "LinearLayout",
        FrameLayout::class.java to "FrameLayout",
        NacreFrameLayout::class.java to "FrameLayout",
        ScrollView::class.java to "ScrollView",
        NacreScrollView::class.java to "ScrollView",
        HorizontalScrollView::class.java to "HorizontalScrollView",
        NacreHorizontalScrollView::class.java to "HorizontalScrollView",
        TextView::class.java to "TextView",
        EditText::class.java to "EditText",
        ImageView::class.java to "ImageView",
        ViewGroup.LayoutParams::class.java to "LayoutParams",
        ViewGroup.MarginLayoutParams::class.java to "MarginLayoutParams",
        LinearLayout.LayoutParams::class.java to "LinearLayoutParams",
        FrameLayout.LayoutParams::class.java to "FrameLayoutParams",
        Drawable::class.java to "Drawable",
        ColorDrawable::class.java to "ColorDrawable",
        GradientDrawable::class.java to "GradientDrawable",
        BitmapDrawable::class.java to "BitmapDrawable",
        NacreBiometricManager::class.java to "BiometricManager",
        NacreConnectivityManager::class.java to "ConnectivityManager",
        Network::class.java to "Network",
        NetworkCapabilities::class.java to "NetworkCapabilities",
        Insets::class.java to "Insets",
        WindowInsets::class.java to "WindowInsets",
        WindowInsetsController::class.java to "WindowInsetsController",
        Choreographer::class.java to "Choreographer",
    )

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? =
        if (className == "Application") host.app else null

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = when {
        target is Application && name == "@biometricManager" -> host.biometricManager
        target is Application && name == "@connectivityManager" -> host.connectivityManager
        else -> NOT_MINE
    }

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
