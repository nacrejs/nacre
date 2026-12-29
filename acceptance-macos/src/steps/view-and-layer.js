import { assert, caught, customEventWorks } from '../support.js';

export function stepViewAndLayer() {
  console.log('--- NSView & CALayer ---');

  try {
    const root = new NSView(new CGRect(0, 0, 400, 300));
    assert('root instanceof NSView', root instanceof NSView, true);
    assert('NSView native default wantsLayer is false', root.wantsLayer, false);
    assert('NSView native default isFlipped is false', root.isFlipped, false);
    assert('NSView default layer is null before wantsLayer', root.layer, null);

    root.wantsLayer = true;
    assert('NSView wantsLayer = true', root.wantsLayer, true);
    const layer = root.layer;
    assert('NSView.layer is CALayer when wantsLayer = true', layer instanceof CALayer, true);

    if (layer) {
      layer.cornerRadius = 12;
      layer.borderWidth = 2;
      layer.opacity = 0.75;
      layer.masksToBounds = true;
      layer.backgroundColor = NSColor.systemBlueColor;
      layer.borderColor = NSColor.whiteColor;
      assert('CALayer.cornerRadius', layer.cornerRadius, 12);
      assert('CALayer.borderWidth', layer.borderWidth, 2);
      assert('CALayer.opacity', layer.opacity, 0.75);
      assert('CALayer.masksToBounds', layer.masksToBounds, true);
    }

    const child = new NSView(new CGRect(10, 20, 100, 50));
    child.isHidden = true;
    child.alphaValue = 0.5;
    child.toolTip = 'Tooltip text';
    assert('child.isHidden', child.isHidden, true);
    assert('child.alphaValue', child.alphaValue, 0.5);
    assert('child.toolTip', child.toolTip, 'Tooltip text');
    child.isHidden = false;

    root.addSubview(child);
    assert('child.superview === root', child.superview, root);
    assert('root.subviews[0] === child', root.subviews[0], child);
    // @ts-expect-error invalid arg
    assert('addSubview non-NSView throws TypeError', caught(() => root.addSubview(123)) instanceof TypeError, true);
    // Self-addition is caught by native exception guard rather than crashing
    assert('addSubview self throws TypeError', caught(() => root.addSubview(root)) instanceof TypeError, true);

    const sibling = new NSView(new CGRect(0, 0, 50, 50));
    root.addSubview(sibling, { positioned: 'below', relativeTo: child });
    assert('addSubview positioned below child', root.subviews[0], sibling);

    const pt = child.convertPoint(new CGPoint(5, 6), { toView: root });
    assert('convertPoint toView x', pt.x, 15);
    assert('convertPoint toView y', pt.y, 26);

    const rect = child.convertRect(new CGRect(1, 2, 10, 20), { toView: root });
    assert('convertRect toView x', rect.x, 11);
    assert('convertRect toView width', rect.width, 10);

    const hit = root.hitTest(new CGPoint(15, 25));
    assert('hitTest finds child view', hit, child);

    sibling.removeFromSuperview();
    assert('removeFromSuperview removes sibling', root.subviews.length, 1);

    const standaloneLayer = new CALayer();
    standaloneLayer.frame = new CGRect(0, 0, 50, 50);
    assert('new CALayer() frame width', standaloneLayer.frame.width, 50);
    assert('NSView custom event works', customEventWorks(root, 'custom:view'), 'once');
  } catch (err) {
    assert('stepViewAndLayer unexpected failure: ' + (err instanceof Error ? err.message : String(err)), false, true);
  }
}
