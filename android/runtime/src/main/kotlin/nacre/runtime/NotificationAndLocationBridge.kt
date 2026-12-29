// Local notifications and system LocationManager bridges + pure-Kotlin validators/codecs.
package nacre.runtime

import android.app.Activity
import android.app.Application
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.drawable.Icon
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.location.LocationRequest
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.SystemClock
import android.provider.Settings
import androidx.core.util.Consumer
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener
import java.util.function.Consumer as JavaConsumer

internal object NotificationBridge {
    const val DEFAULT_SOUND = "content://settings/system/notification_sound"
    private const val MAX_ACTIONS = 3

    data class ChannelSpec(
        val id: String,
        val name: String,
        val importance: Int,
        val description: String?,
        val showBadge: Boolean,
        val lightColor: Int?,
        val vibrationPattern: LongArray?,
        val sound: String?,
    )

    fun importanceCode(name: String): Int = when (name) {
        "none" -> NotificationManager.IMPORTANCE_NONE
        "min" -> NotificationManager.IMPORTANCE_MIN
        "low" -> NotificationManager.IMPORTANCE_LOW
        "default" -> NotificationManager.IMPORTANCE_DEFAULT
        "high" -> NotificationManager.IMPORTANCE_HIGH
        else -> throw NacreTypeError("notificationImportance: invalid value '$name'")
    }

    fun importanceName(code: Int): String = when {
        code <= NotificationManager.IMPORTANCE_NONE -> "none"
        code == NotificationManager.IMPORTANCE_MIN -> "min"
        code == NotificationManager.IMPORTANCE_LOW -> "low"
        code == NotificationManager.IMPORTANCE_DEFAULT -> "default"
        else -> "high"
    }

    fun visibilityCode(name: String): Int = when (name) {
        "secret" -> Notification.VISIBILITY_SECRET
        "private" -> Notification.VISIBILITY_PRIVATE
        "public" -> Notification.VISIBILITY_PUBLIC
        else -> throw NacreTypeError("notificationVisibility: invalid value '$name'")
    }

    fun visibilityName(code: Int): String? = when (code) {
        Notification.VISIBILITY_SECRET -> "secret"
        Notification.VISIBILITY_PRIVATE -> "private"
        Notification.VISIBILITY_PUBLIC -> "public"
        else -> null
    }

    fun parseChannelSpec(json: String): ChannelSpec {
        val o = try {
            JSONObject(json)
        } catch (e: Exception) {
            throw NacreTypeError("createNotificationChannel: invalid JSON payload")
        }
        val id = o.optString("id", "")
        if (id.isEmpty() || o.isNull("id")) {
            throw NacreTypeError("createNotificationChannel: id is required and cannot be empty")
        }
        val name = o.optString("name", "")
        if (name.isEmpty() || o.isNull("name")) {
            throw NacreTypeError("createNotificationChannel: name is required and cannot be empty")
        }
        val importanceStr = if (o.isNull("importance")) "" else o.optString("importance", "")
        if (importanceStr.isEmpty()) {
            throw NacreTypeError("createNotificationChannel: importance is required")
        }
        val importance = importanceCode(importanceStr)
        val description = if (!o.has("description") || o.isNull("description")) null else o.optString("description")
        val showBadge = o.optBoolean("showBadge", true)
        val lightColor: Int? = if (!o.has("lightColor") || o.isNull("lightColor")) {
            null
        } else {
            val v = o.opt("lightColor") as? Number
                ?: throw NacreTypeError("createNotificationChannel: lightColor must be an integer")
            v.toLong().toInt()
        }
        val vibrationPattern: LongArray? = if (!o.has("vibrationPattern") || o.isNull("vibrationPattern")) {
            null
        } else {
            val arr = o.optJSONArray("vibrationPattern")
                ?: throw NacreTypeError("createNotificationChannel: vibrationPattern must be an array")
            LongArray(arr.length()) { i ->
                val num = (arr.opt(i) as? Number)?.toLong()
                    ?: throw NacreTypeError("createNotificationChannel: vibrationPattern[$i] must be a number")
                if (num < 0L) {
                    throw NacreTypeError("createNotificationChannel: vibrationPattern[$i] must be non-negative")
                }
                num
            }
        }
        val sound: String? = when {
            !o.has("sound") -> DEFAULT_SOUND
            o.isNull("sound") -> null
            else -> {
                val s = o.optString("sound", "")
                if (s.isEmpty()) throw NacreTypeError("createNotificationChannel: sound cannot be empty")
                s
            }
        }
        return ChannelSpec(
            id = id,
            name = name,
            importance = importance,
            description = description,
            showBadge = showBadge,
            lightColor = lightColor,
            vibrationPattern = vibrationPattern,
            sound = sound,
        )
    }

