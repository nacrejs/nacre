package nacre.runtime

import android.app.Notification
import android.app.NotificationManager
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class NotificationAndLocationBridgeTest {

    @Test
    fun notificationImportanceMappingMatchesAndroidConstantsAndRejectsInvalid() {
        assertEquals(NotificationManager.IMPORTANCE_NONE, NotificationBridge.importanceCode("none"))
        assertEquals(NotificationManager.IMPORTANCE_MIN, NotificationBridge.importanceCode("min"))
        assertEquals(NotificationManager.IMPORTANCE_LOW, NotificationBridge.importanceCode("low"))
        assertEquals(NotificationManager.IMPORTANCE_DEFAULT, NotificationBridge.importanceCode("default"))
        assertEquals(NotificationManager.IMPORTANCE_HIGH, NotificationBridge.importanceCode("high"))

        assertEquals("none", NotificationBridge.importanceName(NotificationManager.IMPORTANCE_NONE))
        assertEquals("default", NotificationBridge.importanceName(NotificationManager.IMPORTANCE_DEFAULT))
        assertEquals("high", NotificationBridge.importanceName(NotificationManager.IMPORTANCE_HIGH))

        assertThrows(NacreTypeError::class.java) {
            NotificationBridge.importanceCode("urgent")
        }
    }

    @Test
    fun notificationVisibilityMappingMatchesAndroidConstantsAndRejectsInvalid() {
        assertEquals(Notification.VISIBILITY_SECRET, NotificationBridge.visibilityCode("secret"))
        assertEquals(Notification.VISIBILITY_PRIVATE, NotificationBridge.visibilityCode("private"))
        assertEquals(Notification.VISIBILITY_PUBLIC, NotificationBridge.visibilityCode("public"))

        assertEquals("secret", NotificationBridge.visibilityName(Notification.VISIBILITY_SECRET))
        assertEquals("private", NotificationBridge.visibilityName(Notification.VISIBILITY_PRIVATE))
        assertEquals("public", NotificationBridge.visibilityName(Notification.VISIBILITY_PUBLIC))

        assertThrows(NacreTypeError::class.java) {
            NotificationBridge.visibilityCode("internal")
        }
    }

    @Test
    fun channelSpecParsingValidatesRequiredFieldsLightsAndVibration() {
        val raw = JSONObject()
            .put("id", "orders")
            .put("name", "Orders")
            .put("importance", "high")
            .put("description", "Order updates")
            .put("showBadge", false)
            .put("lightColor", -0x10000)
            .put("vibrationPattern", JSONArray().put(0).put(120).put(60))
            .put("sound", JSONObject.NULL)
            .toString()

        val spec = NotificationBridge.parseChannelSpec(raw)
        assertEquals("orders", spec.id)
        assertEquals("Orders", spec.name)
        assertEquals(NotificationManager.IMPORTANCE_HIGH, spec.importance)
        assertEquals("Order updates", spec.description)
        assertFalse(spec.showBadge)
        assertEquals(-0x10000, spec.lightColor)
        assertEquals(listOf(0L, 120L, 60L), spec.vibrationPattern?.toList())
        assertNull(spec.sound)

        assertThrows(NacreTypeError::class.java) {
            NotificationBridge.parseChannelSpec(JSONObject().put("name", "Missing Id").toString())
        }
        assertThrows(NacreTypeError::class.java) {
            NotificationBridge.parseChannelSpec(
                JSONObject()
                    .put("id", "a")
                    .put("name", "b")
                    .put("importance", "high")
                    .put("vibrationPattern", JSONArray().put(-5))
                    .toString(),
            )
        }
    }

    @Test
    fun notificationSpecParsingChecksChannelIdActionsAndMissingChannelError() {
        val json = JSONObject()
            .put("channelId", "orders")
            .put("contentTitle", "Shipped")
            .put("visibility", "public")
            .put("actions", JSONArray().put(JSONObject().put("id", "open").put("title", "Open")))
            .toString()

        val spec = NotificationBridge.parseNotificationSpec(json)
        assertEquals("orders", spec.optString("channelId"))
        assertEquals("public", spec.optString("visibility"))

        val err = JSONObject(NotificationBridge.missingChannelError("missing"))
            .getJSONObject("@error")
        assertEquals("NotFoundError", err.getString("name"))
        assertTrue(err.getString("message").contains("missing"))
        assertTrue(err.isNull("exception"))

        assertThrows(NacreTypeError::class.java) {
            NotificationBridge.parseNotificationSpec(JSONObject().toString())
        }
        assertThrows(NacreTypeError::class.java) {
            val tooMany = JSONArray()
            repeat(4) { i -> tooMany.put(JSONObject().put("id", "a$i").put("title", "A$i")) }
            NotificationBridge.parseNotificationSpec(
                JSONObject().put("channelId", "orders").put("actions", tooMany).toString(),
            )
        }
    }

    @Test
    fun locationQualityMappingAndRequestParsingValidateInputs() {
        assertEquals(100, LocationBridge.qualityCode("highAccuracy"))
        assertEquals(102, LocationBridge.qualityCode("balancedPowerAccuracy"))
        assertEquals(104, LocationBridge.qualityCode("lowPower"))
        assertThrows(NacreTypeError::class.java) { LocationBridge.qualityCode("best") }

        val req = LocationBridge.parseUpdateRequest(
            JSONObject()
                .put("interval", 1000)
                .put("minUpdateDistance", 5.5)
                .put("quality", "highAccuracy")
                .put("minUpdateInterval", 250)
                .put("maxUpdates", 3)
                .put("duration", 10000)
                .put("maxUpdateDelay", 2000)
                .toString(),
        )
        assertEquals(1000L, req.intervalMillis)
        assertEquals(5.5f, req.minUpdateDistanceMeters, 1e-5f)
        assertEquals(100, req.quality)
        assertEquals(250L, req.minUpdateIntervalMillis)
        assertEquals(3, req.maxUpdates)
        assertEquals(10000L, req.durationMillis)
        assertEquals(2000L, req.maxUpdateDelayMillis)

        assertThrows(NacreTypeError::class.java) {
            LocationBridge.parseUpdateRequest(JSONObject().put("interval", -1).toString())
        }
    }

    @Test
    fun locationMonotonicConversionAndNotAllowedErrorPreserveExactMath() {
        val ms = LocationBridge.monotonicMs(
            locationElapsedRealtimeNanos = 5_000_000_000L,
            nowNanoTime = 20_000_000_000L,
            nowElapsedRealtimeNanos = 8_000_000_000L,
        )
        assertEquals(17_000.0, ms, 1e-6)

        val err = JSONObject(LocationBridge.permissionDeniedError("getCurrentLocation", SecurityException("denied")))
            .getJSONObject("@error")
        assertEquals("NotAllowedError", err.getString("name"))
        assertEquals("SecurityException", err.getString("exception"))
        assertEquals("denied", err.getString("detail"))
    }
}
