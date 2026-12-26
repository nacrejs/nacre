// The appearance group: View's background, foreground, alpha, visibility, elevation and shadow,
// outline and clipping, transforms, blur; the Drawable family (Drawable, ColorDrawable,
// GradientDrawable, RippleDrawable); RenderEffect blur (Android 12 and later). The JS side is in
// builtin/parts/30-appearance.js.
//
// JS is the source of truth for state: JS keeps every value and hands it here to be set when
// attached and when changed; this side does not read back. Each time a Drawable or RenderEffect is
// used on a view, JS has this side build one for that activity (one native object per "place").
// Values arrive already in the units native wants: lengths are pixels (JS converted them with the
// activity's density), colors are unsigned ARGB integers (numbers 0-0xFFFFFFFF), alpha on a
// Drawable is 0-255, enums are names. JS has checked them once; this side only validates.
package nacre.runtime

import android.content.res.ColorStateList
import android.graphics.RenderEffect
import android.graphics.Shader
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.view.View
import android.view.ViewOutlineProvider

internal class AppearanceDomain(host: DomainHost) : Domain(host) {

    // RenderEffect is a class that only exists from Android 12 (API 31): on 11 the class does not
    // even exist and must not appear in the table
    private val hasRenderEffect = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S

    override val classes: Map<Class<*>, String> = buildMap {
        // View is created by another domain; it is registered here so that View's appearance
        // properties and methods also ask this group
        put(View::class.java, "View")
        put(Drawable::class.java, "Drawable")
        put(ColorDrawable::class.java, "ColorDrawable")
        put(GradientDrawable::class.java, "GradientDrawable")
        put(RippleDrawable::class.java, "RippleDrawable")
        if (hasRenderEffect) put(RenderEffect::class.java, "RenderEffect")
    }

    // ---- Enums ----

    private val visibilities = EnumTable(
        "visible" to View.VISIBLE, "invisible" to View.INVISIBLE, "gone" to View.GONE)

    // The three ready-made implementations of ViewOutlineProvider; no outline is null
    private val outlineProviders = EnumTable<ViewOutlineProvider?>(
        "background" to ViewOutlineProvider.BACKGROUND,
        "bounds" to ViewOutlineProvider.BOUNDS,
        "paddedBounds" to ViewOutlineProvider.PADDED_BOUNDS,
        "none" to null)

    private val shapes = EnumTable(
        "rectangle" to GradientDrawable.RECTANGLE, "oval" to GradientDrawable.OVAL,
        "line" to GradientDrawable.LINE, "ring" to GradientDrawable.RING)

    private val gradientTypes = EnumTable(
        "linearGradient" to GradientDrawable.LINEAR_GRADIENT,
        "radialGradient" to GradientDrawable.RADIAL_GRADIENT,
        "sweepGradient" to GradientDrawable.SWEEP_GRADIENT)

    private val orientations = EnumTable(
        "topBottom" to GradientDrawable.Orientation.TOP_BOTTOM,
        "trBl" to GradientDrawable.Orientation.TR_BL,
        "rightLeft" to GradientDrawable.Orientation.RIGHT_LEFT,
        "brTl" to GradientDrawable.Orientation.BR_TL,
        "bottomTop" to GradientDrawable.Orientation.BOTTOM_TOP,
        "blTr" to GradientDrawable.Orientation.BL_TR,
        "leftRight" to GradientDrawable.Orientation.LEFT_RIGHT,
        "tlBr" to GradientDrawable.Orientation.TL_BR)

    // Shader.TileMode: which pixels to take beyond the edge when blurring at the edge. DECAL only
    // exists from API 31, same as RenderEffect
    private val edgeTreatments by lazy {
        EnumTable("clamp" to Shader.TileMode.CLAMP, "repeat" to Shader.TileMode.REPEAT,
                  "mirror" to Shader.TileMode.MIRROR, "decal" to Shader.TileMode.DECAL)
    }

    // The names are handed to JS (fetched once at startup), and misspelled names are caught on the
    // spot in JS. Table names must be unique across all domains
    override val enums: Map<String, EnumTable<*>> = buildMap {
        put("visibility", visibilities)
        put("outlineProvider", outlineProviders)
        put("gradientShape", shapes)
        put("gradientType", gradientTypes)
        put("gradientOrientation", orientations)
        if (hasRenderEffect) put("edgeTreatment", edgeTreatments)
    }

