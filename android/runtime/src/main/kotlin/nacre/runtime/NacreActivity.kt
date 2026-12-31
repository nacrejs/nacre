// Base class for activities handed to JS. The runtime only hands this class and its subclasses to
// JS (sends activitycreate when created, adds them to application.activities); other activities
// (later, third-party SDKs' own payment or sign-in screens) are not handed over, and JS cannot
// change their content.
//
// Inherits AndroidX's ComponentActivity: result callbacks for permissions and image picking, and
// the back key callback on Android 11 and 12, only exist in the AndroidX version (it carries no
// styling; AppCompatActivity does). Nothing is written in it: what the activity does is decided
// entirely by JS. Override points to be preset on activities later (orientation, status bar and the
// like) go here.
package nacre.runtime

import androidx.activity.ComponentActivity

open class NacreActivity : ComponentActivity() {
    @Suppress("OVERRIDE_DEPRECATION")
    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<String>,
        grantResults: IntArray,
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        PermissionResultHub.dispatchActive(
            this,
            requestCode,
            permissions,
            grantResults,
        )
    }
}
