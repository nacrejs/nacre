// Paths and shape layers: UIBezierPath + CAShapeLayer.
//
// The two core facts this step checks:
//   - A path is only about shape; line width, line caps and the like are **on the layer**, not on
//     the path
//   - The object written into CAShapeLayer.path is handed back as is (the JS side keeps a mirror),
//     but native stores a copy, so changing that path afterwards doesn't change the layer

import { enumIgnored, ENUM_IGNORED } from '../support.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepShapes(ctx) {
  const { assert, vc } = ctx;
  console.log('--- UIBezierPath：路径 ---');

  // ---- Empty path ----
  const empty = new UIBezierPath();
  assert('new UIBezierPath() 建得出来', empty instanceof UIBezierPath, true);
  assert('空路径 isEmpty', empty.isEmpty, true);
  assert('空路径的 currentPoint 是原点', '' + empty.currentPoint, 'CGPoint(0, 0)');
  assert('默认不用 evenOdd', empty.usesEvenOddFillRule, false);
  empty.usesEvenOddFillRule = true;
  assert('usesEvenOddFillRule 写得进去', empty.usesEvenOddFillRule, true);

  // ---- Drawing our own ----
  const line = new UIBezierPath();
  line.moveToPoint(new CGPoint(0, 60));
  assert('moveToPoint 之后不再是空的', line.isEmpty, false);
  assert('currentPoint 跟着走', '' + line.currentPoint, 'CGPoint(0, 60)');
  line.addLineToPoint(new CGPoint(40, 20));
  line.addLineToPoint(new CGPoint(80, 50));
  assert('画完三点的 currentPoint', '' + line.currentPoint, 'CGPoint(80, 50)');
  // bounds is computed from the path itself, not including the line width
  assert('bounds 包住整条折线',
         line.bounds.x + '/' + line.bounds.y + '/' +
         line.bounds.width + '/' + line.bounds.height, '0/20/80/40');

  const curved = new UIBezierPath();
  curved.moveToPoint(new CGPoint(0, 0));
  curved.addCurveToPoint(new CGPoint(100, 0), {
    controlPoint1: new CGPoint(30, -40),
    controlPoint2: new CGPoint(70, 40),
  });
  assert('三次贝塞尔之后 currentPoint', '' + curved.currentPoint, 'CGPoint(100, 0)');
  curved.addQuadCurveToPoint(new CGPoint(150, 0), { controlPoint: new CGPoint(125, 30) });
  assert('二次贝塞尔之后 currentPoint', '' + curved.currentPoint, 'CGPoint(150, 0)');

  // ---- Ready-made shapes ----
  const rect = UIBezierPath.bezierPathWithRect(new CGRect(10, 20, 30, 40));
  assert('矩形路径的 bounds', '' + rect.bounds, 'CGRect(10, 20, 30, 40)');
  const oval = UIBezierPath.bezierPathWithOvalInRect(new CGRect(0, 0, 50, 50));
  assert('椭圆路径的 bounds', '' + oval.bounds, 'CGRect(0, 0, 50, 50)');
  const rounded = UIBezierPath.bezierPathWithRoundedRect(
    new CGRect(0, 0, 60, 60), { cornerRadius: 8 });
  assert('圆角矩形的 bounds', '' + rounded.bounds, 'CGRect(0, 0, 60, 60)');
  const picked = UIBezierPath.bezierPathWithRoundedRect(new CGRect(0, 0, 60, 60), {
    byRoundingCorners: ['topLeft', 'bottomRight'],
    cornerRadii: new CGSize(12, 12),
  });
  assert('挑角的圆角矩形也建得出来', picked.isEmpty, false);
  // A semicircle: 0 radians is straight to the right, going clockwise to π
  const arc = UIBezierPath.bezierPathWithArcCenter(new CGPoint(50, 50), {
    radius: 50, startAngle: 0, endAngle: Math.PI, clockwise: true,
  });
  assert('半圆弧的 bounds 宽是直径', arc.bounds.width, 100);

  try {
    // @ts-expect-error neither form given
    UIBezierPath.bezierPathWithRoundedRect(new CGRect(0, 0, 10, 10), {});
    console.log('  ✗ 圆角矩形不给选项居然通过了');
  } catch (e) {
    assert('圆角矩形不给选项就抛', e instanceof TypeError, true);
  }
  try {
    UIBezierPath.bezierPathWithRoundedRect(new CGRect(0, 0, 10, 10), {
      // @ts-expect-error only those four corner names
      byRoundingCorners: ['topLeading'], cornerRadii: new CGSize(2, 2),
    });
    console.log('  ✗ 不认识的角名居然通过了');
  } catch (e) {
    const message = e instanceof Error ? e.message : '';
    assert('不认识的角名当场抛', e instanceof TypeError, true);
    assert('错误里把四个角列出来了', message.includes('topLeft'), true);
  }
  try {
    // @ts-expect-error all four options are required; there are no defaults
    UIBezierPath.bezierPathWithArcCenter(new CGPoint(0, 0), { radius: 5 });
    console.log('  ✗ 圆弧缺选项居然通过了');
  } catch (e) {
    const message = e instanceof Error ? e.message : '';
    assert('圆弧缺选项就抛', e instanceof TypeError, true);
    assert('错误点名缺的是哪个', message.includes('startAngle'), true);
  }

  // ---- Querying it / changing it ----
  const box = UIBezierPath.bezierPathWithRect(new CGRect(0, 0, 100, 100));
  assert('containsPoint：里面', box.containsPoint(new CGPoint(50, 50)), true);
  assert('containsPoint：外面', box.containsPoint(new CGPoint(150, 50)), false);
  // Transformed in place; no new path returned
  box.applyTransform(CGAffineTransform.translation(10, 0));
  assert('applyTransform 就地平移', box.bounds.x, 10);

  const joined = UIBezierPath.bezierPathWithRect(new CGRect(0, 0, 10, 10));
  joined.appendPath(UIBezierPath.bezierPathWithRect(new CGRect(90, 0, 10, 10)));
  assert('appendPath 之后 bounds 扩大', joined.bounds.width, 100);

  const back = joined.bezierPathByReversingPath();
  assert('反转给的是另一条路径', back === joined, false);
  assert('反转不改形状', '' + back.bounds, '' + joined.bounds);

  joined.removeAllPoints();
  assert('removeAllPoints 之后空了', joined.isEmpty, true);

  console.log('--- CAShapeLayer：画出来 ---');

  // ---- Defaults. All checked against the header comments ----
  const shape = new CAShapeLayer();
  assert('new CAShapeLayer() 建得出来', shape instanceof CAShapeLayer, true);
  assert('CAShapeLayer 也是 CALayer', shape instanceof CALayer, true);
  assert('默认没有路径', shape.path, null);
  // A color nobody wrote has no declared string, so one is composed from its facts
  assert('默认 fillColor 是 UIColor（不是透明）', shape.fillColor instanceof UIColor, true);
  assert('默认没有描边色', shape.strokeColor, null);
  assert('默认 fillRule', shape.fillRule, 'nonZero');
  assert('默认 lineWidth', shape.lineWidth, 1);
  assert('默认 lineCap', shape.lineCap, 'butt');
  assert('默认 lineJoin', shape.lineJoin, 'miter');
  assert('默认 miterLimit', shape.miterLimit, 10);
  assert('默认 strokeStart', shape.strokeStart, 0);
  assert('默认 strokeEnd', shape.strokeEnd, 1);
  assert('默认是实线', shape.lineDashPattern, null);
  assert('默认 lineDashPhase', shape.lineDashPhase, 0);

  // ---- The identity of path ----
  shape.path = line;
  assert('写进去的路径原样还回来', shape.path === line, true);
  assert('读两次还是同一个', shape.path === shape.path, true);
  // Native stores a **copy**: changing that path doesn't change the layer
  const beforeLen = line.bounds.width;
  line.addLineToPoint(new CGPoint(300, 50));
  assert('改路径之后 JS 这边的 bounds 变了', line.bounds.width > beforeLen, true);
  shape.path = null;
  assert('path 设成 null 读回来是 null', shape.path, null);

  // ---- Writing properties ----
  shape.fillRule = 'evenOdd';
  assert('fillRule 写得进去', shape.fillRule, 'evenOdd');
  shape.lineCap = 'round';
  assert('lineCap 写得进去', shape.lineCap, 'round');
  shape.lineJoin = 'bevel';
  assert('lineJoin 写得进去', shape.lineJoin, 'bevel');
  shape.lineDashPattern = [4, 2];
  assert('虚线往返', shape.lineDashPattern?.join(','), '4,2');
  shape.lineDashPattern = null;
  assert('虚线能设回实线', shape.lineDashPattern, null);
  shape.strokeColor = UIColor.systemPinkColor;
  assert('描边色读回 UIColor', shape.strokeColor instanceof UIColor, true);
  shape.fillColor = null;
  assert('填充色能设成 null', shape.fillColor, null);

  for (const [key, bad, expected] of /** @type {[string, string, string][]} */ ([
    ['fillRule', 'evenodd', 'evenOdd'],
    ['lineCap', 'flat', 'butt'],
    ['lineJoin', 'sharp', 'miter'],
  ])) {
    assert(key + ' 写错：不抛、值不变', enumIgnored(() => {
      /** @type {any} */ (shape)[key] = bad;
    }, () => /** @type {any} */ (shape)[key]), ENUM_IGNORED);
  }
  // Elements are converted with Number(): '4' is 4; only ones that can't be converted throw
  // @ts-expect-error the type definition still only accepts numbers; the runtime converts
  shape.lineDashPattern = ['4', 2];
  assert("lineDashPattern 的元素给数字字符串：按数用",
         String(shape.lineDashPattern), '4,2');
  try {
    // @ts-expect-error can't be converted to a number
    shape.lineDashPattern = ['dash'];
    console.log('  ✗ 转不出数的虚线段居然通过了');
  } catch (e) {
    assert('lineDashPattern 的元素转不出数就抛', e instanceof TypeError, true);
  }

  // ---- On screen: a polyline + a sector ----
  //
  // Like other sublayers, a shape layer's frame has to be set by hand; path's coordinates are
  // **points in the layer's own coordinate system**, unrelated to the frame's size
  const card = new UIView();
  card.frame = new CGRect(16, 0, 150, 90);
  card.backgroundColor = UIColor.secondarySystemBackgroundColor;
  card.layer.cornerRadius = 10;
  ctx.section('CAShapeLayer + UIBezierPath：折线和扇形', 90).addSubview(card);

  const poly = new UIBezierPath();
  poly.moveToPoint(new CGPoint(12, 70));
  poly.addLineToPoint(new CGPoint(34, 34));
  poly.addLineToPoint(new CGPoint(52, 52));
  poly.addLineToPoint(new CGPoint(74, 16));
  const stroke = new CAShapeLayer();
  stroke.path = poly;
  stroke.fillColor = null;          // without this the whole thing is filled black
  stroke.strokeColor = UIColor.systemBlueColor;
  stroke.lineWidth = 3;
  stroke.lineCap = 'round';
  stroke.lineJoin = 'round';
  stroke.frame = card.bounds;
  card.layer.addSublayer(stroke);

  // The sector: center → arc → back to center → close
  const center = new CGPoint(112, 45);
  const pie = new UIBezierPath();
  pie.moveToPoint(center);
  pie.addArcWithCenter(center, {
    radius: 28, startAngle: -Math.PI / 2, endAngle: Math.PI / 3, clockwise: true,
  });
  pie.closePath();
  const wedge = new CAShapeLayer();
  wedge.path = pie;
  wedge.fillColor = UIColor.systemOrangeColor;
  wedge.frame = card.bounds;
  card.layer.addSublayer(wedge);

  assert('卡片上挂了两个形状图层', card.layer.sublayers.length, 2);
  assert('形状图层从 sublayers 读回来还是 CAShapeLayer',
         card.layer.sublayers[0] instanceof CAShapeLayer, true);
}