    fun parseNotificationSpec(json: String): JSONObject {
        val o = try {
            JSONObject(json)
        } catch (e: Exception) {
            throw NacreTypeError("notify: invalid JSON payload")
        }
        val channelId = o.optString("channelId", "")
        if (channelId.isEmpty() || o.isNull("channelId")) {
            throw NacreTypeError("notify: channelId is required and cannot be empty")
        }
        if (o.has("visibility") && !o.isNull("visibility")) {
            visibilityCode(o.optString("visibility", ""))
        }
        if (o.has("actions") && !o.isNull("actions")) {
            val actions = o.optJSONArray("actions")
                ?: throw NacreTypeError("notify: actions must be an array")
            if (actions.length() > MAX_ACTIONS) {
                throw NacreTypeError("notify: at most $MAX_ACTIONS actions are allowed")
            }
            for (i in 0 until actions.length()) {
                val a = actions.optJSONObject(i)
                    ?: throw NacreTypeError("notify: action[$i] must be an object")
                val actionId = a.optString("id", "")
                val title = a.optString("title", "")
                if (actionId.isEmpty() || a.isNull("id") || title.isEmpty() || a.isNull("title")) {
                    throw NacreTypeError("notify: action[$i] requires non-empty id and title")
                }
            }
        }
        return o
    }

    fun missingChannelError(channelId: String): String {
        val error = JSONObject()
            .put("name", "NotFoundError")
            .put("message", "notify: there is no channel with id \"$channelId\"; create it first")
            .put("exception", JSONObject.NULL)
            .put("detail", "")
        return JSONObject().put("@error", error).toString()
    }

    fun dataValue(json: String?): Any =
        if (json.isNullOrEmpty()) JSONObject.NULL else try {
            JSONTokener(json).nextValue()
        } catch (_: Exception) {
            JSONObject.NULL
        }

    fun channelToJson(c: NotificationChannel): JSONObject {
        val vibration: Any = if (!c.shouldVibrate()) {
            JSONObject.NULL
        } else {
            JSONArray().apply { c.vibrationPattern?.forEach { put(it) } }
        }
        return JSONObject()
            .put("id", c.id)
            .put("name", c.name?.toString() ?: "")
            .put("importance", importanceName(c.importance))
            .put("description", c.description ?: JSONObject.NULL)
            .put("showBadge", c.canShowBadge())
            .put("lightColor", if (c.shouldShowLights()) c.lightColor else JSONObject.NULL)
            .put("vibrationPattern", vibration)
            .put("lockscreenVisibility", visibilityName(c.lockscreenVisibility) ?: JSONObject.NULL)
            .put("bypassDnd", c.canBypassDnd())
            .put("sound", c.sound?.toString() ?: JSONObject.NULL)
    }
}

