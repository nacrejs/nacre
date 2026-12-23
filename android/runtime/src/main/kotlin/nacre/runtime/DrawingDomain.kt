// Vector drawing: Canvas (backed by a mutable software Bitmap), Paint, Path, and Shader
// (LinearGradient, RadialGradient, SweepGradient, BitmapShader). Coordinates and lengths are in px.
// The JS side is in builtin/parts/66-drawing.js.
package nacre.runtime

import android.graphics.Bitmap
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.SweepGradient
import android.graphics.Typeface
import org.json.JSONObject

internal class NacreCanvas(val bitmap: Bitmap) {
    val canvas: Canvas = Canvas(bitmap)
}

internal class DrawingDomain(host: DomainHost) : Domain(host) {

    override val classes: Map<Class<*>, String> = mapOf(
        NacreCanvas::class.java to "Canvas",
        Paint::class.java to "Paint",
        Path::class.java to "Path",
        Shader::class.java to "Shader",
        LinearGradient::class.java to "LinearGradient",
        RadialGradient::class.java to "RadialGradient",
        SweepGradient::class.java to "SweepGradient",
        BitmapShader::class.java to "BitmapShader",
    )

    // ---- Enums ----

    private val paintStyles = EnumTable(
        "fill" to Paint.Style.FILL,
        "stroke" to Paint.Style.STROKE,
        "fillAndStroke" to Paint.Style.FILL_AND_STROKE,
    )

    private val paintCaps = EnumTable(
        "butt" to Paint.Cap.BUTT,
        "round" to Paint.Cap.ROUND,
        "square" to Paint.Cap.SQUARE,
    )

    private val paintJoins = EnumTable(
        "miter" to Paint.Join.MITER,
        "round" to Paint.Join.ROUND,
        "bevel" to Paint.Join.BEVEL,
    )

    private val paintAligns = EnumTable(
        "left" to Paint.Align.LEFT,
        "center" to Paint.Align.CENTER,
        "right" to Paint.Align.RIGHT,
    )

    private val pathFillTypes = EnumTable(
        "winding" to Path.FillType.WINDING,
        "evenOdd" to Path.FillType.EVEN_ODD,
        "inverseWinding" to Path.FillType.INVERSE_WINDING,
        "inverseEvenOdd" to Path.FillType.INVERSE_EVEN_ODD,
    )

    private val pathDirections = EnumTable(
        "cw" to Path.Direction.CW,
        "ccw" to Path.Direction.CCW,
    )

    private val pathOps = EnumTable(
        "difference" to Path.Op.DIFFERENCE,
        "intersect" to Path.Op.INTERSECT,
        "union" to Path.Op.UNION,
        "xor" to Path.Op.XOR,
        "reverseDifference" to Path.Op.REVERSE_DIFFERENCE,
    )

    // Reuses the enum names registered by ImageDomain (bitmapTileMode, porterDuffMode) for runtime
    // parsing without double-registering their table names.
    private val tileModes = DrawingEnums.tileModes
    private val porterDuffModes = DrawingEnums.porterDuffModes

    override val enums: Map<String, EnumTable<*>> = mapOf(
        "paintStyle" to paintStyles,
        "paintCap" to paintCaps,
        "paintJoin" to paintJoins,
        "paintAlign" to paintAligns,
        "pathFillType" to pathFillTypes,
        "pathDirection" to pathDirections,
        "pathOp" to pathOps,
    )

    // ---- Validation helpers ----

    private fun float(v: Any?, what: String): Float = requireFiniteFloat(v, what)

    private fun int(v: Any?, what: String): Int = requireFiniteInt(v, what)

    private fun bool(v: Any?, what: String): Boolean =
        v as? Boolean ?: throw NacreTypeError("$what must be a boolean")

    private fun color(v: Any?, what: String): Int {
        val d = v as? Double ?: throw NacreTypeError("$what must be a color")
        if (d < 0 || d > 0xFFFFFFFFL.toDouble() || d != Math.floor(d)) throw NacreTypeError("$what must be a color")
        return d.toLong().toInt()
    }

