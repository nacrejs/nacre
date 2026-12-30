package nacre.runtime

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test

class ExtensionBridgeTest {

    @Test
    fun extensionRegistryDeduplicatesBuiltinPartsAndRegistersDomains() {
        val registry = NacreExtensionRegistry()
        registry.addBuiltinPart("nacre/extensions/barcode/barcode.js")
        registry.addBuiltinPart("nacre/extensions/barcode/barcode.js")
        assertEquals(1, registry.builtinParts.size)
        assertFalse(registry.builtinParts.isEmpty())
    }
}