internal class NotificationServices(
    private val app: Application,
    private val emitter: NativeBridge.Emitter,
) {
    val manager: NotificationManager by lazy {
        app.getSystemService(NotificationManager::class.java)
    }

    private val closeAction: String by lazy {
        "${app.packageName}.nacre.NOTIFICATION_CLOSE"
    }

    private val newIntentListeners = HashMap<Activity, Consumer<Intent>>()
    private val receivers = HashMap<String, BroadcastReceiver>()
    private var callbacksRegistered = false

    private val activityCallbacks = object : Application.ActivityLifecycleCallbacks {
        override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity !is NacreActivity) return
            val listener = Consumer<Intent> { intent -> emitClick(activity, intent) }
            activity.addOnNewIntentListener(listener)
            newIntentListeners[activity] = listener
        }

        override fun onActivityPostCreated(activity: Activity, savedInstanceState: Bundle?) {
            if (activity !is NacreActivity || savedInstanceState != null) return
            val intent = activity.intent ?: return
            if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
            if (intent.flags and Intent.FLAG_ACTIVITY_CLEAR_TASK != 0 && activity.referrer?.host == SYSTEM_UI) return
            emitClick(activity, intent)
        }

        override fun onActivityStarted(activity: Activity) {}
        override fun onActivityResumed(activity: Activity) {}
        override fun onActivityPaused(activity: Activity) {}
        override fun onActivityStopped(activity: Activity) {}
        override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) {}
        override fun onActivityDestroyed(activity: Activity) {
            val listener = newIntentListeners.remove(activity) ?: return
            (activity as? NacreActivity)?.removeOnNewIntentListener(listener)
        }
    }

    init {
        try {
            app.registerActivityLifecycleCallbacks(activityCallbacks)
            callbacksRegistered = true
        } catch (_: RuntimeException) {
            // Pure-JVM unit tests instantiate NativeBridge with a stub Application.
        }
    }

    fun areNotificationsEnabled(): Boolean = manager.areNotificationsEnabled()

    fun notificationChannelsJson(): String {
        val arr = JSONArray()
        for (c in manager.notificationChannels) arr.put(NotificationBridge.channelToJson(c))
        return arr.toString()
    }

    fun getNotificationChannelJson(id: String): String =
        manager.getNotificationChannel(id)?.let { NotificationBridge.channelToJson(it).toString() } ?: "null"

    fun createNotificationChannel(specJson: String) {
        val spec = NotificationBridge.parseChannelSpec(specJson)
        val c = NotificationChannel(spec.id, spec.name, spec.importance)
        c.description = spec.description
        c.setShowBadge(spec.showBadge)
        c.enableLights(spec.lightColor != null)
        if (spec.lightColor != null) c.lightColor = spec.lightColor
        c.enableVibration(spec.vibrationPattern != null)
        if (spec.vibrationPattern != null && spec.vibrationPattern.isNotEmpty()) {
            c.vibrationPattern = spec.vibrationPattern
        }
        if (spec.sound == null) {
            c.setSound(null, null)
        } else if (spec.sound != Settings.System.DEFAULT_NOTIFICATION_URI.toString()) {
            c.setSound(Uri.parse(spec.sound), Notification.AUDIO_ATTRIBUTES_DEFAULT)
        }
        manager.createNotificationChannel(c)
    }

    fun deleteNotificationChannel(id: String) {
        manager.deleteNotificationChannel(id)
    }

    fun activeNotificationsJson(): String {
        val list = JSONArray()
        for (n in manager.activeNotifications) {
            list.put(
                JSONObject()
                    .put("id", n.id)
                    .put("tag", n.tag ?: JSONObject.NULL)
                    .put("channelId", n.notification.channelId ?: JSONObject.NULL)
                    .put("postTime", n.postTime)
                    .put("data", NotificationBridge.dataValue(n.notification.extras.getString(DATA))),
            )
        }
        return list.toString()
    }

    fun notifyJson(id: Int, tag: String?, specJson: String, bitmaps: Array<Bitmap?>): String {
        if (Build.VERSION.SDK_INT >= 33) {
            @Suppress("DEPRECATION")
            val perms = app.packageManager.getPackageInfo(app.packageName, PackageManager.GET_PERMISSIONS).requestedPermissions
            if (perms == null || "android.permission.POST_NOTIFICATIONS" !in perms) {
                throw NacreTypeError("notify: android.permission.POST_NOTIFICATIONS must be declared in manifest on Android 13+")
            }
        }
        val spec = NotificationBridge.parseNotificationSpec(specJson)
        val channelId = spec.getString("channelId")
        if (manager.getNotificationChannel(channelId) == null) {
            return NotificationBridge.missingChannelError(channelId)
        }
        val b = buildNotification(spec, channelId, bitmaps)
        val data = optNullableString(spec, "data")
        b.setContentIntent(launchIntent(id, tag, "", data))
        b.setDeleteIntent(closeIntent(id, tag, data))
        actions(spec.optJSONArray("actions"), id, tag, data).forEach(b::addAction)
        manager.notify(tag, id, b.build())
        return "null"
    }

    fun cancel(id: Int, tag: String?) {
        manager.cancel(tag, id)
    }

    fun cancelAll() {
        manager.cancelAll()
    }

    private fun optNullableString(o: JSONObject, key: String): String? =
        if (!o.has(key) || o.isNull(key)) null else o.optString(key)

    private fun bitmapRef(o: JSONObject, key: String, bitmaps: Array<Bitmap?>): Bitmap? {
        if (!o.has(key) || o.isNull(key)) return null
        val index = o.optInt(key, -1)
        if (index < 0 || index >= bitmaps.size) {
            throw NacreTypeError("notify: expected a Bitmap for $key")
        }
        return bitmaps[index] ?: throw NacreTypeError("notify: expected a Bitmap for $key")
    }

    private fun buildNotification(spec: JSONObject, fallbackChannelId: String, bitmaps: Array<Bitmap?>): Notification.Builder {
        val channelId = optNullableString(spec, "channelId") ?: fallbackChannelId
        val b = Notification.Builder(app, channelId)
        val small = bitmapRef(spec, "smallIconIndex", bitmaps)
        if (small != null) b.setSmallIcon(Icon.createWithBitmap(small)) else b.setSmallIcon(appIcon())
        optNullableString(spec, "contentTitle")?.let { b.setContentTitle(it) }
        optNullableString(spec, "contentText")?.let { b.setContentText(it) }
        optNullableString(spec, "subText")?.let { b.setSubText(it) }
        bitmapRef(spec, "largeIconIndex", bitmaps)?.let { b.setLargeIcon(it) }
        b.setAutoCancel(spec.optBoolean("autoCancel", false))
        b.setOngoing(spec.optBoolean("ongoing", false))
        b.setOnlyAlertOnce(spec.optBoolean("onlyAlertOnce", false))
        if (spec.has("when") && !spec.isNull("when")) {
            b.setWhen(spec.getLong("when"))
        }
        b.setShowWhen(spec.optBoolean("showWhen", false))
        optNullableString(spec, "category")?.let { b.setCategory(it) }
        if (spec.has("color") && !spec.isNull("color")) {
            b.setColor(spec.getInt("color"))
        }
        if (spec.has("number") && !spec.isNull("number")) {
            b.setNumber(spec.getInt("number"))
        }
        val visName = optNullableString(spec, "visibility") ?: "private"
        b.setVisibility(NotificationBridge.visibilityCode(visName))
        spec.optJSONObject("publicVersion")?.let { pub ->
            b.setPublicVersion(buildNotification(pub, channelId, bitmaps).build())
        }
        if (spec.has("timeoutAfter") && !spec.isNull("timeoutAfter")) {
            b.setTimeoutAfter(spec.getLong("timeoutAfter"))
        }
        spec.optJSONObject("progress")?.let { p ->
            b.setProgress(p.getInt("max"), p.optInt("progress", 0), p.optBoolean("indeterminate", false))
        }
        spec.optJSONObject("style")?.let { st ->
            b.setStyle(buildStyle(st, bitmaps))
        }
        optNullableString(spec, "data")?.let { data ->
            b.addExtras(Bundle().apply { putString(DATA, data) })
        }
        return b
    }

    private fun buildStyle(st: JSONObject, bitmaps: Array<Bitmap?>): Notification.Style = when (st.optString("type")) {
        "bigText" -> Notification.BigTextStyle().apply {
            bigText(optNullableString(st, "bigText") ?: "")
            optNullableString(st, "bigContentTitle")?.let { setBigContentTitle(it) }
            optNullableString(st, "summaryText")?.let { setSummaryText(it) }
        }
        "bigPicture" -> Notification.BigPictureStyle().apply {
            bigPicture(bitmapRef(st, "bigPictureIndex", bitmaps))
            optNullableString(st, "bigContentTitle")?.let { setBigContentTitle(it) }
            optNullableString(st, "summaryText")?.let { setSummaryText(it) }
        }
        "inbox" -> Notification.InboxStyle().apply {
            val lines = st.optJSONArray("lines")
            if (lines != null) {
                for (i in 0 until lines.length()) addLine(lines.optString(i, ""))
            }
            optNullableString(st, "bigContentTitle")?.let { setBigContentTitle(it) }
            optNullableString(st, "summaryText")?.let { setSummaryText(it) }
        }
        else -> throw NacreTypeError("notify: unknown style '${st.optString("type")}'")
    }

    private fun actions(arr: JSONArray?, id: Int, tag: String?, data: String?): List<Notification.Action> {
        if (arr == null) return emptyList()
        return List(arr.length()) { i ->
            val a = arr.getJSONObject(i)
            val actionId = a.getString("id")
            val title = a.getString("title")
            Notification.Action.Builder(null as Icon?, title, launchIntent(id, tag, actionId, data)).build()
        }
    }

    private fun appIcon(): Icon {
        val res = app.applicationInfo.icon
        return Icon.createWithResource(app, if (res != 0) res else android.R.drawable.sym_def_app_icon)
    }

    private fun launchIntent(id: Int, tag: String?, action: String, data: String?): PendingIntent {
        val intent = app.packageManager.getLaunchIntentForPackage(app.packageName)
            ?: Intent().setPackage(app.packageName)
        intent.identifier = "nacre.notification.click/${tag ?: ""}/$id/$action"
        intent.putExtra(EXTRA_ID, id)
        intent.putExtra(EXTRA_TAG, tag)
        intent.putExtra(EXTRA_ACTION, action)
        intent.putExtra(EXTRA_DATA, data)
        return PendingIntent.getActivity(app, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    private fun closeIntent(id: Int, tag: String?, data: String?): PendingIntent {
        val intent = Intent(closeAction).setPackage(app.packageName)
        intent.identifier = "nacre.notification.close/${tag ?: ""}/$id"
        intent.putExtra(EXTRA_ID, id)
        intent.putExtra(EXTRA_TAG, tag)
        intent.putExtra(EXTRA_DATA, data)
        return PendingIntent.getBroadcast(app, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    private fun noticeJson(intent: Intent): JSONObject? {
        if (!intent.hasExtra(EXTRA_ID)) return null
        return JSONObject()
            .put("id", intent.getIntExtra(EXTRA_ID, 0))
            .put("tag", intent.getStringExtra(EXTRA_TAG) ?: JSONObject.NULL)
            .put("action", intent.getStringExtra(EXTRA_ACTION) ?: "")
            .put("data", NotificationBridge.dataValue(intent.getStringExtra(EXTRA_DATA)))
    }

    private fun emitClick(activity: Activity, intent: Intent) {
        val json = noticeJson(intent) ?: return
        emitter.json(activity, CLICK_EVENT, json.toString(), CLICK_CLASS)
    }

    fun subscribe(target: Any, type: String, on: Boolean): Boolean {
        val action = when {
            target is Application && type == "notificationclose" -> closeAction
            target is NotificationManager && type == "notificationsenabledchange" -> NotificationManager.ACTION_APP_BLOCK_STATE_CHANGED
            target is NotificationManager && type == "channelblockchange" -> NotificationManager.ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED
            else -> return false
        }
        if (!on) {
            receivers.remove(type)?.let { app.unregisterReceiver(it) }
            return true
        }
        if (receivers.containsKey(type)) return true
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                when (type) {
                    "notificationclose" -> noticeJson(intent)?.let {
                        emitter.json(target, type, it.toString(), "NotificationEvent")
                    }
                    "notificationsenabledchange" -> emitter.plain(target, type)
                    else -> {
                        val json = JSONObject()
                            .put("channelId", intent.getStringExtra(NotificationManager.EXTRA_NOTIFICATION_CHANNEL_ID) ?: "")
                            .put("isBlocked", intent.getBooleanExtra(NotificationManager.EXTRA_BLOCKED_STATE, false))
                        emitter.json(target, type, json.toString(), "ChannelBlockChangeEvent")
                    }
                }
            }
        }
        if (Build.VERSION.SDK_INT >= 33) {
            app.registerReceiver(receiver, IntentFilter(action), Context.RECEIVER_NOT_EXPORTED)
        } else {
            app.registerReceiver(receiver, IntentFilter(action))
        }
        receivers[type] = receiver
        return true
    }

    fun close() {
        if (callbacksRegistered) {
            try {
                app.unregisterActivityLifecycleCallbacks(activityCallbacks)
            } catch (_: RuntimeException) {
            }
            callbacksRegistered = false
        }
        for ((activity, listener) in newIntentListeners) {
            (activity as? NacreActivity)?.removeOnNewIntentListener(listener)
        }
        newIntentListeners.clear()
        for (receiver in receivers.values) {
            try {
                app.unregisterReceiver(receiver)
            } catch (_: RuntimeException) {
            }
        }
        receivers.clear()
    }

    companion object {
        private const val DATA = "nacre.notification.data"
        private const val EXTRA_ID = "nacre.notification.id"
        private const val EXTRA_TAG = "nacre.notification.tag"
        private const val EXTRA_ACTION = "nacre.notification.action"
        private const val EXTRA_DATA = "nacre.notification.data"
        private const val CLICK_EVENT = "@notificationclick"
        private const val CLICK_CLASS = "@NotificationNotice"
        private const val SYSTEM_UI = "com.android.systemui"
    }
}

internal object LocationBridge {
    const val QUALITY_HIGH_ACCURACY = 100
    const val QUALITY_BALANCED_POWER_ACCURACY = 102
    const val QUALITY_LOW_POWER = 104

    data class UpdateRequestSpec(
        val intervalMillis: Long,
        val minUpdateDistanceMeters: Float,
        val quality: Int,
        val minUpdateIntervalMillis: Long?,
        val maxUpdates: Int?,
        val durationMillis: Long?,
        val maxUpdateDelayMillis: Long,
    )

    fun qualityCode(name: String): Int = when (name) {
        "highAccuracy" -> QUALITY_HIGH_ACCURACY
        "balancedPowerAccuracy" -> QUALITY_BALANCED_POWER_ACCURACY
        "lowPower" -> QUALITY_LOW_POWER
        else -> throw NacreTypeError("locationQuality: invalid value '$name'")
    }

    fun parseUpdateRequest(json: String): UpdateRequestSpec {
        val o = try {
            JSONObject(json)
        } catch (e: Exception) {
            throw NacreTypeError("requestLocationUpdates: invalid JSON request")
        }
        if (!o.has("interval") || o.isNull("interval")) {
            throw NacreTypeError("requestLocationUpdates: interval is required")
        }
        val interval = o.getLong("interval")
        if (interval < 0L) throw NacreTypeError("requestLocationUpdates: interval must be >= 0")
        val distance = (o.optDouble("minUpdateDistance", 0.0)).toFloat()
        if (distance < 0f) throw NacreTypeError("requestLocationUpdates: minUpdateDistance must be >= 0")
        val qualityName = if (o.isNull("quality") || !o.has("quality")) {
            "balancedPowerAccuracy"
        } else {
            o.getString("quality")
        }
        val quality = qualityCode(qualityName)
        val minUpdateInterval = if (!o.has("minUpdateInterval") || o.isNull("minUpdateInterval")) null else o.getLong("minUpdateInterval")
        val maxUpdates = if (!o.has("maxUpdates") || o.isNull("maxUpdates")) null else o.getInt("maxUpdates")
        val duration = if (!o.has("duration") || o.isNull("duration")) null else o.getLong("duration")
        val maxUpdateDelay = if (!o.has("maxUpdateDelay") || o.isNull("maxUpdateDelay")) 0L else o.getLong("maxUpdateDelay")
        return UpdateRequestSpec(
            intervalMillis = interval,
            minUpdateDistanceMeters = distance,
            quality = quality,
            minUpdateIntervalMillis = minUpdateInterval,
            maxUpdates = maxUpdates,
            durationMillis = duration,
            maxUpdateDelayMillis = maxUpdateDelay,
        )
    }

    fun monotonicMs(
        locationElapsedRealtimeNanos: Long,
        nowNanoTime: Long,
        nowElapsedRealtimeNanos: Long,
    ): Double = (nowNanoTime - (nowElapsedRealtimeNanos - locationElapsedRealtimeNanos)) / 1e6

    fun permissionDeniedError(method: String, e: Throwable): String {
        val error = JSONObject()
            .put("name", "NotAllowedError")
            .put("message", "$method: this App does not have the location permission it needs")
            .put("exception", e.javaClass.simpleName)
            .put("detail", e.message ?: "")
        return JSONObject().put("@error", error).toString()
    }
}

internal class LocationServices(
    private val app: Application,
    private val settle: Settle,
    private val emitter: NativeBridge.Emitter,
) {
    val manager: LocationManager by lazy {
        app.getSystemService(LocationManager::class.java)
    }

    private inner class Current(val callId: Int) {
        val signal = CancellationSignal()
        private var settled = false

        fun answer(json: String) {
            if (settled) return
            settled = true
            settle.json(callId, json)
        }

        fun cancel() {
            signal.cancel()
            answer("null")
        }
    }

    private inner class Updates(private val provider: String) : LocationListener {
        override fun onLocationChanged(location: Location) {
            emit(listOf(location))
        }

        override fun onLocationChanged(locations: MutableList<Location>) {
            emit(locations)
        }

        private fun emit(locations: List<Location>) {
            val list = JSONArray()
            for (l in locations) list.put(locationToJson(l))
            val json = JSONObject().put("provider", provider).put("locations", list)
            emitter.json(manager, CHANGE_EVENT, json.toString(), CHANGE_CLASS)
        }
    }

    private val currents = HashMap<Int, Current>()
    private val updates = HashMap<String, Updates>()
    private val receivers = HashMap<String, BroadcastReceiver>()

    private fun requireKnownProvider(provider: String, where: String): String {
        if (provider.isEmpty()) throw NacreTypeError("$where: the provider name is empty")
        if (provider !in manager.allProviders) {
            throw NacreTypeError("$where: there is no provider named \"$provider\"")
        }
        return provider
    }

    fun monotonicNowMs(): Double = System.nanoTime() / 1e6

    fun providersJson(enabledOnly: Boolean): String {
        val all = manager.allProviders
        return JSONArray(if (enabledOnly) all.filter { manager.isProviderEnabled(it) } else all).toString()
    }

    fun getLastKnownLocationJson(provider: String): String {
        val p = requireKnownProvider(provider, "getLastKnownLocation")
        return try {
            manager.getLastKnownLocation(p)?.let { locationToJson(it).toString() } ?: "null"
        } catch (e: SecurityException) {
            LocationBridge.permissionDeniedError("getLastKnownLocation", e)
        }
    }

    fun getCurrentLocation(provider: String, qualityName: String?, durationMillis: Long, token: Int, callId: Int) {
        try {
            val p = requireKnownProvider(provider, "getCurrentLocation")
            val request = if (Build.VERSION.SDK_INT >= 31) {
                val builder = LocationRequest.Builder(0)
                if (!qualityName.isNullOrEmpty()) builder.setQuality(LocationBridge.qualityCode(qualityName))
                if (durationMillis > 0L) builder.setDurationMillis(durationMillis)
                builder.build()
            } else {
                null
            }
            val current = Current(callId)
            currents[token] = current
            val consumer = JavaConsumer<Location?> { location ->
                currents.remove(token)
                current.answer(location?.let { locationToJson(it).toString() } ?: "null")
            }
            try {
                if (Build.VERSION.SDK_INT >= 31) {
                    manager.getCurrentLocation(p, request!!, current.signal, app.mainExecutor, consumer)
                } else {
                    manager.getCurrentLocation(p, current.signal, app.mainExecutor, consumer)
                }
            } catch (e: SecurityException) {
                currents.remove(token)
                current.answer(LocationBridge.permissionDeniedError("getCurrentLocation", e))
            }
        } catch (e: NacreTypeError) {
            settle.reject(callId, "TypeError", e.message ?: "")
        }
    }

    fun cancelCurrentLocation(token: Int) {
        currents.remove(token)?.cancel()
    }

    fun requestLocationUpdatesJson(provider: String, requestJson: String): String {
        val p = requireKnownProvider(provider, "requestLocationUpdates")
        val spec = LocationBridge.parseUpdateRequest(requestJson)
        val listener = updates[p] ?: Updates(p)
        return try {
            if (Build.VERSION.SDK_INT >= 31) {
                val builder = LocationRequest.Builder(spec.intervalMillis)
                    .setMinUpdateDistanceMeters(spec.minUpdateDistanceMeters)
                    .setQuality(spec.quality)
                    .setMaxUpdateDelayMillis(spec.maxUpdateDelayMillis)
                spec.minUpdateIntervalMillis?.let { builder.setMinUpdateIntervalMillis(it) }
                spec.maxUpdates?.let { builder.setMaxUpdates(it) }
                spec.durationMillis?.let { builder.setDurationMillis(it) }
                manager.requestLocationUpdates(p, builder.build(), app.mainExecutor, listener)
            } else {
                manager.requestLocationUpdates(p, spec.intervalMillis, spec.minUpdateDistanceMeters, app.mainExecutor, listener)
            }
            updates[p] = listener
            "null"
        } catch (e: SecurityException) {
            LocationBridge.permissionDeniedError("requestLocationUpdates", e)
        }
    }

    fun removeUpdates(provider: String) {
        updates.remove(provider)?.let { manager.removeUpdates(it) }
    }

    fun locationToJson(l: Location): JSONObject {
        val o = JSONObject()
            .put("provider", l.provider ?: JSONObject.NULL)
            .put("latitude", l.latitude)
            .put("longitude", l.longitude)
            .put("time", l.time)
        if (l.elapsedRealtimeNanos != 0L) {
            o.put(
                "elapsedRealtime",
                LocationBridge.monotonicMs(
                    l.elapsedRealtimeNanos,
                    System.nanoTime(),
                    SystemClock.elapsedRealtimeNanos(),
                ),
            )
        }
        if (l.hasAltitude()) o.put("altitude", l.altitude)
        if (l.hasAccuracy()) o.put("accuracy", l.accuracy.toDouble())
        if (l.hasVerticalAccuracy()) o.put("verticalAccuracy", l.verticalAccuracyMeters.toDouble())
        if (l.hasBearing()) o.put("bearing", l.bearing.toDouble())
        if (l.hasBearingAccuracy()) o.put("bearingAccuracy", l.bearingAccuracyDegrees.toDouble())
        if (l.hasSpeed()) o.put("speed", l.speed.toDouble())
        if (l.hasSpeedAccuracy()) o.put("speedAccuracy", l.speedAccuracyMetersPerSecond.toDouble())
        if (l.hasElapsedRealtimeUncertaintyNanos()) {
            o.put("elapsedRealtimeUncertainty", l.elapsedRealtimeUncertaintyNanos / 1e6)
        }
        if (Build.VERSION.SDK_INT >= 34) {
            if (l.hasMslAltitude()) o.put("mslAltitude", l.mslAltitudeMeters)
            if (l.hasMslAltitudeAccuracy()) o.put("mslAltitudeAccuracy", l.mslAltitudeAccuracyMeters.toDouble())
        }
        @Suppress("DEPRECATION")
        o.put("isMock", if (Build.VERSION.SDK_INT >= 31) l.isMock else l.isFromMockProvider)
        return o
    }

    fun subscribe(type: String, on: Boolean): Boolean {
        val action = when (type) {
            "locationenabledchange" -> LocationManager.MODE_CHANGED_ACTION
            "providerschange" -> LocationManager.PROVIDERS_CHANGED_ACTION
            else -> return false
        }
        if (!on) {
            receivers.remove(type)?.let { app.unregisterReceiver(it) }
            return true
        }
        if (receivers.containsKey(type)) return true
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context, intent: Intent) {
                emitter.plain(manager, type)
            }
        }
        if (Build.VERSION.SDK_INT >= 33) {
            app.registerReceiver(receiver, IntentFilter(action), Context.RECEIVER_NOT_EXPORTED)
        } else {
            app.registerReceiver(receiver, IntentFilter(action))
        }
        receivers[type] = receiver
        return true
    }

    fun close() {
        for (listener in updates.values) {
            try {
                manager.removeUpdates(listener)
            } catch (_: RuntimeException) {
            }
        }
        updates.clear()
        for (current in currents.values.toList()) current.cancel()
        currents.clear()
        for (receiver in receivers.values) {
            try {
                app.unregisterReceiver(receiver)
            } catch (_: RuntimeException) {
            }
        }
        receivers.clear()
    }

    companion object {
        private const val CHANGE_EVENT = "@locationchange"
        private const val CHANGE_CLASS = "@LocationNotice"
    }
}