    private fun colorArray(v: Any?, what: String): IntArray {
        val list = v as? List<*> ?: throw NacreTypeError("$what must be an array of colors")
        if (list.size < 2) throw NacreTypeError("$what needs at least 2 colors")
        return IntArray(list.size) { color(list[it], what) }
    }

    private fun floatArrayOrNull(v: Any?, what: String): FloatArray? {
        if (v == null) return null
        val list = v as? List<*> ?: throw NacreTypeError("$what must be an array of numbers")
        return FloatArray(list.size) { float(list[it], what) }
    }

    private fun json(f: Float): String = if (f.isFinite()) f.toString() else "null"

    private fun requireBitmapWritable(b: Bitmap, where: String) {
        if (b.isRecycled) throw NacreTypeError("$where: the target bitmap has been recycled")
        if (b.config == Bitmap.Config.HARDWARE || !b.isMutable) {
            throw NacreTypeError("$where: the target bitmap is not mutable software")
        }
    }

    private fun requireSourceBitmap(o: Any?, where: String): Bitmap {
        val b = o as? Bitmap ?: throw NacreTypeError("$where: expected a Bitmap")
        if (b.isRecycled) throw NacreTypeError("$where: the bitmap has been recycled")
        if (b.config == Bitmap.Config.HARDWARE) {
            throw NacreTypeError("$where: software Canvas cannot draw a hardware bitmap")
        }
        return b
    }

    // ---- Constructing objects ----

    override fun construct(className: String, args: List<*>, objects: List<Any?>): Any? = when (className) {
        "Paint" -> Paint()
        "Path" -> (objects.getOrNull(0) as? Path)?.let { Path(it) } ?: Path()
        "Canvas" -> {
            val bmp = objects.getOrNull(0) as? Bitmap
                ?: throw NacreTypeError("Canvas: argument 1 must be a Bitmap")
            requireBitmapWritable(bmp, "Canvas")
            NacreCanvas(bmp)
        }
        "LinearGradient" -> {
            val colors = colorArray(args.getOrNull(4), "LinearGradient")
            val stops = floatArrayOrNull(args.getOrNull(5), "LinearGradient")
            LinearGradient(
                float(args.getOrNull(0), "x0"),
                float(args.getOrNull(1), "y0"),
                float(args.getOrNull(2), "x1"),
                float(args.getOrNull(3), "y1"),
                colors,
                stops,
                tileModes.forArgument("tileMode", args.getOrNull(6)),
            )
        }
        "RadialGradient" -> {
            val colors = colorArray(args.getOrNull(3), "RadialGradient")
            val stops = floatArrayOrNull(args.getOrNull(4), "RadialGradient")
            RadialGradient(
                float(args.getOrNull(0), "centerX"),
                float(args.getOrNull(1), "centerY"),
                float(args.getOrNull(2), "radius"),
                colors,
                stops,
                tileModes.forArgument("tileMode", args.getOrNull(5)),
            )
        }
        "SweepGradient" -> {
            val colors = colorArray(args.getOrNull(2), "SweepGradient")
            val stops = floatArrayOrNull(args.getOrNull(3), "SweepGradient")
            SweepGradient(
                float(args.getOrNull(0), "centerX"),
                float(args.getOrNull(1), "centerY"),
                colors,
                stops,
            )
        }
        "BitmapShader" -> {
            val bmp = objects.getOrNull(0) as? Bitmap
                ?: throw NacreTypeError("BitmapShader: argument 1 must be a Bitmap")
            if (bmp.isRecycled) throw NacreTypeError("BitmapShader: the bitmap has been recycled")
            BitmapShader(
                bmp,
                tileModes.forArgument("tileModeX", args.getOrNull(1)),
                tileModes.forArgument("tileModeY", args.getOrNull(2)),
            )
        }
        else -> throw NacreTypeError("Illegal constructor: $className cannot be constructed")
    }

    // ---- Reading properties ----

