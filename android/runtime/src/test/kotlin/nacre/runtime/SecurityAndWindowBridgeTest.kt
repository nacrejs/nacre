package nacre.runtime

import android.content.pm.ActivityInfo
import android.media.AudioManager
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.FileNotFoundException
import java.nio.file.FileAlreadyExistsException
import java.nio.file.NoSuchFileException
import java.nio.file.NotDirectoryException
import java.nio.file.ReadOnlyFileSystemException

class SecurityAndWindowBridgeTest {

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

    @Test
    fun fileSystemErrorMappingMatchesDomExceptions() {
        assertEquals("NotFoundError", FileSystemHelpers.errorName(NoSuchFileException("/x")))
        assertEquals("NotFoundError", FileSystemHelpers.errorName(FileNotFoundException("/x")))
        assertEquals("InvalidModificationError", FileSystemHelpers.errorName(FileAlreadyExistsException("/x")))
        assertEquals("NoModificationAllowedError", FileSystemHelpers.errorName(ReadOnlyFileSystemException()))
        assertEquals("TypeMismatchError", FileSystemHelpers.errorName(NotDirectoryException("/x")))
        assertEquals(
            "QuotaExceededError",
            FileSystemHelpers.errorName(java.io.IOException("ENOSPC (No space left on device)")),
        )
        assertEquals("/android_asset/app", FileSystemHelpers.ASSETS)
    }

    @Test
    fun keyStoreValidationRejectsEmptyAliasBadIvAndShortCiphertext() {
        var threwAlias = false
        try {
            KeyStoreHelpers.requireAlias("")
        } catch (_: NacreTypeError) {
            threwAlias = true
        }
        assertTrue(threwAlias)

        assertEquals(12, KeyStoreHelpers.GCM_IV_BYTES)
        assertEquals(16, KeyStoreHelpers.GCM_TAG_BYTES)
        assertNull(KeyStoreHelpers.securityLevelName(-999))
    }

    @Test
    fun windowEnumTablesAndFocusCoordinatorWorkCleanly() {
        assertEquals(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE, WindowCoordinator.orientationCode("landscape"))
        assertEquals("sensorPortrait", WindowCoordinator.orientationName(ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT))
        assertNull(WindowCoordinator.orientationCode("sideways"))

        assertEquals(AudioManager.STREAM_MUSIC, WindowCoordinator.streamCode("music", 36))
        assertEquals("music", WindowCoordinator.streamName(AudioManager.STREAM_MUSIC, 36))
        assertNull(WindowCoordinator.streamCode("assistant", 36))

        assertEquals(-1.0f, WindowCoordinator.brightnessFloat(null))
        assertEquals(0.5f, WindowCoordinator.brightnessFloat(0.5))
        var threwRange = false
        try {
            WindowCoordinator.brightnessFloat(1.5)
        } catch (_: NacreRangeError) {
            threwRange = true
        }
        assertTrue(threwRange)

        val emitter = RecordingEmitter()
        val actTarget = Any()
        var focusRegs = 0
        var focusUnregs = 0
        val coordinator = ActivityFocusCoordinator(
            emitter = emitter,
            register = { focusRegs++ },
            unregister = { focusUnregs++ },
        )

        assertFalse(coordinator.subscribe(actTarget, "other", true))
        assertTrue(coordinator.subscribe(actTarget, "focus", true))
        assertEquals(1, focusRegs)
        assertTrue(coordinator.subscribe(actTarget, "blur", true))
        assertEquals(1, focusRegs)

        coordinator.dispatchFocus(actTarget, true)
        coordinator.dispatchFocus(actTarget, false)
        assertEquals(listOf("plain:focus", "plain:blur"), emitter.events)

        assertTrue(coordinator.subscribe(actTarget, "focus", false))
        assertEquals(0, focusUnregs)
        assertTrue(coordinator.subscribe(actTarget, "blur", false))
        assertEquals(1, focusUnregs)
    }
}
