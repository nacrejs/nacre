package nacre.runtime

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.nio.file.Files

class ContentAndShareBridgeTest {

    @Test
    fun receiveContentSourceAndMimeTypesValidateInputs() {
        assertEquals(0, ReceiveContentBridge.sourceCode("app"))
        assertEquals(1, ReceiveContentBridge.sourceCode("clipboard"))
        assertEquals(2, ReceiveContentBridge.sourceCode("inputMethod"))
        assertEquals(3, ReceiveContentBridge.sourceCode("dragAndDrop"))
        assertEquals("processText", ReceiveContentBridge.sourceName(5))

        var threwSrc = false
        try {
            ReceiveContentBridge.sourceCode("bluetooth")
        } catch (_: NacreTypeError) {
            threwSrc = true
        }
        assertTrue(threwSrc)

        var threwEmpty = false
        try {
            ReceiveContentBridge.validateMimeTypes(listOf("image/png", ""))
        } catch (_: NacreTypeError) {
            threwEmpty = true
        }
        assertTrue(threwEmpty)

        val wildcard = ReceiveContentBridge.validateMimeTypes(listOf("*/*"))
        assertTrue(wildcard.hasWildcardWarning)

        val valid = ReceiveContentBridge.validateMimeTypes(listOf("image/png", "text/plain"))
        assertFalse(valid.hasWildcardWarning)
        assertEquals(listOf("image/png", "text/plain"), valid.types)
    }

    @Test
    fun shareBridgeParsesOptionsMimeTypesAndSandboxPaths() {
        assertEquals("image/png", ShareBridge.commonMimeType(listOf("image/png", "image/png")))
        assertEquals("image/*", ShareBridge.commonMimeType(listOf("image/png", "image/jpeg")))
        assertEquals("*/*", ShareBridge.commonMimeType(listOf("image/png", "text/plain")))
        assertEquals("text/plain", ShareBridge.commonMimeType(emptyList()))

        val req = ShareBridge.parseOptionsJson(
            """{"text":"hello","url":"https://example.com","files":["/data/a.txt",{"path":"/data/b.png","mimeType":"image/png","name":"pic.png"}]}""",
            "share",
        )
        assertTrue(req.hasContent)
        assertEquals("hello", req.text)
        assertEquals("https://example.com", req.url)
        assertEquals(2, req.files.size)
        assertEquals("/data/a.txt", req.files[0].path)
        assertNull(req.files[0].mimeType)
        assertEquals("image/png", req.files[1].mimeType)
        assertEquals("pic.png", req.files[1].name)

        val emptyReq = ShareBridge.parseOptionsJson("""{}""", "canShare")
        assertFalse(emptyReq.hasContent)

        val tmpRoot = Files.createTempDirectory("nacre_share_root").toFile().canonicalFile
        val outside = Files.createTempFile("nacre_outside", ".txt").toFile().canonicalFile
        try {
            val insideFile = File(tmpRoot, "doc.txt").apply { writeText("hi") }
            val insideDir = File(tmpRoot, "sub").apply { mkdirs() }
            val resolved = ShareBridge.resolveShareableFile(insideFile.path, listOf(tmpRoot))
            assertEquals(insideFile.canonicalFile, resolved)

            var outsideErr = ""
            try {
                ShareBridge.resolveShareableFile(outside.path, listOf(tmpRoot))
            } catch (e: ShareBridge.ShareError) {
                outsideErr = e.domName
            }
            assertEquals("InvalidAccessError", outsideErr)

            var missingErr = ""
            try {
                ShareBridge.resolveShareableFile(File(tmpRoot, "missing.txt").path, listOf(tmpRoot))
            } catch (e: ShareBridge.ShareError) {
                missingErr = e.domName
            }
            assertEquals("NotFoundError", missingErr)

            var dirErr = ""
            try {
                ShareBridge.resolveShareableFile(insideDir.path, listOf(tmpRoot))
            } catch (e: ShareBridge.ShareError) {
                dirErr = e.domName
            }
            assertEquals("InvalidAccessError", dirErr)
        } finally {
            tmpRoot.deleteRecursively()
            outside.delete()
        }
    }
}