    override fun read(target: Any, name: String): String? = when (target) {
        is Paint -> when (name) {
            "color" -> (target.color.toLong() and 0xFFFFFFFFL).toString()
            "alpha" -> target.alpha.toString()
            "style" -> JSONObject.quote(paintStyles.name(target.style) ?: "fill")
            "strokeWidth" -> json(target.strokeWidth)
            "strokeCap" -> JSONObject.quote(paintCaps.name(target.strokeCap) ?: "butt")
            "strokeJoin" -> JSONObject.quote(paintJoins.name(target.strokeJoin) ?: "miter")
            "strokeMiter" -> json(target.strokeMiter)
            "isAntiAlias" -> target.isAntiAlias.toString()
            "isDither" -> target.isDither.toString()
            "isFilterBitmap" -> target.isFilterBitmap.toString()
            "textSize" -> json(target.textSize)
            "textAlign" -> JSONObject.quote(paintAligns.name(target.textAlign) ?: "left")
            "letterSpacing" -> json(target.letterSpacing)
            "isFakeBoldText" -> target.isFakeBoldText.toString()
            "isUnderlineText" -> target.isUnderlineText.toString()
            "isStrikeThruText" -> target.isStrikeThruText.toString()
            else -> null
        }
        is Path -> when (name) {
            "fillType" -> JSONObject.quote(pathFillTypes.name(target.fillType) ?: "winding")
            "isEmpty" -> target.isEmpty.toString()
            else -> null
        }
        is NacreCanvas -> when (name) {
            "width" -> target.bitmap.width.toString()
            "height" -> target.bitmap.height.toString()
            "saveCount" -> target.canvas.saveCount.toString()
            else -> null
        }
        else -> null
    }

    // ---- Writing properties ----

    override fun write(target: Any, name: String, value: Any?): Boolean = when (target) {
        is Paint -> writePaint(target, name, value)
        is Path -> writePath(target, name, value)
        else -> false
    }

    private fun writePaint(p: Paint, name: String, value: Any?): Boolean {
        when (name) {
            "color" -> p.color = color(value, name)
            "alpha" -> p.alpha = int(value, name)
            "style" -> p.style = paintStyles.forProperty(name, value)
            "strokeWidth" -> p.strokeWidth = float(value, name)
            "strokeCap" -> p.strokeCap = paintCaps.forProperty(name, value)
            "strokeJoin" -> p.strokeJoin = paintJoins.forProperty(name, value)
            "strokeMiter" -> p.strokeMiter = float(value, name)
            "isAntiAlias" -> p.isAntiAlias = bool(value, name)
            "isDither" -> p.isDither = bool(value, name)
            "isFilterBitmap" -> p.isFilterBitmap = bool(value, name)
            "blendMode" -> p.xfermode = if (value == null) null else PorterDuffXfermode(porterDuffModes.forProperty(name, value))
            "textSize" -> p.textSize = float(value, name)
            "textAlign" -> p.textAlign = paintAligns.forProperty(name, value)
            "letterSpacing" -> p.letterSpacing = float(value, name)
            "isFakeBoldText" -> p.isFakeBoldText = bool(value, name)
            "isUnderlineText" -> p.isUnderlineText = bool(value, name)
            "isStrikeThruText" -> p.isStrikeThruText = bool(value, name)
            else -> return false
        }
        return true
    }

    private fun writePath(p: Path, name: String, value: Any?): Boolean {
        when (name) {
            "fillType" -> p.fillType = pathFillTypes.forProperty(name, value)
            else -> return false
        }
        return true
    }

    // ---- Methods ----

    override fun call(target: Any, name: String, args: List<*>, objects: List<Any?>): String? = when (target) {
        is Paint -> callPaint(target, name, args, objects)
        is Path -> callPath(target, name, args, objects)
        is NacreCanvas -> callCanvas(target, name, args, objects)
        else -> null
    }

