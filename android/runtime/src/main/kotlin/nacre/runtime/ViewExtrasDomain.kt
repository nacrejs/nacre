// More on View, ImageView, Drawable and Typeface: layout and text direction, filtering touches when
// another window covers the view, content sensitivity (Android 15 and later), clicking while
// disabled (Android 12 and later), system gesture exclusion, clip bounds, sound effects;
// ImageView's baseline; Drawable's color filter; auto-mirroring; BitmapDrawable's gravity and
// anti-aliasing; RippleDrawable's effect color (Android 12 and later); Typeface.createFromFile. The
// JS side is in builtin/parts/50-view-extras.js.
//
// Views and BitmapDrawable / RippleDrawable keep their state in JS: this side is only told what to
// set (no reads). AnimatedImageDrawable has only its one decoded object, so its isAutoMirrored is
// read here too. JS has already checked types, names and ranges on the spot; this side only
// validates. Lengths arrive in pixels, rectangles as pixel edges [left, top, right, bottom], colors
// as unsigned ARGB integers.
package nacre.runtime

import android.content.res.ColorStateList
import android.graphics.PorterDuffColorFilter
import android.graphics.Rect
import android.graphics.Typeface
import android.graphics.drawable.AnimatedImageDrawable
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.view.SoundEffectConstants
import android.view.View
import android.widget.ImageView

internal class ViewExtrasDomain(host: DomainHost) : Domain(host) {

    // Registered again here (same JS class names) so that NativeBridge also asks this domain about
    // these classes' members. Drawable covers each place of an animated image as well
    override val classes: Map<Class<*>, String> = mapOf(
        View::class.java to "View",
        ImageView::class.java to "ImageView",
        Drawable::class.java to "Drawable",
        BitmapDrawable::class.java to "BitmapDrawable",
        RippleDrawable::class.java to "RippleDrawable",
        AnimatedImageDrawable::class.java to "AnimatedImageDrawable",
        Typeface::class.java to "Typeface",
    )

    // ---- Enums ----

    private val layoutDirections = EnumTable(
        "ltr" to View.LAYOUT_DIRECTION_LTR,
        "rtl" to View.LAYOUT_DIRECTION_RTL,
        "inherit" to View.LAYOUT_DIRECTION_INHERIT,
        "locale" to View.LAYOUT_DIRECTION_LOCALE,
    )
    private val textDirections = EnumTable(
        "inherit" to View.TEXT_DIRECTION_INHERIT,
        "firstStrong" to View.TEXT_DIRECTION_FIRST_STRONG,
        "anyRtl" to View.TEXT_DIRECTION_ANY_RTL,
        "ltr" to View.TEXT_DIRECTION_LTR,
        "rtl" to View.TEXT_DIRECTION_RTL,
        "locale" to View.TEXT_DIRECTION_LOCALE,
        "firstStrongLtr" to View.TEXT_DIRECTION_FIRST_STRONG_LTR,
        "firstStrongRtl" to View.TEXT_DIRECTION_FIRST_STRONG_RTL,
    )
    // View.CONTENT_SENSITIVITY_* (Android 15 and later)
    private val contentSensitivities = EnumTable(
        "auto" to View.CONTENT_SENSITIVITY_AUTO,
        "sensitive" to View.CONTENT_SENSITIVITY_SENSITIVE,
        "notSensitive" to View.CONTENT_SENSITIVITY_NOT_SENSITIVE,
    )
    // SoundEffectConstants; the four repeats only exist from Android 12
    private val soundEffects = EnumTable(
        *buildList<Pair<String, Int>> {
            add("click" to SoundEffectConstants.CLICK)
            add("navigationLeft" to SoundEffectConstants.NAVIGATION_LEFT)
            add("navigationUp" to SoundEffectConstants.NAVIGATION_UP)
            add("navigationRight" to SoundEffectConstants.NAVIGATION_RIGHT)
            add("navigationDown" to SoundEffectConstants.NAVIGATION_DOWN)
            if (Build.VERSION.SDK_INT >= 31) {
                add("navigationRepeatLeft" to SoundEffectConstants.NAVIGATION_REPEAT_LEFT)
                add("navigationRepeatUp" to SoundEffectConstants.NAVIGATION_REPEAT_UP)
                add("navigationRepeatRight" to SoundEffectConstants.NAVIGATION_REPEAT_RIGHT)
                add("navigationRepeatDown" to SoundEffectConstants.NAVIGATION_REPEAT_DOWN)
            }
        }.toTypedArray(),
    )
    // PorterDuff.Mode for the color filter. The names are already handed to JS by the image group
    // (porterDuffMode); this copy is only for converting here, not registered again
    private val porterDuffModes = DrawingEnums.porterDuffModes

    override val enums: Map<String, EnumTable<*>> = buildMap {
        put("layoutDirection", layoutDirections)
        put("textDirection", textDirections)
        if (Build.VERSION.SDK_INT >= 35) put("contentSensitivity", contentSensitivities)
        put("soundEffect", soundEffects)
    }

