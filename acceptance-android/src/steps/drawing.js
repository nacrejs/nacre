// Vector drawing on Android: Canvas (backed by a mutable software Bitmap), Paint, Path, and Shader
// (LinearGradient, RadialGradient, SweepGradient, BitmapShader).
//
// All coordinates and lengths are in px (matching Bitmap's pixel grid). Colors use CSS syntax;
// property writes log a warning and keep the old value on unknown color/enum strings, while method
// and constructor arguments throw TypeError.

import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The screen pixel at (fx, fy), fractions of the screen's width and height: "r,g,b", or null if the
 * test server can't tell
 * @param {number} fx @param {number} fy
 */
async function pixel(fx, fy) {
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/pixel?fx=' + fx + '&fy=' + fy);
    if (!res.ok) return null;
    const p = /** @type {{ r: number, g: number, b: number }} */ (await res.json());
    return [p.r, p.g, p.b].join(',');
  } catch {
    return null;
  }
}

/**
 * What was thrown: "没抛" if nothing was thrown, otherwise the error's name
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/**
 * Parse `#rrggbb` or `#rrggbbaa` into `[r, g, b]`.
 * @param {string} hex
 * @returns {[number, number, number]}
 */
function rgbOf(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepDrawing(ctx) {
  const { assert } = ctx;
  const g = /** @type {any} */ (globalThis);
  /** @type {any} */
  let bad;

  console.log('  --- 矢量绘制：类 ---');
  for (const name of ['Canvas', 'Paint', 'Path', 'Shader', 'LinearGradient', 'RadialGradient', 'SweepGradient',
    'BitmapShader']) {
    assert(name + ' 在全局', typeof g[name], 'function');
  }
  assert('new Shader() 抽象类抛 TypeError', thrown(() => new /** @type {any} */ (Shader)()), 'TypeError');
  class BadShader extends Shader {}
  assert('直接继承 Shader 构造抛 TypeError', thrown(() => new BadShader()), 'TypeError');

  // ===== Paint =====
  console.log('  --- 矢量绘制：Paint ---');
  const paint = new Paint();
  assert('new Paint()', paint instanceof Paint, true);
  assert('Paint.color 默认黑色', paint.color, '#000000');
  assert('Paint.alpha 默认 1', paint.alpha, 1);
  assert('Paint.style 默认 fill', paint.style, 'fill');
  assert('Paint.strokeWidth 默认 0', paint.strokeWidth, 0);
  assert('Paint.strokeCap 默认 butt', paint.strokeCap, 'butt');
  assert('Paint.strokeJoin 默认 miter', paint.strokeJoin, 'miter');
  assert('Paint.strokeMiter 默认 4', paint.strokeMiter, 4);
  const defaultAA = paint.isAntiAlias;
  const defaultFB = paint.isFilterBitmap;
  assert('Paint.isAntiAlias 默认布尔（Pixel 6 为 true）', typeof defaultAA, 'boolean');
  assert('Paint.isDither 默认 false', paint.isDither, false);
  assert('Paint.isFilterBitmap 默认布尔（Pixel 6 为 true）', typeof defaultFB, 'boolean');
  assert('Paint.shader 默认 null', paint.shader, null);
  assert('Paint.blendMode 默认 null', paint.blendMode, null);
  assert('Paint.textSize 默认 12', paint.textSize, 12);
  assert('Paint.textAlign 默认 left', paint.textAlign, 'left');
  assert('Paint.typeface 默认 null', paint.typeface, null);
  assert('Paint.letterSpacing 默认 0', paint.letterSpacing, 0);
  assert('Paint.isFakeBoldText 默认 false', paint.isFakeBoldText, false);
  assert('Paint.isUnderlineText 默认 false', paint.isUnderlineText, false);
  assert('Paint.isStrikeThruText 默认 false', paint.isStrikeThruText, false);

  paint.color = '#ff3366';
  assert('Paint.color 读回十六进制', paint.color, '#ff3366');
  paint.color = 'not-a-color';
  assert('Paint.color 写错警告忽略保持原值', paint.color, '#ff3366');
  paint.alpha = 0.5;
  assert('Paint.alpha 约 0.5', Math.abs(paint.alpha - 0.5) < 0.02, true);
  assert('Paint.color 反映更新后的 alpha', paint.color.startsWith('#ff3366'), true);
  assert('Paint.alpha > 1 抛 RangeError', thrown(() => { paint.alpha = 1.1; }), 'RangeError');
  assert('Paint.alpha < 0 抛 RangeError', thrown(() => { paint.alpha = -0.1; }), 'RangeError');
  bad = 'abc';
  assert('Paint.alpha 非数抛 TypeError', thrown(() => { paint.alpha = bad; }), 'TypeError');

  for (const s of /** @type {const} */ (['stroke', 'fillAndStroke', 'fill'])) {
    paint.style = s;
    assert('Paint.style = ' + s, paint.style, s);
  }
  paint.style = /** @type {any} */ ('dotted');
  assert('Paint.style 写错保持 fill', paint.style, 'fill');

  for (const cap of /** @type {const} */ (['round', 'square', 'butt'])) {
    paint.strokeCap = cap;
    assert('Paint.strokeCap = ' + cap, paint.strokeCap, cap);
  }
  paint.strokeCap = /** @type {any} */ ('flat');
  assert('Paint.strokeCap 写错保持 butt', paint.strokeCap, 'butt');

  for (const join of /** @type {const} */ (['round', 'bevel', 'miter'])) {
    paint.strokeJoin = join;
    assert('Paint.strokeJoin = ' + join, paint.strokeJoin, join);
  }
  paint.strokeJoin = /** @type {any} */ ('arc');
  assert('Paint.strokeJoin 写错保持 miter', paint.strokeJoin, 'miter');

  paint.strokeWidth = 6.5;
  assert('Paint.strokeWidth 读回 6.5', paint.strokeWidth, 6.5);
  assert('Paint.strokeWidth 负数抛 RangeError', thrown(() => { paint.strokeWidth = -1; }), 'RangeError');
  paint.strokeMiter = 8;
  assert('Paint.strokeMiter 读回 8', paint.strokeMiter, 8);
  assert('Paint.strokeMiter 负数抛 RangeError', thrown(() => { paint.strokeMiter = -0.5; }), 'RangeError');

  paint.isAntiAlias = !defaultAA;
  assert('Paint.isAntiAlias 可翻转', paint.isAntiAlias, !defaultAA);
  paint.isAntiAlias = true;
  paint.isDither = true;
  paint.isFilterBitmap = !defaultFB;
  assert('Paint.isFilterBitmap 可翻转', paint.isFilterBitmap, !defaultFB);
  paint.isFilterBitmap = true;
  paint.isFakeBoldText = true;
  paint.isUnderlineText = true;
  paint.isStrikeThruText = true;
  assert('Paint 布尔标记读回 true',
         paint.isAntiAlias && paint.isDither && paint.isFilterBitmap &&
           paint.isFakeBoldText && paint.isUnderlineText && paint.isStrikeThruText, true);

  paint.textSize = 24;
  assert('Paint.textSize 读回 24', paint.textSize, 24);
  assert('Paint.textSize <= 0 抛 RangeError', thrown(() => { paint.textSize = 0; }), 'RangeError');
  for (const align of /** @type {const} */ (['center', 'right', 'left'])) {
    paint.textAlign = align;
    assert('Paint.textAlign = ' + align, paint.textAlign, align);
  }
  paint.textAlign = /** @type {any} */ ('justify');
  assert('Paint.textAlign 写错保持 left', paint.textAlign, 'left');

  paint.letterSpacing = 0.25;
  assert('Paint.letterSpacing 读回 0.25', paint.letterSpacing, 0.25);

  paint.typeface = Typeface.MONOSPACE;
  assert('Paint.typeface 读回 MONOSPACE', paint.typeface === Typeface.MONOSPACE, true);
  assert('Paint.typeface 写非 Typeface 抛 TypeError', thrown(() => { paint.typeface = /** @type {any} */ ('mono'); }), 'TypeError');
  paint.typeface = null;
  assert('Paint.typeface 写 null 清除', paint.typeface, null);

  paint.blendMode = 'multiply';
  assert('Paint.blendMode 读回 multiply', paint.blendMode, 'multiply');
  paint.blendMode = /** @type {any} */ ('bogus');
  assert('Paint.blendMode 写错保持 multiply', paint.blendMode, 'multiply');
  paint.blendMode = null;
  assert('Paint.blendMode 写 null 清除', paint.blendMode, null);

  const wHello = paint.measureText('Hello');
  const wEmpty = paint.measureText('');
  assert('measureText 返回正数且空串为 0', wHello > 0 && wEmpty === 0, true);
  assert('measureText 缺参数抛 TypeError', thrown(() => /** @type {any} */ (paint).measureText()), 'TypeError');
  const fm = paint.getFontMetrics();
  assert('getFontMetrics 返回冻结对象且 ascent < 0 < descent',
         Object.isFrozen(fm) && fm.top <= fm.ascent && fm.ascent < 0 && fm.descent > 0 && fm.bottom >= fm.descent &&
           typeof fm.leading === 'number', true);

  paint.setShadowLayer({ radius: 4, dx: 2, dy: 2, color: '#00000080' });
  paint.setShadowLayer(null);
  assert('setShadowLayer 缺参数抛 TypeError', thrown(() => /** @type {any} */ (paint).setShadowLayer()), 'TypeError');
  assert('setShadowLayer radius 负数抛 RangeError',
         thrown(() => paint.setShadowLayer({ radius: -1, dx: 0, dy: 0, color: '#000' })), 'RangeError');
  assert('setShadowLayer 错颜色抛 TypeError',
         thrown(() => paint.setShadowLayer({ radius: 2, dx: 0, dy: 0, color: 'bad' })), 'TypeError');

  // ===== Shaders =====
  console.log('  --- 矢量绘制：Shader ---');
  const linear = new LinearGradient({
    x0: 0, y0: 0, x1: 20, y1: 0,
    colors: ['#ff0000', '#0000ff'],
    tileMode: 'clamp',
  });
  assert('LinearGradient instanceof Shader', linear instanceof Shader, true);
  const linearStops = new LinearGradient({
    x0: 0, y0: 0, x1: 20, y1: 0,
    colors: [{ color: '#ff0000', offset: 0 }, { color: '#00ff00', offset: 0.5 }, { color: '#0000ff', offset: 1 }],
  });
  assert('LinearGradient stops 构造成功', linearStops instanceof LinearGradient, true);
  assert('LinearGradient 缺参数抛 TypeError', thrown(() => new /** @type {any} */ (LinearGradient)()), 'TypeError');
  assert('LinearGradient 少于 2 个颜色抛 RangeError',
         thrown(() => new LinearGradient({ x0: 0, y0: 0, x1: 10, y1: 0, colors: ['#ff0000'] })), 'RangeError');
  assert('LinearGradient 混写颜色和 stop 抛 TypeError',
         thrown(() => new LinearGradient({ x0: 0, y0: 0, x1: 10, y1: 0, colors: /** @type {any} */ (['#ff0000', { color: '#0000ff', offset: 1 }]) })),
         'TypeError');
  assert('LinearGradient 错颜色抛 TypeError',
         thrown(() => new LinearGradient({ x0: 0, y0: 0, x1: 10, y1: 0, colors: ['redish', '#0000ff'] })), 'TypeError');
  assert('LinearGradient 错 tileMode 抛 TypeError',
         thrown(() => new LinearGradient({ x0: 0, y0: 0, x1: 10, y1: 0, colors: ['#ff0000', '#0000ff'], tileMode: /** @type {any} */ ('wrap') })),
         'TypeError');

  const radial = new RadialGradient({ centerX: 10, centerY: 10, radius: 10, colors: ['#ff0000', '#0000ff'] });
  assert('RadialGradient instanceof Shader', radial instanceof Shader, true);
  assert('RadialGradient radius <= 0 抛 RangeError',
         thrown(() => new RadialGradient({ centerX: 0, centerY: 0, radius: 0, colors: ['#ff0000', '#0000ff'] })), 'RangeError');

  const sweep = new SweepGradient({ centerX: 10, centerY: 10, colors: ['#ff0000', '#00ff00', '#0000ff'] });
  assert('SweepGradient instanceof Shader', sweep instanceof Shader, true);
  assert('SweepGradient 少于 2 颜色抛 RangeError',
         thrown(() => new SweepGradient({ centerX: 10, centerY: 10, colors: ['#ff0000'] })), 'RangeError');

  const shaderTile = Bitmap.createBitmap({ width: 4, height: 4 });
  shaderTile.eraseColor('#00ff00');
  const bmpShader = new BitmapShader(shaderTile, { tileModeX: 'repeat', tileModeY: 'mirror' });
  assert('BitmapShader instanceof Shader', bmpShader instanceof Shader, true);
  const recycledForShader = Bitmap.createBitmap({ width: 2, height: 2 });
  recycledForShader.recycle();
  assert('BitmapShader 传已回收 Bitmap 抛 InvalidStateError',
         thrown(() => new BitmapShader(recycledForShader)), 'InvalidStateError');
  assert('BitmapShader 传非 Bitmap 抛 TypeError',
         thrown(() => new BitmapShader(/** @type {any} */ ({}))), 'TypeError');

  paint.shader = linear;
  assert('Paint.shader 读回传入实例', paint.shader === linear, true);
  assert('Paint.shader 写非 Shader 抛 TypeError', thrown(() => { paint.shader = /** @type {any} */ ({}); }), 'TypeError');
  paint.reset();
  const rp = /** @type {Paint} */ (paint);
  assert('Paint.reset() 后恢复默认且 shader/blendMode/typeface 清零',
         rp.color === '#000000' && rp.alpha === 1 && rp.style === 'fill' && rp.shader === null &&
           rp.blendMode === null && rp.typeface === null &&
           rp.isAntiAlias === defaultAA && rp.isFilterBitmap === defaultFB, true);

  // ===== Path =====
  console.log('  --- 矢量绘制：Path ---');
  const path = new Path();
  assert('new Path()', path instanceof Path && path.isEmpty === true && path.fillType === 'winding', true);
  path.fillType = 'evenOdd';
  assert('Path.fillType = evenOdd', path.fillType, 'evenOdd');
  path.fillType = /** @type {any} */ ('bogus');
  assert('Path.fillType 写错保持 evenOdd', path.fillType, 'evenOdd');
  path.fillType = 'winding';

  path.moveTo(10, 10);
  path.rMoveTo(0, 0);
  path.lineTo(30, 10);
  path.rLineTo(0, 20);
  path.close();
  assert('加线段后 Path.isEmpty 为 false', path.isEmpty, false);
  const b1 = path.computeBounds();
  assert('computeBounds 返回冻结包围盒',
         Object.isFrozen(b1) && b1.left === 10 && b1.top === 10 && b1.right === 30 && b1.bottom === 30, true);

  const curvePath = new Path();
  curvePath.moveTo(0, 0);
  curvePath.quadTo(10, 20, 20, 0);
  curvePath.rQuadTo(5, -10, 10, 0);
  curvePath.cubicTo(30, 0, 35, 10, 40, 10);
  curvePath.rCubicTo(2, 2, 4, 2, 5, 0);
  curvePath.arcTo({ left: 0, top: 0, right: 20, bottom: 20 }, 0, 90, { forceMoveTo: true });
  curvePath.addOval({ left: 2, top: 2, right: 18, bottom: 18 }, { direction: 'ccw' });
  curvePath.addArc({ left: 0, top: 0, right: 10, bottom: 10 }, 0, 180);
  const merged = new Path();
  merged.addPath(curvePath, { dx: 1, dy: 2 });
  assert('曲线/圆弧/addOval/addArc/addPath 正常构造', merged.isEmpty, false);
  assert('Path.moveTo 缺参数抛 TypeError', thrown(() => /** @type {any} */ (path).moveTo(1)), 'TypeError');
  assert('Path.addPath 传非 Path 抛 TypeError', thrown(() => path.addPath(/** @type {any} */ ({}))), 'TypeError');

  const pathCopy = new Path(path);
  assert('Path 拷贝构造独立于原路径', pathCopy.computeBounds().right, 30);
  pathCopy.offset(5, 5);
  assert('offset 后拷贝包围盒平移、原路径不变',
         pathCopy.computeBounds().left === 15 && path.computeBounds().left === 10, true);
  assert('new Path(非 Path) 抛 TypeError', thrown(() => new Path(/** @type {any} */ (123))), 'TypeError');

  path.reset();
  assert('reset() 后 isEmpty 为 true', path.isEmpty, true);
  path.addRect({ left: 0, top: 0, right: 20, bottom: 20 }, { direction: 'cw' });
  const otherPath = new Path();
  otherPath.addCircle(20, 10, 10);
  const opOk = path.op(otherPath, 'union');
  assert('Path.op union 返回 true 且合并后 right === 30', opOk === true && path.computeBounds().right === 30, true);
  assert('Path.op 无效操作抛 TypeError', thrown(() => path.op(otherPath, /** @type {any} */ ('merge'))), 'TypeError');

  path.rewind();
  path.addRoundRect({ left: 0, top: 0, right: 20, bottom: 20 }, [4, 4]);
  assert('addRoundRect 支持 2 个半径', path.computeBounds().right, 20);
  path.addRoundRect({ left: 0, top: 0, right: 20, bottom: 20 }, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert('addRoundRect 传 3 个半径抛 RangeError',
         thrown(() => path.addRoundRect({ left: 0, top: 0, right: 20, bottom: 20 }, [1, 2, 3])), 'RangeError');
  assert('addCircle 负半径抛 RangeError', thrown(() => path.addCircle(0, 0, -1)), 'RangeError');

  // ===== Canvas: construction & pixel rendering =====
  console.log('  --- 矢量绘制：Canvas ---');
  const immutableBmp = shaderTile.copy({ isMutable: false });
  assert('immutable Bitmap 建 Canvas 抛 NoModificationAllowedError',
         thrown(() => new Canvas(immutableBmp)), 'NoModificationAllowedError');
  const hwBmp = shaderTile.copy({ config: 'hardware' });
  assert('hardware Bitmap 建 Canvas 抛 InvalidStateError',
         thrown(() => new Canvas(hwBmp)), 'InvalidStateError');
  assert('recycled Bitmap 建 Canvas 抛 InvalidStateError',
         thrown(() => new Canvas(recycledForShader)), 'InvalidStateError');
  assert('new Canvas() 传非 Bitmap 抛 TypeError',
         thrown(() => new Canvas(/** @type {any} */ ({}))), 'TypeError');

  const target = Bitmap.createBitmap({ width: 40, height: 40 });
  const canvas = new Canvas(target);
  assert('Canvas width/height 与 Bitmap 一致', canvas.width === 40 && canvas.height === 40, true);
  assert('Canvas 初始 saveCount 为 1', canvas.saveCount, 1);

  canvas.drawColor('#000000');
  assert('drawColor 涂黑背景', target.getPixel(5, 5), '#000000');

  // save / translate / clipRect / drawRect / restore
  const pRed = new Paint();
  pRed.color = '#ff0000';
  const saved = canvas.save();
  assert('save() 返回当前栈深 1 并使 saveCount 为 2', saved === 1 && canvas.saveCount === 2, true);
  canvas.translate(10, 10);
  canvas.clipRect({ left: 0, top: 0, right: 10, bottom: 10 });
  canvas.drawRect({ left: 0, top: 0, right: 20, bottom: 20 }, pRed);
  canvas.restore();
  assert('restore() 后 saveCount 回到 1', canvas.saveCount, 1);
  assert('clipRect 裁掉超出 (20,20) 的红色、保留矩形内红像素',
         target.getPixel(15, 15) === '#ff0000' && target.getPixel(25, 25) === '#000000', true);

  // drawCircle + anti-alias off for crisp edge check
  const pGreen = new Paint();
  pGreen.color = '#00ff00';
  canvas.drawCircle(30, 30, 6, pGreen);
  assert('drawCircle 填充圆心绿色', target.getPixel(30, 30), '#00ff00');

  // drawPath
  const tri = new Path();
  tri.moveTo(2, 30);
  tri.lineTo(12, 30);
  tri.lineTo(7, 38);
  tri.close();
  const pBlue = new Paint();
  pBlue.color = '#0000ff';
  canvas.drawPath(tri, pBlue);
  assert('drawPath 填充三角形内部蓝色', target.getPixel(7, 32), '#0000ff');

  // drawLine (horizontal line)
  const pWhite = new Paint();
  pWhite.color = '#ffffff';
  pWhite.style = 'stroke';
  pWhite.strokeWidth = 2;
  canvas.drawLine(0, 2, 10, 2, pWhite);
  assert('drawLine 画白线', target.getPixel(5, 2), '#ffffff');

  // Gradient & BitmapShader fills
  const pGrad = new Paint();
  pGrad.shader = new LinearGradient({ x0: 0, y0: 0, x1: 40, y1: 0, colors: ['#ff0000', '#0000ff'] });
  canvas.drawRect({ left: 0, top: 0, right: 40, bottom: 6 }, pGrad);
  const [lgR, , lgB] = rgbOf(target.getPixel(0, 3));
  const [rgR, , rgB] = rgbOf(target.getPixel(39, 3));
  assert('LinearGradient 左边偏红、右边偏蓝', lgR > 200 && lgB < 50 && rgB > 200 && rgR < 50, true);

  pGrad.shader = radial;
  canvas.drawRect({ left: 0, top: 0, right: 20, bottom: 20 }, pGrad);
  const [radCR, , radCB] = rgbOf(target.getPixel(10, 10));
  const [radER, , radEB] = rgbOf(target.getPixel(19, 10));
  assert('RadialGradient 中心偏红、边缘偏蓝', radCR > 200 && radCB < 50 && radEB > 200 && radER < 50, true);
  pGrad.shader = sweep;
  canvas.drawCircle(10, 10, 8, pGrad);
  pGrad.shader = bmpShader;
  canvas.drawRect({ left: 0, top: 0, right: 12, bottom: 12 }, pGrad);
  assert('BitmapShader 平铺绿色纹理', target.getPixel(10, 10), '#00ff00');

  // Transformations, clipping, primitives & text
  canvas.drawColor('#000000');
  canvas.save();
  canvas.scale(2, 2, { px: 0, py: 0 });
  canvas.rotate(0, { px: 0, py: 0 });
  canvas.skew(0, 0);
  canvas.clipOutRect({ left: 10, top: 10, right: 20, bottom: 20 });
  canvas.drawPoint(2, 2, pWhite);
  canvas.drawRoundRect({ left: 1, top: 1, right: 8, bottom: 8 }, 1, 1, pGreen);
  canvas.drawOval({ left: 1, top: 1, right: 8, bottom: 8 }, pBlue);
  canvas.drawArc({ left: 1, top: 1, right: 8, bottom: 8 }, 0, 180, true, pRed);
  canvas.restore();

  const clipRegion = new Path();
  clipRegion.addCircle(20, 20, 10);
  canvas.save();
  assert('clipPath 返回 boolean', typeof canvas.clipPath(clipRegion), 'boolean');
  assert('clipOutPath 返回 boolean', typeof canvas.clipOutPath(tri), 'boolean');
  canvas.restore();

  const pText = new Paint();
  pText.color = '#ffffff';
  pText.textSize = 16;
  canvas.drawText('Hi', 4, 24, pText);
  const textLine = new Path();
  textLine.moveTo(2, 34);
  textLine.lineTo(38, 34);
  canvas.drawTextOnPath('N', textLine, pText, { hOffset: 0, vOffset: 0 });
  assert('drawText/drawTextOnPath/drawRoundRect 执行无报错', target.getPixel(6, 6) !== '#000000', true);

  canvas.drawBitmapRect(shaderTile, { x: 0, y: 0, width: 4, height: 4 }, { left: 20, top: 20, right: 28, bottom: 28 }, null);
  assert('drawBitmapRect 绘制局部贴图到目标区域', target.getPixel(24, 24), '#00ff00');
  assert('Canvas.drawBitmapRect 传 hardware Bitmap 抛 InvalidStateError',
         thrown(() => canvas.drawBitmapRect(hwBmp, null, { left: 0, top: 0, right: 4, bottom: 4 })), 'InvalidStateError');
  assert('Path.moveTo(NaN, 0) 抛 TypeError', thrown(() => path.moveTo(NaN, 0)), 'TypeError');
  assert('Canvas.restoreToCount(Infinity) 抛 TypeError', thrown(() => canvas.restoreToCount(Infinity)), 'TypeError');

  // drawColor clear
  canvas.drawColor('#00000000', { mode: 'clear' });
  assert("drawColor('#00000000', { mode: 'clear' }) 清空整张画布", target.getPixel(15, 15), '#00000000');

  // saveLayer / restoreToCount
  const s1 = canvas.save();
  const s2 = canvas.saveLayer(null, { left: 0, top: 0, right: 40, bottom: 40 });
  assert('saveLayer 增加栈深', s2 > s1 && canvas.saveCount === 3, true);
  canvas.restoreToCount(s1);
  assert('restoreToCount 退回到初始层', canvas.saveCount, 1);
  assert('restoreToCount(0) 抛 RangeError', thrown(() => canvas.restoreToCount(0)), 'RangeError');

  // Canvas drawing with hardware source Bitmap is rejected cleanly
  assert('Canvas.drawBitmap 传 hardware Bitmap 抛 InvalidStateError',
         thrown(() => canvas.drawBitmap(hwBmp, 0, 0)), 'InvalidStateError');
  // Canvas.drawBitmap software source Bitmap succeeds
  canvas.drawBitmap(shaderTile, 2, 2);
  assert('Canvas.drawBitmap 画软件位图成功', target.getPixel(3, 3), '#00ff00');

  // Recycle target invalidates Canvas calls
  const doomedBmp = Bitmap.createBitmap({ width: 8, height: 8 });
  const doomedCanvas = new Canvas(doomedBmp);
  doomedBmp.recycle();
  assert('Bitmap 回收后 Canvas.drawColor 抛 InvalidStateError',
         thrown(() => doomedCanvas.drawColor('#ff0000')), 'InvalidStateError');

  // Live screen redraw verification when Canvas draws into a displayed Bitmap
  const activity = ctx.activity;
  if (activity !== undefined) {
    const shown = Bitmap.createBitmap({ width: 8, height: 8 });
    const shownCanvas = new Canvas(shown);
    shownCanvas.drawColor('#ff0000');
    const view = new ImageView();
    view.scaleType = 'fitXY';
    const d = new BitmapDrawable(shown);
    d.isFilterBitmap = false;
    view.drawable = d;
    view.layout = { width: 'matchParent', height: 'matchParent' };
    const prev = activity.contentView;
    activity.contentView = view;
    await sleep(600);
    assert('Canvas 画完放上屏幕一开始是红色', await pixel(0.5, 0.5), '255,0,0');

    const pYellow = new Paint();
    pYellow.color = '#ffff00';
    shownCanvas.drawRect({ left: 0, top: 0, right: 8, bottom: 8 }, pYellow);
    await sleep(600);
    assert('Canvas 在显示中的 Bitmap 上画黄色后屏幕自动重绘为黄色', await pixel(0.5, 0.5), '255,255,0');
    activity.contentView = prev;
  }

  // Clean up test bitmaps
  immutableBmp.recycle();
  hwBmp.recycle();
  shaderTile.recycle();
  target.recycle();
}
