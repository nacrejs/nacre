// The registry: core Web domains + class name lookup during C++ bindgen migration.
package nacre.runtime

import android.animation.Animator
import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.app.Activity
import android.app.Application
import android.app.NotificationManager
import android.location.LocationManager
import android.view.accessibility.AccessibilityManager
import android.webkit.CookieManager
import android.webkit.WebBackForwardList
import android.webkit.WebHistoryItem
import android.webkit.WebMessagePort
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import androidx.webkit.ScriptHandler
import android.view.animation.AccelerateDecelerateInterpolator
import android.view.animation.AccelerateInterpolator
import android.view.animation.AnticipateInterpolator
import android.view.animation.AnticipateOvershootInterpolator
import android.view.animation.BaseInterpolator
import android.view.animation.BounceInterpolator
import android.view.animation.CycleInterpolator
import android.view.animation.DecelerateInterpolator
import android.view.animation.LinearInterpolator
import android.view.animation.OvershootInterpolator
import android.view.animation.PathInterpolator
import android.content.ClipboardManager
import android.content.ContentResolver
import android.content.SharedPreferences
import android.graphics.Bitmap
import android.graphics.Insets
import android.graphics.Typeface
import android.graphics.drawable.AnimatedImageDrawable
import android.text.SpannableStringBuilder
import android.text.style.AbsoluteSizeSpan
import android.text.style.BackgroundColorSpan
import android.text.style.ForegroundColorSpan
import android.text.style.RelativeSizeSpan
import android.text.style.StrikethroughSpan
import android.text.style.StyleSpan
import android.text.style.TypefaceSpan
import android.text.style.UnderlineSpan
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.view.VelocityTracker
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
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.constraintlayout.widget.ConstraintLayout
import org.json.JSONArray
import androidx.recyclerview.widget.DefaultItemAnimator
import androidx.recyclerview.widget.DividerItemDecoration
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.ItemTouchHelper
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.LinearSnapHelper
import androidx.recyclerview.widget.PagerSnapHelper
import androidx.recyclerview.widget.RecyclerView
import androidx.recyclerview.widget.SnapHelper
import androidx.recyclerview.widget.StaggeredGridLayoutManager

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
        ConstraintLayout::class.java to "ConstraintLayout",
        NacreConstraintLayout::class.java to "ConstraintLayout",
        ConstraintLayout.LayoutParams::class.java to "ConstraintLayoutParams",
        RecyclerView::class.java to "RecyclerView",
        NacreRecyclerView::class.java to "RecyclerView",
        RecyclerView.LayoutManager::class.java to "RecyclerLayoutManager",
        LinearLayoutManager::class.java to "LinearLayoutManager",
        GridLayoutManager::class.java to "GridLayoutManager",
        StaggeredGridLayoutManager::class.java to "StaggeredGridLayoutManager",
        StaggeredGridLayoutManager.LayoutParams::class.java to "StaggeredGridLayoutManagerParams",
        NacreRecyclerAdapter::class.java to "RecyclerAdapter",
        RecyclerView.ItemAnimator::class.java to "RecyclerItemAnimator",
        DefaultItemAnimator::class.java to "DefaultItemAnimator",
        SnapHelper::class.java to "SnapHelper",
        LinearSnapHelper::class.java to "LinearSnapHelper",
        PagerSnapHelper::class.java to "PagerSnapHelper",
        RecyclerView.ItemDecoration::class.java to "RecyclerItemDecoration",
        NacreRecyclerItemDecoration::class.java to "RecyclerItemDecoration",
        DividerItemDecoration::class.java to "DividerItemDecoration",
        ItemTouchHelper::class.java to "ItemTouchHelper",
        Drawable::class.java to "Drawable",
        Bitmap::class.java to "Bitmap",
        ColorDrawable::class.java to "ColorDrawable",
        GradientDrawable::class.java to "GradientDrawable",
        BitmapDrawable::class.java to "BitmapDrawable",
        RippleDrawable::class.java to "RippleDrawable",
        VelocityTracker::class.java to "VelocityTracker",
        NacreScaleGestureDetector::class.java to "ScaleGestureDetector",
        NacreBiometricManager::class.java to "BiometricManager",
        NacreConnectivityManager::class.java to "ConnectivityManager",
        Network::class.java to "Network",
        NetworkCapabilities::class.java to "NetworkCapabilities",
        Insets::class.java to "Insets",
        WindowInsets::class.java to "WindowInsets",
        WindowInsetsController::class.java to "WindowInsetsController",
        Choreographer::class.java to "Choreographer",
        SharedPreferences::class.java to "SharedPreferences",
        ClipboardManager::class.java to "ClipboardManager",
        ContentResolver::class.java to "ContentResolver",
        Toast::class.java to "Toast",
        BaseInterpolator::class.java to "BaseInterpolator",
        LinearInterpolator::class.java to "LinearInterpolator",
        AccelerateInterpolator::class.java to "AccelerateInterpolator",
        DecelerateInterpolator::class.java to "DecelerateInterpolator",
        AccelerateDecelerateInterpolator::class.java to "AccelerateDecelerateInterpolator",
        AnticipateInterpolator::class.java to "AnticipateInterpolator",
        OvershootInterpolator::class.java to "OvershootInterpolator",
        AnticipateOvershootInterpolator::class.java to "AnticipateOvershootInterpolator",
        BounceInterpolator::class.java to "BounceInterpolator",
        CycleInterpolator::class.java to "CycleInterpolator",
        PathInterpolator::class.java to "PathInterpolator",
        Animator::class.java to "Animator",
        ValueAnimator::class.java to "ValueAnimator",
        ObjectAnimator::class.java to "ObjectAnimator",
        AnimatedImageDrawable::class.java to "AnimatedImageDrawable",
        NativeModuleHub::class.java to "NativeModules",
        NacreAutofillManager::class.java to "AutofillManager",
        Typeface::class.java to "Typeface",
        SpannableStringBuilder::class.java to "SpannableStringBuilder",
        ForegroundColorSpan::class.java to "ForegroundColorSpan",
        BackgroundColorSpan::class.java to "BackgroundColorSpan",
        AbsoluteSizeSpan::class.java to "AbsoluteSizeSpan",
        RelativeSizeSpan::class.java to "RelativeSizeSpan",
        StyleSpan::class.java to "StyleSpan",
        UnderlineSpan::class.java to "UnderlineSpan",
        StrikethroughSpan::class.java to "StrikethroughSpan",
        TypefaceSpan::class.java to "TypefaceSpan",
        NacreClickableSpan::class.java to "ClickableSpan",
        NotificationManager::class.java to "NotificationManager",
        LocationManager::class.java to "LocationManager",
        AccessibilityManager::class.java to "AccessibilityManager",
        WebView::class.java to "WebView",
        NacreWebView::class.java to "WebView",
        ScriptHandler::class.java to "ScriptHandler",
        WebSettings::class.java to "WebSettings",
        CookieManager::class.java to "CookieManager",
        WebStorage::class.java to "WebStorage",
        WebBackForwardList::class.java to "WebBackForwardList",
        WebHistoryItem::class.java to "WebHistoryItem",
        WebMessagePort::class.java to "WebMessagePort",
    )

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? =
        if (className == "Application") host.app else null

    override fun callObject(target: Any, name: String, args: List<*>, objects: List<Any?>): Any? = when {
        target is Application && name == "@biometricManager" -> host.biometricManager
        target is Application && name == "@connectivityManager" -> host.connectivityManager
        target is Application && name == "@storage" -> host.storage?.prefs
        target is Application && name == "@clipboardManager" -> host.clipboard?.manager
        target is Application && name == "@contentResolver" -> host.app.contentResolver
        target is Application && name == "nativeModules" -> host.nativeModules?.getHub()
        target is Application && name == "notificationManager" -> host.notifications?.manager
        target is Application && name == "locationManager" -> host.location?.manager
        target is Application && name == "accessibilityManager" -> host.accessibility?.manager
        else -> NOT_MINE
    }

    override fun read(target: Any, name: String): String? {
        if (target !is Application) return null
        if (name == "@requestedPermissions") {
            return JSONArray(PermissionsCoordinator.requestedPermissions(target)).toString()
        }
        val lifecycle = host.appLifecycle ?: return null
        return when (name) {
            "@packageInfo" -> lifecycle.packageInfoJson()
            "isForeground" -> lifecycle.isForeground.toString()
            else -> null
        }
    }

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        if (target is NativeModuleHub) {
            return host.nativeModules?.call(name, args)
        }
        return null
    }

    override fun callAsync(target: Any, name: String, args: List<*>, objects: List<Any?>, callId: Int): Boolean {
        if (target is NativeModuleHub && name == "callAsync") {
            val svc = host.nativeModules ?: return false
            svc.callAsync(args, callId)
            return true
        }
        if (target is ComponentActivity && name == "requestPermissions") {
            val raw = args.getOrNull(0) as? List<*>
                ?: throw NacreTypeError("requestPermissions: expected an array of permission names")
            val names = raw.map {
                it as? String ?: throw NacreTypeError("requestPermissions: expected a permission name")
            }
            PermissionsCoordinator.requestPermissions(target, names, callId, host.settle)
            return true
        }
        if (target !is Application) return false
        when (name) {
            "@decodeHeader" -> {
                val img = host.image ?: return false
                img.decodeHeader(args.getOrNull(0), objects.getOrNull(0) as? NacreBlob, callId)
                return true
            }
            "@decodeBitmap" -> {
                val img = host.image ?: return false
                val optsJson = args.getOrNull(1) as? String ?: "{}"
                img.decodeBitmap(args.getOrNull(0), objects.getOrNull(0) as? NacreBlob, optsJson, callId)
                return true
            }
            "@decodeDrawable" -> {
                val img = host.image ?: return false
                val optsJson = args.getOrNull(1) as? String ?: "{}"
                img.decodeDrawable(args.getOrNull(0), objects.getOrNull(0) as? NacreBlob, optsJson, callId)
                return true
            }
            "@bitmapGetPixels" -> {
                val img = host.image ?: return false
                val bmpId = (args.getOrNull(0) as? Number)?.toLong() ?: 0L
                val hasRect = args.getOrNull(1) as? Boolean == true
                val rx = (args.getOrNull(2) as? Number)?.toInt() ?: 0
                val ry = (args.getOrNull(3) as? Number)?.toInt() ?: 0
                val rw = (args.getOrNull(4) as? Number)?.toInt() ?: 0
                val rh = (args.getOrNull(5) as? Number)?.toInt() ?: 0
                img.bitmapGetPixels(bmpId, hasRect, rx, ry, rw, rh, callId)
                return true
            }
            "@bitmapSetPixels" -> {
                val img = host.image ?: return false
                val bmpId = (args.getOrNull(0) as? Number)?.toLong() ?: 0L
                val blob = objects.getOrNull(1) as? NacreBlob
                val hasRect = args.getOrNull(2) as? Boolean == true
                val rx = (args.getOrNull(3) as? Number)?.toInt() ?: 0
                val ry = (args.getOrNull(4) as? Number)?.toInt() ?: 0
                val rw = (args.getOrNull(5) as? Number)?.toInt() ?: 0
                val rh = (args.getOrNull(6) as? Number)?.toInt() ?: 0
                if (blob == null) {
                    host.settle.reject(callId, "TypeError", "setPixels: expected pixel data")
                } else {
                    img.bitmapSetPixels(bmpId, blob.data, hasRect, rx, ry, rw, rh, callId)
                }
                return true
            }
            "@contentRead" -> {
                val cr = host.contentResolver ?: return false
                val uri = args.getOrNull(0) as? String
                if (uri == null) {
                    host.settle.reject(callId, "TypeError", "read: expected a string URI")
                } else {
                    cr.read(uri, callId)
                }
                return true
            }
            "@share" -> {
                val sh = host.share ?: return false
                val actId = (args.getOrNull(0) as? Number)?.toLong() ?: 0L
                val optsJson = args.getOrNull(1) as? String ?: "{}"
                val act = sh.let { host.lookupActivity?.invoke(actId) }
                if (act == null) {
                    host.settle.reject(callId, "InvalidStateError", "Failed to execute 'share' on 'Activity': the activity has been destroyed")
                } else {
                    sh.share(act, optsJson, callId)
                }
                return true
            }
            "@getCurrentLocation" -> {
                val loc = host.location ?: return false
                val provider = args.getOrNull(0) as? String ?: ""
                val quality = args.getOrNull(1) as? String
                val duration = (args.getOrNull(2) as? Number)?.toLong() ?: 0L
                val token = (args.getOrNull(3) as? Number)?.toInt() ?: 0
                loc.getCurrentLocation(provider, quality, duration, token, callId)
                return true
            }
            "@mediaInsert" -> {
                val m = host.media ?: return false
                val uri = args.getOrNull(0) as? String ?: ""
                val valuesJson = args.getOrNull(1) as? String ?: "{}"
                m.insert(uri, valuesJson, callId)
                return true
            }
            "@mediaUpdate" -> {
                val m = host.media ?: return false
                val uri = args.getOrNull(0) as? String ?: ""
                val valuesJson = args.getOrNull(1) as? String ?: "{}"
                m.update(uri, valuesJson, callId)
                return true
            }
            "@mediaDelete" -> {
                val m = host.media ?: return false
                val uri = args.getOrNull(0) as? String ?: ""
                m.delete(uri, callId)
                return true
            }
            "@mediaWrite" -> {
                val m = host.media ?: return false
                val uri = args.getOrNull(0) as? String ?: ""
                val append = args.getOrNull(1) == true
                val blob = objects.getOrNull(2) as? NacreBlob
                if (blob == null) {
                    host.settle.reject(callId, "TypeError", "write: expected a Blob")
                } else {
                    m.write(uri, append, blob, callId)
                }
                return true
            }
            "@pickVisualMedia" -> {
                val m = host.media ?: return false
                val actId = (args.getOrNull(0) as? Number)?.toLong() ?: 0L
                val optsJson = args.getOrNull(1) as? String ?: "{}"
                val act = host.lookupActivity?.invoke(actId)
                if (act == null) {
                    host.settle.reject(callId, "AbortError", "The activity was destroyed before the user picked")
                } else {
                    m.pickVisualMedia(act, optsJson, callId)
                }
                return true
            }
            "@takePicture" -> {
                val m = host.media ?: return false
                val actId = (args.getOrNull(0) as? Number)?.toLong() ?: 0L
                val rawPath = args.getOrNull(1) as? String
                val act = host.lookupActivity?.invoke(actId)
                if (act == null) {
                    host.settle.reject(callId, "AbortError", "The activity was destroyed before the user took a picture")
                } else {
                    m.takePicture(act, rawPath, callId)
                }
                return true
            }
        }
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
    FileSystemDomain(host),
    KeyStoreDomain(host),
)