    // ---- Value validation ----

    private fun bool(v: Any?, what: String): Boolean = v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    private fun int(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a number")
        if (d != Math.floor(d) || d < Int.MIN_VALUE || d > Int.MAX_VALUE) throw NacreTypeError("$what must be an integer")
        return d.toInt()
    }

    private fun color(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a color")
        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")
        return d.toLong().toInt()
    }

    // [left, top, right, bottom, left, top, …] in pixels -> rectangles
    private fun rects(v: Any?, what: String): List<Rect> {
        val list = v as? List<*> ?: throw NacreTypeError("$what must be an array of pixel edges")
        if (list.size % 4 != 0) throw NacreTypeError("$what must have four edges per rectangle")
        return list.chunked(4).map { e ->
            val r = Rect(int(e[0], what), int(e[1], what), int(e[2], what), int(e[3], what))
            if (r.right < r.left || r.bottom < r.top) throw NacreTypeError("$what: a rectangle has a negative size")
            r
        }
    }

    // ---- Reading ----

    override fun read(target: Any, name: String): String? {
        if (target is AnimatedImageDrawable && name == "isAutoMirrored") return target.isAutoMirrored.toString()
        return null
    }

    // ---- Writing ----

    override fun write(target: Any, name: String, value: Any?): Boolean {
        when {
            target is View -> when (name) {
                "layoutDirection" -> target.layoutDirection = layoutDirections.forProperty(name, value)
                "textDirection" -> target.textDirection = textDirections.forProperty(name, value)
                "filterTouchesWhenObscured" -> target.filterTouchesWhenObscured = bool(value, name)
                "contentSensitivity" -> {
                    if (Build.VERSION.SDK_INT < 35) throw NacreTypeError("$name: needs Android 15 or later")
                    target.setContentSensitivity(contentSensitivities.forProperty(name, value))
                }
                "allowClickWhenDisabled" -> {
                    if (Build.VERSION.SDK_INT < 31) throw NacreTypeError("$name: needs Android 12 or later")
                    target.setAllowClickWhenDisabled(bool(value, name))
                }
                "systemGestureExclusionRects" -> target.systemGestureExclusionRects = rects(value, name)
                "clipBounds" -> target.clipBounds = if (value == null) null else rects(value, name).single()
                "baseline" -> {
                    val image = target as? ImageView ?: return false
                    val n = int(value, name)
                    if (n < -1) throw NacreTypeError("$name must be -1 or more")
                    image.baseline = n
                }
                "baselineAlignBottom" -> {
                    val image = target as? ImageView ?: return false
                    image.baselineAlignBottom = bool(value, name)
                }
                else -> return false
            }
            target is Drawable -> when (name) {
                // BitmapDrawable, RippleDrawable (LayerDrawable) and AnimatedImageDrawable implement it;
                // the plain Drawable's setter does nothing
                "isAutoMirrored" -> {
                    target.isAutoMirrored = bool(value, name)
                    // An animated image's places draw the flip themselves (AnimatedImagePlace): have
                    // them redraw through the image's callback
                    if (target is AnimatedImageDrawable) target.invalidateSelf()
                }
                "gravity" -> {
                    val bitmap = target as? BitmapDrawable ?: return false
                    bitmap.gravity = Gravities.forArgument(value, name)
                }
                "isAntiAlias" -> {
                    val bitmap = target as? BitmapDrawable ?: return false
                    bitmap.setAntiAlias(bool(value, name))
                }
                "effectColor" -> {
                    val ripple = target as? RippleDrawable ?: return false
                    if (Build.VERSION.SDK_INT < 31) throw NacreTypeError("$name: needs Android 12 or later")
                    ripple.effectColor = ColorStateList.valueOf(color(value, name))
                }
                else -> return false
            }
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        when {
            target is View && name == "playSoundEffect" ->
                target.playSoundEffect(soundEffects.forArgument(name, args.getOrNull(0)))
            // [color, mode] or [null, null]
            target is Drawable && name == "@drawableColorFilter" -> {
                val c = args.getOrNull(0)
                target.colorFilter = if (c == null) null
                else PorterDuffColorFilter(color(c, "colorFilter"), porterDuffModes.forArgument("mode", args.getOrNull(1)))
                // ColorDrawable's setColorFilter only changes its paint and does not ask to be
                // redrawn (measured: the view kept the old color)
                target.invalidateSelf()
            }
            else -> return null
        }
        return "null"
    }

    // ---- Class methods ----

    // Typeface.createFromFile: an absolute path (JS checked). A missing file throws Java's
    // RuntimeException ("Font asset not found …"), which reaches JS with that name
    override fun classCallObject(className: String, name: String, args: List<*>, objects: List<Any?>): Any? {
        if (className != "Typeface" || name != "createFromFile") return NOT_MINE
        val path = args.getOrNull(0) as? String ?: throw NacreTypeError("createFromFile: path must be a string")
        return Typeface.createFromFile(path)
    }
}