    // ---- Value validation (JS has already converted per Web IDL and checked ranges) ----

    private fun float(v: Any?, what: String): Float =
        (v as? Double)?.toFloat() ?: throw NacreTypeError("$what must be a number")

    private fun int(v: Any?, what: String): Int =
        (v as? Double)?.toInt() ?: throw NacreTypeError("$what must be a number")

    private fun bool(v: Any?, what: String): Boolean =
        v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    // Color: a number 0-0xFFFFFFFF -> a Java int (ARGB)
    private fun color(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a color")
        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")
        return d.toLong().toInt()
    }

    private fun colors(v: Any?, what: String): IntArray {
        val list = v as? List<*> ?: throw NacreTypeError("$what must be an array of colors")
        // With fewer than two, the system only crashes when drawing; JS already blocks it, this is
        // a second guard
        if (list.size < 2) throw NacreTypeError("$what needs at least 2 colors")
        return IntArray(list.size) { color(list[it], what) }
    }

    private fun floats(v: Any?, what: String): FloatArray? {
        if (v == null) return null
        val list = v as? List<*> ?: throw NacreTypeError("$what must be an array of numbers")
        return FloatArray(list.size) { float(list[it], what) }
    }

    private fun drawableArg(objects: List<Any?>, i: Int, where: String): Drawable? {
        val o = objects.getOrNull(i) ?: return null
        return o as? Drawable ?: throw NacreTypeError("$where: argument ${i + 1} must be a Drawable")
    }