    private fun callPaint(p: Paint, name: String, args: List<*>, objects: List<Any?>): String? {
        when (name) {
            "setShader" -> {
                val s = objects.getOrNull(0)
                if (s != null && s !is Shader) throw NacreTypeError("Paint.shader must be a Shader or null")
                p.shader = s as Shader?
            }
            "setTypeface" -> {
                val tf = objects.getOrNull(0)
                if (tf != null && tf !is Typeface) throw NacreTypeError("Paint.typeface must be a Typeface or null")
                p.typeface = tf as Typeface?
            }
            "measureText" -> {
                val text = args.getOrNull(0) as? String ?: throw NacreTypeError("measureText: text must be a string")
                return json(p.measureText(text))
            }
            "getFontMetrics" -> {
                val fm = p.fontMetrics
                return JSONObject()
                    .put("top", fm.top.toDouble())
                    .put("ascent", fm.ascent.toDouble())
                    .put("descent", fm.descent.toDouble())
                    .put("bottom", fm.bottom.toDouble())
                    .put("leading", fm.leading.toDouble())
                    .toString()
            }
            "setShadowLayer" -> {
                if (args.getOrNull(0) == null) {
                    p.clearShadowLayer()
                } else {
                    p.setShadowLayer(
                        float(args.getOrNull(0), "radius"),
                        float(args.getOrNull(1), "dx"),
                        float(args.getOrNull(2), "dy"),
                        color(args.getOrNull(3), "color"),
                    )
                }
            }
            "reset" -> p.reset()
            else -> return null
        }
        return "null"
    }

