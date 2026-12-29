package nacre.runtime

import android.content.Intent
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import org.json.JSONObject
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.io.FileNotFoundException
import java.nio.file.Files

class MediaBridgeTest {

    @Test
    fun mediaTypeAndDefaultTabMappingsMatchAndroidXContracts() {
        assertEquals(PickVisualMedia.ImageAndVideo, MediaBridge.mediaType("imageAndVideo"))
        assertEquals(PickVisualMedia.ImageOnly, MediaBridge.mediaType("imageOnly"))
        assertEquals(PickVisualMedia.VideoOnly, MediaBridge.mediaType("videoOnly"))
        assertThrows(NacreTypeError::class.java) { MediaBridge.mediaType("audioOnly") }

        assertEquals(PickVisualMedia.DefaultTab.PhotosTab, MediaBridge.defaultTab("photos"))
        assertEquals(PickVisualMedia.DefaultTab.AlbumsTab, MediaBridge.defaultTab("albums"))
        assertThrows(NacreTypeError::class.java) { MediaBridge.defaultTab("recent") }
    }

    @Test
    fun grantFlagsEncodeReadWriteAndRejectBothFalse() {
        assertEquals(Intent.FLAG_GRANT_READ_URI_PERMISSION, MediaBridge.grantFlags(read = true, write = false))
        assertEquals(Intent.FLAG_GRANT_WRITE_URI_PERMISSION, MediaBridge.grantFlags(read = false, write = true))
        assertEquals(
            Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION,
            MediaBridge.grantFlags(read = true, write = true),
        )
        assertThrows(NacreTypeError::class.java) { MediaBridge.grantFlags(read = false, write = false) }
    }

    @Test
    fun contentValuesParsingHandlesPrimitivesBytesAndRejectsInvalidColumns() {
        val raw = JSONObject()
            .put("_display_name", "photo.png")
            .put("is_pending", 1)
            .put("ratio", 1.5)
            .put("flag", true)
            .put("empty", JSONObject.NULL)
            .put("xmp", JSONObject().put("@bytes", "AQID"))
            .toString()

        val entries = MediaBridge.parseContentEntries(raw, "insert").associateBy { it.key }
        assertEquals("photo.png", entries["_display_name"]?.value)
        assertEquals(1L, entries["is_pending"]?.value)
        assertEquals(1.5, entries["ratio"]?.value as Double, 1e-9)
        assertEquals(true, entries["flag"]?.value)
        assertNull(entries["empty"]?.value)
        assertArrayEquals(byteArrayOf(1, 2, 3), entries["xmp"]?.value as ByteArray)

        assertThrows(NacreTypeError::class.java) {
            MediaBridge.parseContentEntries(JSONObject().put("", "bad").toString(), "insert")
        }
        assertThrows(NacreTypeError::class.java) {
            MediaBridge.parseContentEntries(JSONObject().put("bad", JSONObject().put("nested", 1)).toString(), "insert")
        }
    }

    @Test
    fun mediaErrorPayloadMapsExceptionsToExpectedDomExceptionNames() {
        val sec = JSONObject(MediaBridge.failureJson("update", "content://x", SecurityException("denied"))).getJSONObject("@error")
        assertEquals("NotAllowedError", sec.getString("name"))
        assertEquals("SecurityException", sec.getString("exception"))

        val fnf = JSONObject(MediaBridge.failureJson("write", "content://x", FileNotFoundException("missing"))).getJSONObject("@error")
        assertEquals("NotFoundError", fnf.getString("name"))

        val enospc = JSONObject(MediaBridge.failureJson("write", "content://x", RuntimeException("No space left on device (ENOSPC)"))).getJSONObject("@error")
        assertEquals("QuotaExceededError", enospc.getString("name"))
    }

    @Test
    fun validateCapturePathChecksShareableRootsAndParentDirectories() {
        val tmpRoot = Files.createTempDirectory("nacre-media-test").toFile().canonicalFile
        try {
            val cache = File(tmpRoot, "cache").apply { mkdirs() }
            val ok = MediaBridge.validateCapturePath(File(cache, "shot.jpg").path, listOf(cache))
            assertEquals(File(cache, "shot.jpg").canonicalFile, ok)

            val outside = assertThrows(MediaBridge.CaptureError::class.java) {
                MediaBridge.validateCapturePath("/data/local/tmp/shot.jpg", listOf(cache))
            }
            assertEquals("InvalidAccessError", outside.errorName)

            val missingParent = assertThrows(MediaBridge.CaptureError::class.java) {
                MediaBridge.validateCapturePath(File(cache, "missing-dir/shot.jpg").path, listOf(cache))
            }
            assertEquals("NotFoundError", missingParent.errorName)

            val subDir = File(cache, "sub").apply { mkdirs() }
            val dirTarget = assertThrows(MediaBridge.CaptureError::class.java) {
                MediaBridge.validateCapturePath(subDir.path, listOf(cache))
            }
            assertEquals("InvalidAccessError", dirTarget.errorName)
            assertTrue(dirTarget.message?.contains("directory") == true)
        } finally {
            tmpRoot.deleteRecursively()
        }
    }
}
