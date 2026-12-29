// Dedicated FileProvider subclass for Nacre runtime sharing so it does not collide with host
// or third-party FileProviders during Android Manifest Merger.
package nacre.runtime

import android.app.Application
import android.net.Uri
import androidx.core.content.FileProvider
import java.io.File
import java.io.IOException

class ShareFileProvider : FileProvider() {
    internal companion object {
        fun shareableRoots(app: Application): List<File> = listOfNotNull(
            app.filesDir,
            app.cacheDir,
            app.getExternalFilesDir(null),
            app.externalCacheDir,
        ).mapNotNull { dir ->
            try {
                dir.canonicalFile
            } catch (_: IOException) {
                null
            }
        }

        fun isInShareableRoots(canonical: File, roots: List<File>): Boolean {
            val canonicalPath = canonical.path
            return roots.any { root -> canonicalPath.startsWith("${root.path}${File.separator}") }
        }

        fun contentUri(app: Application, file: File, displayName: String? = null): Uri {
            val authority = "${app.packageName}.nacre.fileprovider"
            return if (displayName != null) {
                getUriForFile(app, authority, file, displayName)
            } else {
                getUriForFile(app, authority, file)
            }
        }
    }
}