    private fun callPath(p: Path, name: String, args: List<*>, objects: List<Any?>): String? {
        when (name) {
            "reset" -> p.reset()
            "rewind" -> p.rewind()
            "close" -> p.close()
            "moveTo" -> p.moveTo(float(args.getOrNull(0), "x"), float(args.getOrNull(1), "y"))
            "rMoveTo" -> p.rMoveTo(float(args.getOrNull(0), "dx"), float(args.getOrNull(1), "dy"))
            "lineTo" -> p.lineTo(float(args.getOrNull(0), "x"), float(args.getOrNull(1), "y"))
            "rLineTo" -> p.rLineTo(float(args.getOrNull(0), "dx"), float(args.getOrNull(1), "dy"))
            "quadTo" -> p.quadTo(
                float(args.getOrNull(0), "x1"), float(args.getOrNull(1), "y1"),
                float(args.getOrNull(2), "x2"), float(args.getOrNull(3), "y2"),
            )
            "rQuadTo" -> p.rQuadTo(
                float(args.getOrNull(0), "dx1"), float(args.getOrNull(1), "dy1"),
                float(args.getOrNull(2), "dx2"), float(args.getOrNull(3), "dy2"),
            )
            "cubicTo" -> p.cubicTo(
                float(args.getOrNull(0), "x1"), float(args.getOrNull(1), "y1"),
                float(args.getOrNull(2), "x2"), float(args.getOrNull(3), "y2"),
                float(args.getOrNull(4), "x3"), float(args.getOrNull(5), "y3"),
            )
            "rCubicTo" -> p.rCubicTo(
                float(args.getOrNull(0), "dx1"), float(args.getOrNull(1), "dy1"),
                float(args.getOrNull(2), "dx2"), float(args.getOrNull(3), "dy2"),
                float(args.getOrNull(4), "dx3"), float(args.getOrNull(5), "dy3"),
            )
            "arcTo" -> p.arcTo(
                float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"),
                float(args.getOrNull(4), "startAngle"), float(args.getOrNull(5), "sweepAngle"),
                bool(args.getOrNull(6), "forceMoveTo"),
            )
            "addRect" -> p.addRect(
                float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"),
                pathDirections.forArgument("direction", args.getOrNull(4)),
            )
            "addRoundRect" -> {
                val radii = floatArrayOrNull(args.getOrNull(4), "radii")
                    ?: throw NacreTypeError("addRoundRect: radii must be an array")
                val dir = pathDirections.forArgument("direction", args.getOrNull(5))
                when (radii.size) {
                    2 -> p.addRoundRect(float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                                        float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"), radii[0], radii[1], dir)
                    8 -> p.addRoundRect(float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                                        float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"), radii, dir)
                    else -> throw NacreTypeError("addRoundRect: expected 2 or 8 radii")
                }
            }
            "addOval" -> p.addOval(
                float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"),
                pathDirections.forArgument("direction", args.getOrNull(4)),
            )
            "addCircle" -> p.addCircle(
                float(args.getOrNull(0), "x"), float(args.getOrNull(1), "y"), float(args.getOrNull(2), "radius"),
                pathDirections.forArgument("direction", args.getOrNull(3)),
            )
            "addArc" -> p.addArc(
                float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"),
                float(args.getOrNull(4), "startAngle"), float(args.getOrNull(5), "sweepAngle"),
            )
            "addPath" -> {
                val src = objects.getOrNull(0) as? Path ?: throw NacreTypeError("addPath: expected a Path")
                p.addPath(src, float(args.getOrNull(1), "dx"), float(args.getOrNull(2), "dy"))
            }
            "offset" -> p.offset(float(args.getOrNull(0), "dx"), float(args.getOrNull(1), "dy"))
            "op" -> {
                val other = objects.getOrNull(0) as? Path ?: throw NacreTypeError("op: expected a Path")
                return p.op(other, pathOps.forArgument("op", args.getOrNull(1))).toString()
            }
            "computeBounds" -> {
                val r = RectF()
                @Suppress("DEPRECATION")
                p.computeBounds(r, true)
                return JSONObject()
                    .put("left", r.left.toDouble())
                    .put("top", r.top.toDouble())
                    .put("right", r.right.toDouble())
                    .put("bottom", r.bottom.toDouble())
                    .toString()
            }
            else -> return null
        }
        return "null"
    }

    private fun callCanvas(nc: NacreCanvas, name: String, args: List<*>, objects: List<Any?>): String? {
        requireBitmapWritable(nc.bitmap, "Canvas.$name")
        val c = nc.canvas
        fun paintAt(i: Int): Paint = objects.getOrNull(i) as? Paint
            ?: throw NacreTypeError("Canvas.$name: expected a Paint")
        fun optPaintAt(i: Int): Paint? = objects.getOrNull(i)?.let {
            it as? Paint ?: throw NacreTypeError("Canvas.$name: expected a Paint or null")
        }
        when (name) {
            "save" -> return c.save().toString()
            "saveLayer" -> {
                val paint = optPaintAt(0)
                val count = if (args.getOrNull(1) == null) {
                    c.saveLayer(null, paint)
                } else {
                    c.saveLayer(float(args.getOrNull(1), "left"), float(args.getOrNull(2), "top"),
                                float(args.getOrNull(3), "right"), float(args.getOrNull(4), "bottom"), paint)
                }
                return count.toString()
            }
            "restore" -> c.restore()
            "restoreToCount" -> c.restoreToCount(int(args.getOrNull(0), "saveCount"))
            "translate" -> c.translate(float(args.getOrNull(0), "dx"), float(args.getOrNull(1), "dy"))
            "scale" -> {
                val sx = float(args.getOrNull(0), "sx")
                val sy = float(args.getOrNull(1), "sy")
                if (args.getOrNull(2) == null) c.scale(sx, sy)
                else c.scale(sx, sy, float(args.getOrNull(2), "px"), float(args.getOrNull(3), "py"))
            }
            "rotate" -> {
                val deg = float(args.getOrNull(0), "degrees")
                if (args.getOrNull(1) == null) c.rotate(deg)
                else c.rotate(deg, float(args.getOrNull(1), "px"), float(args.getOrNull(2), "py"))
            }
            "skew" -> c.skew(float(args.getOrNull(0), "sx"), float(args.getOrNull(1), "sy"))
            "clipRect" -> return c.clipRect(float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                                           float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom")).toString()
            "clipOutRect" -> return c.clipOutRect(float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                                                 float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom")).toString()
            "clipPath" -> {
                val path = objects.getOrNull(0) as? Path ?: throw NacreTypeError("clipPath: expected a Path")
                @Suppress("DEPRECATION")
                return c.clipPath(path).toString()
            }
            "clipOutPath" -> {
                val path = objects.getOrNull(0) as? Path ?: throw NacreTypeError("clipOutPath: expected a Path")
                return c.clipOutPath(path).toString()
            }
            "drawColor" -> {
                val argb = color(args.getOrNull(0), "color")
                val mode = porterDuffModes.forArgument("mode", args.getOrNull(1))
                c.drawColor(argb, mode)
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawPoint" -> {
                c.drawPoint(float(args.getOrNull(0), "x"), float(args.getOrNull(1), "y"), paintAt(2))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawLine" -> {
                c.drawLine(float(args.getOrNull(0), "startX"), float(args.getOrNull(1), "startY"),
                           float(args.getOrNull(2), "stopX"), float(args.getOrNull(3), "stopY"), paintAt(4))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawRect" -> {
                c.drawRect(float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                           float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"), paintAt(4))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawRoundRect" -> {
                c.drawRoundRect(float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                                float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"),
                                float(args.getOrNull(4), "rx"), float(args.getOrNull(5), "ry"), paintAt(6))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawCircle" -> {
                c.drawCircle(float(args.getOrNull(0), "cx"), float(args.getOrNull(1), "cy"), float(args.getOrNull(2), "radius"), paintAt(3))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawOval" -> {
                c.drawOval(float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                           float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"), paintAt(4))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawArc" -> {
                c.drawArc(float(args.getOrNull(0), "left"), float(args.getOrNull(1), "top"),
                          float(args.getOrNull(2), "right"), float(args.getOrNull(3), "bottom"),
                          float(args.getOrNull(4), "startAngle"), float(args.getOrNull(5), "sweepAngle"),
                          bool(args.getOrNull(6), "useCenter"), paintAt(7))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawPath" -> {
                val path = objects.getOrNull(0) as? Path ?: throw NacreTypeError("drawPath: expected a Path")
                c.drawPath(path, paintAt(1))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawBitmap" -> {
                val bmp = requireSourceBitmap(objects.getOrNull(0), "drawBitmap")
                c.drawBitmap(bmp, float(args.getOrNull(1), "left"), float(args.getOrNull(2), "top"), optPaintAt(3))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawBitmapRect" -> {
                val bmp = requireSourceBitmap(objects.getOrNull(0), "drawBitmapRect")
                val src = if (args.getOrNull(1) == null) null else Rect(
                    int(args.getOrNull(1), "src.left"), int(args.getOrNull(2), "src.top"),
                    int(args.getOrNull(3), "src.right"), int(args.getOrNull(4), "src.bottom"),
                )
                val dst = RectF(
                    float(args.getOrNull(5), "dst.left"), float(args.getOrNull(6), "dst.top"),
                    float(args.getOrNull(7), "dst.right"), float(args.getOrNull(8), "dst.bottom"),
                )
                c.drawBitmap(bmp, src, dst, optPaintAt(9))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawText" -> {
                val text = args.getOrNull(0) as? String ?: throw NacreTypeError("drawText: text must be a string")
                c.drawText(text, float(args.getOrNull(1), "x"), float(args.getOrNull(2), "y"), paintAt(3))
                BitmapPlaces.redraw(nc.bitmap)
            }
            "drawTextOnPath" -> {
                val text = args.getOrNull(0) as? String ?: throw NacreTypeError("drawTextOnPath: text must be a string")
                val path = objects.getOrNull(1) as? Path ?: throw NacreTypeError("drawTextOnPath: expected a Path")
                c.drawTextOnPath(text, path, float(args.getOrNull(2), "hOffset"), float(args.getOrNull(3), "vOffset"), paintAt(4))
                BitmapPlaces.redraw(nc.bitmap)
            }
            else -> return null
        }
        return "null"
    }
}