    // ---- Constructing objects: one per place ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = when (className) {
        "ColorDrawable" -> ColorDrawable()
        "GradientDrawable" -> GradientDrawable()
        // Color, content, mask: content and mask can only be given at construction (Java's
        // LayerDrawable); when they change JS rebuilds it
        "RippleDrawable" -> RippleDrawable(
            ColorStateList.valueOf(color(args.getOrNull(0), "new RippleDrawable")),
            drawableArg(objects, 1, "new RippleDrawable"),
            drawableArg(objects, 2, "new RippleDrawable"))
        "RenderEffect" -> renderEffect(args)
        // Drawable is an abstract class; View is created by another domain
        else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
    }

    private fun renderEffect(args: List<*>): Any {
        if (!hasRenderEffect) throw NacreTypeError("RenderEffect requires Android 12 (API 31)")
        return when (args.getOrNull(0)) {
            "blur" -> RenderEffect.createBlurEffect(
                float(args.getOrNull(1), "radiusX"), float(args.getOrNull(2), "radiusY"),
                edgeTreatments.forArgument("edgeTreatment", args.getOrNull(3)))
            else -> throw NacreTypeError("unknown RenderEffect kind")
        }
    }

    // ---- Writing properties ----

    override fun write(target: Any, name: String, value: Any?): Boolean = when (target) {
        is View -> writeView(target, name, value)
        is ColorDrawable -> writeColorDrawable(target, name, value) || writeDrawable(target, name, value)
        is GradientDrawable -> writeGradient(target, name, value) || writeDrawable(target, name, value)
        is RippleDrawable -> writeRipple(target, name, value) || writeDrawable(target, name, value)
        is Drawable -> writeDrawable(target, name, value)
        else -> false
    }

    // All lengths are pixels
    private fun writeView(v: View, name: String, value: Any?): Boolean {
        when (name) {
            "alpha" -> v.alpha = float(value, name)
            "visibility" -> v.visibility = visibilities.forProperty(name, value)
            "elevation" -> v.elevation = float(value, name)
            "translationX" -> v.translationX = float(value, name)
            "translationY" -> v.translationY = float(value, name)
            "translationZ" -> v.translationZ = float(value, name)
            "scaleX" -> v.scaleX = float(value, name)
            "scaleY" -> v.scaleY = float(value, name)
            "rotation" -> v.rotation = float(value, name)
            "rotationX" -> v.rotationX = float(value, name)
            "rotationY" -> v.rotationY = float(value, name)
            "cameraDistance" -> v.cameraDistance = float(value, name)
            "outlineProvider" -> v.outlineProvider = outlineProviders.forProperty(name, value)
            "clipToOutline" -> v.clipToOutline = bool(value, name)
            "outlineAmbientShadowColor" -> v.outlineAmbientShadowColor = color(value, name)
            "outlineSpotShadowColor" -> v.outlineSpotShadowColor = color(value, name)
            else -> return false
        }
        return true
    }

    // Alpha 0-255
    private fun writeDrawable(d: Drawable, name: String, value: Any?): Boolean {
        when (name) {
            "alpha" -> d.alpha = int(value, name)
            "level" -> d.level = int(value, name)
            else -> return false
        }
        return true
    }

    private fun writeColorDrawable(d: ColorDrawable, name: String, value: Any?): Boolean {
        when (name) {
            "color" -> d.color = color(value, name)
            else -> return false
        }
        return true
    }

    private fun writeGradient(d: GradientDrawable, name: String, value: Any?): Boolean {
        when (name) {
            "shape" -> d.shape = shapes.forProperty(name, value)
            "color" -> d.setColor(color(value, name))
            "gradientType" -> d.gradientType = gradientTypes.forProperty(name, value)
            "orientation" -> d.orientation = orientations.forProperty(name, value)
            "gradientRadius" -> d.gradientRadius = float(value, name)
            "cornerRadius" -> d.cornerRadius = float(value, name)
            "cornerRadii" -> {
                val radii = floats(value, name)
                // With fewer than 8, the system only goes out of bounds and crashes when drawing;
                // JS already blocks it, this is a second guard
                if (radii != null && radii.size != 8) throw NacreTypeError("cornerRadii must have 8 values")
                d.cornerRadii = radii
            }
            // -1 means computed from the ratio
            "innerRadius" -> d.innerRadius = int(value, name)
            "innerRadiusRatio" -> d.innerRadiusRatio = float(value, name)
            "thickness" -> d.thickness = int(value, name)
            "thicknessRatio" -> d.thicknessRatio = float(value, name)
            "useLevel" -> d.useLevel = bool(value, name)
            else -> return false
        }
        return true
    }

    private fun writeRipple(d: RippleDrawable, name: String, value: Any?): Boolean {
        when (name) {
            "color" -> d.setColor(ColorStateList.valueOf(color(value, name)))
            // -1 is RADIUS_AUTO
            "radius" -> d.radius = int(value, name)
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? {
        when {
            target is View && name == "setBackground" -> target.background = drawableArg(objects, 0, name)
            target is View && name == "setForeground" -> target.foreground = drawableArg(objects, 0, name)
            target is View && name == "setRenderEffect" && hasRenderEffect -> {
                val o = objects.getOrNull(0)
                if (o != null && o !is RenderEffect) throw NacreTypeError("setRenderEffect: argument 1 must be a RenderEffect")
                target.setRenderEffect(o as RenderEffect?)
            }
            target is View && name == "setPivot" -> {
                target.pivotX = float(args.getOrNull(0), name)
                target.pivotY = float(args.getOrNull(1), name)
            }
            target is View && name == "resetPivot" -> target.resetPivot()
            target is GradientDrawable && name == "setColors" -> {
                val c = colors(args.getOrNull(0), name)
                val offsets = floats(args.getOrNull(1), name)
                // With a different count, the system only throws when drawing; JS never passes one,
                // this is a second guard
                if (offsets != null && offsets.size != c.size) throw NacreTypeError("setColors: offsets must match colors")
                target.setColors(c, offsets)
            }
            target is GradientDrawable && name == "setGradientCenter" ->
                target.setGradientCenter(float(args.getOrNull(0), name), float(args.getOrNull(1), name))
            target is GradientDrawable && name == "setStroke" -> target.setStroke(
                int(args.getOrNull(0), name), color(args.getOrNull(1), name),
                float(args.getOrNull(2), name), float(args.getOrNull(3), name))
            // -1 means no intrinsic size
            target is GradientDrawable && name == "setSize" ->
                target.setSize(int(args.getOrNull(0), name), int(args.getOrNull(1), name))
            else -> return null
        }
        return "null"
    }

    // Class-level value: whether this device has RenderEffect (the class name @appearance is only
    // an address on the bridge)
    override fun classCall(className: String, name: String, args: List<*>, objects: List<Any?>): String? =
        if (className == "@appearance" && name == "hasRenderEffect") hasRenderEffect.toString() else null
}
