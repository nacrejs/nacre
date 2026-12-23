// Anchors, constraints, UILayoutGuide, hugging and compression resistance, plus CALayer's corner
// radius, border and shadow.
//
// The CALayer part sits inside the Auto Layout block and uses the same card, so it is not split
// out.

import { enumIgnored, ENUM_IGNORED } from '../support.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepAutolayout(ctx) {
  const { assert, vc } = ctx;
  // ===== Auto Layout =====
  console.log('--- Auto Layout ---');
  {
    // root is this step's section. In the layout it plays the role of a root view: it spans the
    // full width, and its safe area is its own bounds
    const page = vc.view;
    const root = ctx.section('Auto Layout + CALayer：约束、圆角、阴影', 76);
    const guide = root.safeAreaLayoutGuide;

    const card = new UIView();
    card.translatesAutoresizingMaskIntoConstraints = false;
    card.backgroundColor = UIColor.secondarySystemBackgroundColor;
    root.addSubview(card);

    const left = new UIView();
    const middle = new UIView();
    const right = new UIView();
    const colors = [UIColor.systemRedColor, UIColor.systemOrangeColor,
                    UIColor.systemBlueColor];
    [left, middle, right].forEach((v, i) => {
      v.translatesAutoresizingMaskIntoConstraints = false;
      v.backgroundColor = colors[i];
      card.addSubview(v);
    });

    const cardHeight = card.heightAnchor.constraintEqualToConstant(60);
    const batch = [
      card.leadingAnchor.constraintEqualToAnchor(guide.leadingAnchor, { constant: 16 }),
      card.trailingAnchor.constraintEqualToAnchor(guide.trailingAnchor, { constant: -16 }),
      card.bottomAnchor.constraintEqualToAnchor(guide.bottomAnchor, { constant: -8 }),
      cardHeight,
      left.leadingAnchor.constraintEqualToAnchor(card.leadingAnchor, { constant: 8 }),
      left.widthAnchor.constraintEqualToConstant(60),
      middle.leadingAnchor.constraintEqualToAnchor(left.trailingAnchor, { constant: 8 }),
      right.leadingAnchor.constraintEqualToAnchor(middle.trailingAnchor, { constant: 8 }),
      right.trailingAnchor.constraintEqualToAnchor(card.trailingAnchor, { constant: -8 }),
      right.widthAnchor.constraintEqualToConstant(60),
    ];
    for (const v of [left, middle, right]) {
      batch.push(v.topAnchor.constraintEqualToAnchor(card.topAnchor, { constant: 8 }));
      batch.push(v.bottomAnchor.constraintEqualToAnchor(card.bottomAnchor, { constant: -8 }));
    }
    NSLayoutConstraint.activateConstraints(batch);
    page.layoutIfNeeded();

    const safeWidth = guide.layoutFrame.width;
    assert('card 宽 = 安全区宽 - 32', card.frame.width, safeWidth - 32);
    assert('card 高 = 常数约束', card.frame.height, 60);
    assert('左块固定宽', left.frame.width, 60);
    assert('右块固定宽', right.frame.width, 60);
    // The middle block has no width; the left and right blocks and the spacing squeeze it into
    // shape. This is how flex-1 is done
    assert('中间自动占满剩下的', middle.frame.width, card.frame.width - 152);
    assert('三块等高（上下各留 8）', left.frame.height, 44);

    // constant is the only value that can change after creation; it takes effect on the next layout
    // pass
    cardHeight.constant = 84;
    page.layoutIfNeeded();
    assert('改 constant 后重新布局', card.frame.height, 84);
    cardHeight.constant = 60;
    page.layoutIfNeeded();

    // Constraints are installed on the nearest common ancestor of their two ends: card's position
    // constraints live on root, the constraints between the child blocks live on card
    assert('card 自己身上有约束', card.constraints.length > 0, true);
    assert('约束对象能从 view 读回来', card.constraints.includes(cardHeight), true);

    console.log('  --- 约束对象本身 ---');
    assert('relation 是字符串', cardHeight.relation, 'equal');
    assert('firstAttribute', cardHeight.firstAttribute, 'height');
    assert('没有第二端时 secondAttribute', cardHeight.secondAttribute, 'notAnAttribute');
    assert('multiplier 默认 1', cardHeight.multiplier, 1);
    assert('isActive', cardHeight.isActive, true);
    assert('firstAnchor 就是建它的那个锚点',
           cardHeight.firstAnchor === card.heightAnchor, true);
    assert('常数约束没有第二个锚点', cardHeight.secondAnchor, null);
    cardHeight.identifier = 'card-height';
    assert('identifier 能写能读', cardHeight.identifier, 'card-height');

    // Priority: writes accept a name or a number, reads always give a number
    cardHeight.priority = 'defaultHigh';
    assert('写名字读数字', cardHeight.priority, 750);
    cardHeight.priority = 749;
    assert('没有名字的值只能用数字', cardHeight.priority, 749);
    cardHeight.priority = 'required';
    assert('不认识的优先级名字：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error not a named priority; the types should already reject it
      cardHeight.priority = 'veryImportant';
    }, () => cardHeight.priority), ENUM_IGNORED);

    console.log('  --- 锚点的类型安全 ---');
    assert('同一个锚点取两次是同一个对象', card.topAnchor === card.topAnchor, true);
    assert('不同锚点不是同一个', card.topAnchor === card.bottomAnchor, false);
    try {
      // @ts-expect-error a vertical anchor tied to a horizontal one; the types should reject it
      card.topAnchor.constraintEqualToAnchor(card.leadingAnchor);
      console.log('  ✗ 跨轴连接居然通过了');
    } catch (err) {
      console.log('  ✓ 跨轴连接被拒:', err.message);
    }

    console.log('  --- 参数没有原生对象 ---');
    {
      // A window not bound to a scene has no handle yet. Treated as a plain value, native would
      // receive nil and silently do nothing, the same class of error as a write to a read-only
      // property not taking effect, so it has to throw. (Subclass instances are rejected at
      // construction time; see steps/subclass.js)
      try {
        card.addSubview(new UIWindow());
        console.log('  ✗ 没绑场景的 UIWindow 居然通过了');
      } catch (err) {
        console.log('  ✓ 没绑场景的 UIWindow 被拒:', err.message);
      }
      assert('被拒之后 card 的子视图没变多', card.subviews.length, 3);
    }

    console.log('  --- 没有公共祖先 ---');
    {
      const a = new UIView();
      const b = new UIView();
      a.translatesAutoresizingMaskIntoConstraints = false;
      try {
        a.leadingAnchor.constraintEqualToAnchor(b.leadingAnchor).isActive = true;
        console.log('  ✗ 两个孤立 view 之间的约束居然激活了');
      } catch (err) {
        // The point is that this is a TypeError, not a process crash
        console.log('  ✓ 激活被拒:', err.message.slice(0, 48) + '…');
      }
    }

    console.log('  --- 内容抱紧和抗压缩 ---');
    const probeLabel = new UILabel();
    probeLabel.text = '抱紧';
    probeLabel.translatesAutoresizingMaskIntoConstraints = false;
    card.addSubview(probeLabel);
    // Measured: the four defaults. UILabel and a plain UIView both hug at 250, **no difference**:
    // "labels hug tighter" is a myth
    console.log('  UILabel   抱紧 横/纵 =',
                probeLabel.contentHuggingPriorityForAxis('horizontal'),
                probeLabel.contentHuggingPriorityForAxis('vertical'),
                '| 抗压缩 横/纵 =',
                probeLabel.contentCompressionResistancePriorityForAxis('horizontal'),
                probeLabel.contentCompressionResistancePriorityForAxis('vertical'));
    console.log('  普通 UIView 抱紧 横/纵 =',
                left.contentHuggingPriorityForAxis('horizontal'),
                left.contentHuggingPriorityForAxis('vertical'),
                '| 抗压缩 横/纵 =',
                left.contentCompressionResistancePriorityForAxis('horizontal'),
                left.contentCompressionResistancePriorityForAxis('vertical'));
    assert('标签默认水平抱紧', probeLabel.contentHuggingPriorityForAxis('horizontal'), 250);
    assert('标签默认水平抗压缩',
           probeLabel.contentCompressionResistancePriorityForAxis('horizontal'), 750);
    probeLabel.setContentHuggingPriority('defaultLow', { forAxis: 'horizontal' });
    assert('调低抱紧后读回', probeLabel.contentHuggingPriorityForAxis('horizontal'), 250);
    probeLabel.setContentCompressionResistancePriority(999, { forAxis: 'vertical' });
    assert('抗压缩也接受数字',
           probeLabel.contentCompressionResistancePriorityForAxis('vertical'), 999);
    try {
      // @ts-expect-error the axis is only horizontal / vertical
      probeLabel.setContentHuggingPriority('defaultLow', { forAxis: '斜着' });
      console.log('  ✗ 不认识的轴居然通过了');
    } catch (err) {
      console.log('  ✓ 不认识的轴被拒:', err.message.slice(0, 36) + '…');
    }
    probeLabel.removeFromSuperview();

    console.log('  --- UILayoutGuide ---');
    const spacer = new UILayoutGuide();
    spacer.identifier = 'spacer';
    card.addLayoutGuide(spacer);
    assert('owningView 是加它的那个 view', spacer.owningView === card, true);
    assert('identifier', spacer.identifier, 'spacer');
    assert('layoutGuides 里有它', card.layoutGuides.includes(spacer), true);
    NSLayoutConstraint.activateConstraints([
      spacer.leadingAnchor.constraintEqualToAnchor(left.trailingAnchor),
      spacer.trailingAnchor.constraintEqualToAnchor(middle.leadingAnchor),
      spacer.topAnchor.constraintEqualToAnchor(card.topAnchor),
      spacer.heightAnchor.constraintEqualToConstant(4),
    ]);
    page.layoutIfNeeded();
    assert('guide 占的就是那 8pt 间距', spacer.layoutFrame.width, 8);
    assert('guide 不画东西但有尺寸', spacer.layoutFrame.height, 4);

    console.log('  --- 调试接口 ---');
    assert('约束齐了就不含糊', card.hasAmbiguousLayout, false);
    assert('影响横向布局的约束不止一条',
           left.constraintsAffectingLayoutForAxis('horizontal').length > 1, true);
    const fitted = card.systemLayoutSizeFittingSize(new CGSize(0, 0));
    assert('systemLayoutSizeFittingSize 解出高度', fitted.height, 60);

    // Batch deactivation: once card's height constraint is removed, its height comes from the child
    // blocks (8 + 44 + 8)
    NSLayoutConstraint.deactivateConstraints([cardHeight]);
    assert('停用后 isActive 变 false', cardHeight.isActive, false);
    page.layoutIfNeeded();
    // The height collapses to the two 8pt margins: the child blocks' height followed card all along
    // (they have no intrinsic height), so once card's height is removed nothing defines this
    // dimension and the solver takes the minimal solution
    assert('撤掉高度约束后塌成上下两个间距', card.frame.height, 16);
    cardHeight.isActive = true;
    page.layoutIfNeeded();

    // ===== CALayer: corner radius, border, shadow =====
    console.log('--- CALayer ---');
    {
      // Reuse the card above: add corner radius, border and shadow, and check along the way that
      // view and layer are one-to-one
      assert('layer 取两次是同一个对象', card.layer === card.layer, true);
      assert('两个 view 的 layer 不是同一个', card.layer === left.layer, false);

      const layer = card.layer;
      assert('cornerRadius 默认 0', layer.cornerRadius, 0);
      // The header says "Defaults to kCACornerCurveCircular"; measured, it is not: a bare CALayer
      // is continuous on its own
    assert('cornerCurve 实测默认 continuous', layer.cornerCurve, 'continuous');
      assert('maskedCorners 默认四个角全圆',
             layer.maskedCorners.join(','), 'minXMinY,maxXMinY,minXMaxY,maxXMaxY');
      assert('borderWidth 默认 0', layer.borderWidth, 0);
      // The default is opaque black, not null. Combined with the default borderWidth of 0, it is
      // invisible
    assert('borderColor 默认是 UIColor，不是 null', layer.borderColor instanceof UIColor, true);
      assert('shadowOpacity 默认 0——只设颜色看不见东西', layer.shadowOpacity, 0);
      assert('shadowRadius 默认 3', layer.shadowRadius, 3);
      assert('shadowOffset 默认 (0, -3)', '' + layer.shadowOffset, 'CGSize(0, -3)');

      layer.cornerRadius = 14;
      layer.cornerCurve = 'continuous';
      layer.borderWidth = 2;
      layer.borderColor = UIColor.systemBlueColor;
      layer.shadowColor = UIColor.blackColor;
      layer.shadowOpacity = 0.25;
      layer.shadowRadius = 8;
      layer.shadowOffset = new CGSize(0, 4);
      assert('圆角写进去了', layer.cornerRadius, 14);
      assert('cornerCurve 写进去了', layer.cornerCurve, 'continuous');
      assert('borderWidth 写进去了', layer.borderWidth, 2);
      assert('shadowOffset 写进去了', '' + layer.shadowOffset, 'CGSize(0, 4)');

      // Bitmask: the first property that takes a string array
      layer.maskedCorners = ['minXMinY', 'maxXMinY'];
      assert('只圆上面两个角', layer.maskedCorners.join(','), 'minXMinY,maxXMinY');
      layer.maskedCorners = [];
      assert('空数组＝一个角都不圆', layer.maskedCorners.length, 0);
      layer.maskedCorners = ['minXMinY', 'maxXMinY', 'minXMaxY', 'maxXMaxY'];
      assert('不认识的角名：不抛、值不变', enumIgnored(() => {
        // @ts-expect-error the bitmask only accepts those four names
        layer.maskedCorners = ['topLeft'];
      }, () => layer.maskedCorners), ENUM_IGNORED);
      try {
        // @ts-expect-error the bitmask takes an array, not a single string
        layer.maskedCorners = 'minXMinY';
        console.log('  ✗ 位掩码给了非数组居然通过了');
      } catch (err) {
        console.log('  ✓ 位掩码给非数组被拒:', err.message.slice(0, 40) + '…');
      }
      assert('不认识的 cornerCurve：不抛、值不变', enumIgnored(() => {
        // @ts-expect-error cornerCurve has only two values
        layer.cornerCurve = 'squircle';
      }, () => layer.cornerCurve), ENUM_IGNORED);

      // The cost of CGColorRef: dynamic UIColor is resolved to a fixed CGColor, so reading back
      // yields a fresh UIColor instead of the dynamic UIColor.systemBlueColor singleton.
      assert('实测：语义色经过 CGColor 之后读回来是 UIColor',
             layer.borderColor instanceof UIColor, true);
      assert('实测：不再是 dynamic UIColor 单例', layer.borderColor === UIColor.systemBlueColor, false);

      // Every view has its own layer: give the three child blocks some corner radius too, so their
      // square corners don't poke out of the card's rounded ones
      for (const child of [left, middle, right]) child.layer.cornerRadius = 6;
      assert('子块也圆了', left.layer.cornerRadius, 6);
    }
  }
}
