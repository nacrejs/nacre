// Layers: sublayers you create yourself, and gradients.
//
// The core fact this step checks is that **sublayers don't use Auto Layout**: frame can only be set
// by hand.

import { enumIgnored, ENUM_IGNORED } from '../support.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepGradient(ctx) {
  const { assert, vc } = ctx;
  console.log('--- CALayer：自己建的子图层 ---');

  // ---- CALayer can now be created directly ----
  const plain = new CALayer();
  assert('new CALayer() 建得出来', plain instanceof CALayer, true);
  assert('默认 frame 是 0×0', plain.frame.width, 0);
  assert('默认 opacity 1', plain.opacity, 1);
  assert('默认不隐藏', plain.isHidden, false);
  assert('默认不裁剪', plain.masksToBounds, false);
  assert('默认没有父层', plain.superlayer, null);
  assert('默认没有子层', plain.sublayers.length, 0);
  // The easiest pitfall: a layer's scale defaults to 1, not the screen's 3.
  // It was expected that only self-created layers behave this way, but **measured, view.layer is
  // also 1 here**: the scene has only just connected and hasn't really drawn yet, so UIKit hasn't
  // written the screen scale yet
  assert('自己建的图层 contentsScale 默认 1', plain.contentsScale, 1);
  assert('view.layer 在场景接入时也还是 1', vc.view.layer.contentsScale, 1);

  // ---- Geometry ----
  plain.frame = new CGRect(1, 2, 3, 4);
  assert('frame 写得进去', plain.frame.x + '/' + plain.frame.width, '1/3');
  assert('bounds 跟着 frame 走', plain.bounds.width, 3);
  // The anchor point defaults to the center, so position is the center, not the top-left corner
  assert('position 是中心点', '' + plain.position, 'CGPoint(2.5, 4)');
  plain.position = new CGPoint(10, 10);
  assert('写 position 把 frame 挪走了', plain.frame.x, 8.5);
  plain.zPosition = 5;
  assert('zPosition 写得进去', plain.zPosition, 5);

  // ---- Appearance ----
  plain.opacity = 0.5;
  assert('opacity 写得进去', plain.opacity, 0.5);
  plain.isHidden = true;
  assert('isHidden 写得进去', plain.isHidden, true);
  plain.isHidden = false;
  plain.masksToBounds = true;
  assert('masksToBounds 写得进去', plain.masksToBounds, true);
  plain.contentsScale = 3;
  assert('contentsScale 写得进去', plain.contentsScale, 3);
  plain.backgroundColor = UIColor.systemPinkColor;
  assert('图层背景色读回来是 UIColor 对象', plain.backgroundColor instanceof UIColor, true);
  plain.backgroundColor = null;
  assert('背景色可以清掉', plain.backgroundColor, null);

  // ---- Hierarchy ----
  const host = new CALayer();
  const a = new CALayer();
  const b = new CALayer();
  const c = new CALayer();
  host.addSublayer(a);
  host.addSublayer(b);
  assert('加了两层', host.sublayers.length, 2);
  assert('顺序就是加的顺序', host.sublayers[0] === a, true);
  assert('superlayer 指回去', a.superlayer === host, true);
  assert('superlayer 读两次是同一个包装', a.superlayer === a.superlayer, true);

  host.insertSublayer(c, { atIndex: 0 });
  assert('atIndex 插到最前', host.sublayers[0] === c, true);
  host.insertSublayer(c, { above: b });
  assert('above 把它挪到 b 后面', host.sublayers[2] === c, true);
  host.insertSublayer(c, { below: a });
  assert('below 把它挪到 a 前面',
         host.sublayers.indexOf(c) < host.sublayers.indexOf(a), true);

  c.removeFromSuperlayer();
  assert('移走之后只剩两层', host.sublayers.length, 2);
  assert('移走之后没有父层', c.superlayer, null);

  try {
    // @ts-expect-error one of the three insertion modes has to be chosen
    host.insertSublayer(a, {});
    console.log('  ✗ 空 options 居然通过了');
  } catch (e) {
    assert('insertSublayer 不给插法就抛', e instanceof TypeError, true);
  }
  try {
    // @ts-expect-error the argument isn't a layer
    host.addSublayer(UIColor.redColor);
    console.log('  ✗ 拿颜色当图层居然通过了');
  } catch (e) {
    assert('addSublayer 拿到非图层就抛', e instanceof TypeError, true);
  }

  // ---- Gradient ----
  console.log('--- CAGradientLayer ---');
  const g = new CAGradientLayer();
  assert('渐变层也是 CALayer', g instanceof CALayer, true);
  assert('默认 type 是 axial', g.type, 'axial');
  assert('默认从上到下', g.startPoint.y + '→' + g.endPoint.y, '0→1');
  assert('默认没有颜色', g.colors, null);
  assert('默认 locations 是 null', g.locations, null);

  g.colors = [UIColor.systemIndigoColor, UIColor.systemPinkColor];
  assert('colors 读回来两个', g.colors?.length, 2);
  assert('colors 读回来是 UIColor', g.colors?.[0] instanceof UIColor, true);
  g.locations = [0, 1];
  assert('locations 写得进去', '' + g.locations, '0,1');
  g.locations = null;
  assert('locations 可以清回 null', g.locations, null);
  g.startPoint = new CGPoint(0, 0);
  g.endPoint = new CGPoint(1, 1);
  assert('改成对角渐变', '' + g.endPoint, 'CGPoint(1, 1)');
  g.type = 'radial';
  assert('type 写得进去', g.type, 'radial');
  g.type = 'axial';

  assert('不认识的渐变类型：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error type only accepts those three names
    g.type = 'linear';
  }, () => g.type), ENUM_IGNORED);
  try {
    // @ts-expect-error locations only accepts numbers
    g.locations = ['half'];
    console.log('  ✗ 非数字的 locations 居然通过了');
  } catch (e) {
    assert('locations 收到非数字就抛', e instanceof TypeError, true);
  }

  // ---- On screen: a gradient card ----
  //
  // Sublayers **don't use Auto Layout** (CALayer's autoresizingMask and layoutManager are both
  // unavailable on iOS), so a fixed frame is used here, and the gradient layer's frame is set by
  // hand too.
  const card = new UIView();
  card.frame = new CGRect(16, 0, 150, 52);
  card.layer.cornerRadius = 10;
  card.layer.masksToBounds = true;   // without clipping, the gradient would cover the rounded corners
  ctx.section('CAGradientLayer：渐变', 52).addSubview(card);

  const bg = new CAGradientLayer();
  bg.colors = [UIColor.systemIndigoColor, UIColor.systemPinkColor];
  bg.startPoint = new CGPoint(0, 0);
  bg.endPoint = new CGPoint(1, 1);
  bg.frame = card.bounds;            // ← set by hand; it won't follow when the view grows
  card.layer.addSublayer(bg);
  assert('渐变挂到卡片的图层上了', card.layer.sublayers.length, 1);
  assert('挂上去之后 superlayer 是卡片的图层',
         bg.superlayer === card.layer, true);
  assert('渐变层的大小就是卡片的大小', bg.frame.width, 150);
}
