// Acceptance step for Android C++ V8 bindgen Drawing & Appearance APIs:
// Rect, RectF, Matrix, Color, ColorStateList, Shader, ColorFilter, MaskFilter,
// Paint, Path, Canvas, Bitmap (0..100 compress), BitmapFactory, Drawable (level/useLevel),
// ColorDrawable, GradientDrawable (ring), BitmapDrawable, and View background/foreground.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepDrawing(ctx) {
  const { assert, activity } = ctx;
  if (!activity) return;

  // 1. Color & ColorStateList
  const c = Color.argb(0xff, 0x12, 0x34, 0x56);
  assert('drawing: Color.alpha === 0xff', Color.alpha(c), 0xff);
  assert('drawing: Color.red === 0x12', Color.red(c), 0x12);
  assert('drawing: Color.green === 0x34', Color.green(c), 0x34);
  assert('drawing: Color.blue === 0x56', Color.blue(c), 0x56);
  assert('drawing: Color.parseColor #123456 === Color.rgb', Color.parseColor('#123456'), Color.rgb(0x12, 0x34, 0x56));

  const csl = ColorStateList.valueOf(Color.RED);
  assert('drawing: ColorStateList.defaultColor === Color.RED', csl.defaultColor, Color.RED);
  assert('drawing: ColorStateList.withAlpha(128).defaultColor alpha === 128', Color.alpha(csl.withAlpha(128).defaultColor), 128);

  // 2. Rect & RectF & Matrix
  const rect = new Rect(10, 20, 110, 220);
  assert('drawing: Rect width === 100', rect.width(), 100);
  assert('drawing: Rect height === 200', rect.height(), 200);
  rect.offset(5, -5);
  assert('drawing: Rect.left offset === 15', rect.left, 15);
  rect.top = 30;
  assert('drawing: Rect.top 写后读 === 30', rect.top, 30);

  const rf = new RectF(rect);
  assert('drawing: RectF 从 Rect 构造 right === 115', rf.right, 115);
  rf.set(0, 0, 50, 80);
  assert('drawing: RectF.width === 50', rf.width(), 50);

  const mat = new Matrix();
  assert('drawing: Matrix 默认为 isIdentity', mat.isIdentity(), true);
  mat.postTranslate(12, 34);
  const vals = mat.getValues();
  assert('drawing: Matrix.getValues 长度 9 且 MTRANS_X=12', vals.length === 9 && vals[Matrix.MTRANS_X] === 12, true);
  assert('drawing: Matrix.getValues MTRANS_Y=34', vals[Matrix.MTRANS_Y], 34);

  // 3. Paint, Path, Shaders, Filters
  const paint = new Paint(Paint.ANTI_ALIAS_FLAG);
  paint.color = Color.BLUE;
  paint.style = 'fill';
  paint.strokeWidth = 6;
  paint.strokeCap = 'round';
  paint.strokeJoin = 'round';
  paint.textSize = 24;
  assert('drawing: Paint.style === fill', paint.style, 'fill');
  assert('drawing: Paint.measureText("ABC") > 0', paint.measureText('ABC') > 0, true);

  const lg = new LinearGradient(0, 0, 100, 100, [Color.RED, Color.BLUE], null, 'clamp');
  const rg = new RadialGradient(50, 50, 50, Color.WHITE, Color.BLACK, 'mirror');
  const sg = new SweepGradient(50, 50, Color.RED, Color.GREEN);
  const cf = new PorterDuffColorFilter(Color.CYAN, 'srcAtop');
  const cm = new ColorMatrix();
  cm.setSaturation(0);
  const cmf = new ColorMatrixColorFilter(cm);
  const mf = new BlurMaskFilter(4, 'normal');

  paint.shader = lg;
  assert('drawing: Paint.shader 可读写', paint.shader instanceof LinearGradient, true);
  paint.shader = rg;
  paint.shader = sg;
  paint.shader = null;
  assert('drawing: Paint.shader 置 null', paint.shader, null);

  paint.colorFilter = cf;
  assert('drawing: Paint.colorFilter 可读写', paint.colorFilter instanceof ColorFilter, true);
  paint.colorFilter = cmf;
  paint.maskFilter = mf;
  assert('drawing: Paint.maskFilter 可读写', paint.maskFilter instanceof MaskFilter, true);
  paint.colorFilter = null;
  paint.maskFilter = null;

  const path = new Path();
  assert('drawing: Path 初始 isEmpty === true', path.isEmpty, true);
  path.addRect(10, 10, 40, 40, 'cw');
  path.close();
  assert('drawing: Path addRect 后 isEmpty === false', path.isEmpty, false);

  // 4. Canvas -> Bitmap pixel rendering
  const bmp = Bitmap.createBitmap(64, 64, 'argb8888');
  assert('drawing: Bitmap 尺寸 64x64', bmp.width === 64 && bmp.height === 64, true);
  assert('drawing: Bitmap config === argb8888', bmp.config, 'argb8888');
  const canvas = new Canvas(bmp);
  canvas.drawColor(Color.WHITE);
  paint.color = Color.RED;
  canvas.drawRect(0, 0, 32, 32, paint);
  assert('drawing: Canvas 绘制后 (16,16) 为红色', bmp.getPixel(16, 16), Color.RED);
  assert('drawing: Canvas 绘制后 (48,48) 仍为白色', bmp.getPixel(48, 48), Color.WHITE);

  const bshader = new BitmapShader(bmp, 'repeat', 'repeat');
  const composed = new ComposeShader(bshader, lg, 'multiply');
  paint.shader = composed;
  canvas.drawCircle(48, 48, 12, paint);
  paint.shader = null;

  // 5. Bitmap.compress (0..100 integer quality, default 92) & BitmapFactory decode round-trip
  const pngBlob = bmp.compress('png');
  assert('drawing: Bitmap.compress png 返回非空 Blob', pngBlob instanceof Blob && pngBlob.size > 0, true);
  assert('drawing: Bitmap.compress png MIME 正确', pngBlob.type, 'image/png');

  const jpgDefault = bmp.compress('jpeg');
  assert('drawing: Bitmap.compress jpeg 默认 quality=92 返回 Blob', jpgDefault instanceof Blob && jpgDefault.size > 0, true);
  const jpgTrunc = bmp.compress('jpeg', 75.9);
  assert('drawing: Bitmap.compress jpeg 传小数截断整数生效', jpgTrunc.size > 0, true);

  assert('drawing: Bitmap.compress quality=-1 抛 RangeError', thrown(() => bmp.compress('jpeg', -1)) instanceof RangeError, true);
  assert('drawing: Bitmap.compress quality=101 抛 RangeError', thrown(() => bmp.compress('jpeg', 101)) instanceof RangeError, true);
  assert('drawing: Bitmap.compress quality=NaN 抛 TypeError', thrown(() => bmp.compress('jpeg', NaN)) instanceof TypeError, true);

  const decodedFromBlob = BitmapFactory.decodeBlob(pngBlob);
  assert('drawing: BitmapFactory.decodeBlob 还原 64x64 Bitmap', decodedFromBlob !== null && decodedFromBlob.width === 64, true);
  const pngBuf = await pngBlob.arrayBuffer();
  const decodedFromBytes = BitmapFactory.decodeBytes(new Uint8Array(pngBuf));
  assert('drawing: BitmapFactory.decodeBytes 还原 pixel 颜色一致', decodedFromBytes !== null && decodedFromBytes.getPixel(16, 16) === Color.RED, true);

  // 6. Drawable (level), ColorDrawable, GradientDrawable (ring + useLevel), BitmapDrawable & View Appearance
  const cd = new ColorDrawable(Color.BLUE);
  assert('drawing: ColorDrawable.color === Color.BLUE', cd.color, Color.BLUE);
  cd.color = Color.GREEN;
  assert('drawing: ColorDrawable.color 可写', cd.color, Color.GREEN);

  const ring = new GradientDrawable();
  ring.shape = 'ring';
  ring.useLevel = true;
  ring.innerRadiusRatio = 3;
  ring.thicknessRatio = 10;
  ring.setColor(Color.GREEN);
  ring.level = 2500;
  assert('drawing: GradientDrawable.shape === ring', ring.shape, 'ring');
  assert('drawing: GradientDrawable.useLevel === true', ring.useLevel, true);
  assert('drawing: GradientDrawable.level === 2500', ring.level, 2500);
  ring.setLevel(7500);
  assert('drawing: GradientDrawable.setLevel(7500) 后 level === 7500', ring.level, 7500);
  assert('drawing: Drawable.level 超出 0..10000 抛 RangeError', thrown(() => { ring.level = 10001; }) instanceof RangeError, true);

  // Render ring at two levels onto offscreen bitmap and verify different swept angles
  const ringBmpA = Bitmap.createBitmap(100, 100, 'argb8888');
  const ringBmpB = Bitmap.createBitmap(100, 100, 'argb8888');
  ring.setBounds(0, 0, 100, 100);
  ring.level = 2500; // 90 deg sweep (top-right quadrant)
  ring.draw(new Canvas(ringBmpA));
  ring.level = 7500; // 270 deg sweep (includes left side)
  ring.draw(new Canvas(ringBmpB));
  assert('drawing: ring level=2500 左半侧透明 (x=10,y=50)', ringBmpA.getPixel(10, 50), 0);
  assert('drawing: ring level=7500 左半侧着色 (x=10,y=50)', ringBmpB.getPixel(10, 50) !== 0, true);

  const grad = new GradientDrawable('leftRight', [Color.RED, Color.BLUE]);
  grad.cornerRadius = 16;
  grad.setStroke(4, Color.WHITE);
  const gradColors = grad.getColors();
  assert('drawing: GradientDrawable.getColors 返回 2 色', Array.isArray(gradColors) && gradColors.length === 2, true);
  grad.setColors([Color.GREEN, Color.YELLOW], [0.2, 0.8]);
  assert('drawing: GradientDrawable.setColors 后首色为 GREEN', (grad.getColors() || [])[0], Color.GREEN);
  grad.setCornerRadii([8, 8, 16, 16, 8, 8, 16, 16]);
  assert('drawing: GradientDrawable.getCornerRadii 长度为 8', (grad.getCornerRadii() || []).length, 8);

  const bd = new BitmapDrawable(activity, bmp);
  assert('drawing: BitmapDrawable.bitmap === bmp', bd.bitmap, bmp);

  const ripple = new RippleDrawable(ColorStateList.valueOf(Color.RED), new ColorDrawable(Color.WHITE), null);
  ripple.radius = 24;
  assert('drawing: RippleDrawable instanceof Drawable 且 radius 可读写', ripple instanceof Drawable && ripple.radius === 24, true);
  ripple.setColor(ColorStateList.valueOf(Color.BLUE));

  const box = new LinearLayout(activity);
  box.clipToOutline = true;
  box.background = grad;
  box.foreground = bd;
  box.backgroundTintList = csl;
  assert('drawing: View.clipToOutline === true', box.clipToOutline, true);
  assert('drawing: View.background === grad', box.background, grad);
  assert('drawing: View.foreground === bd', box.foreground, bd);
  assert('drawing: View.backgroundTintList === csl', box.backgroundTintList, csl);
  activity.setContentView(box);
}
