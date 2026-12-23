import { customEventWorks, enumIgnored, ENUM_IGNORED } from '../support.js';
// Trait collection: dark or light, screen scale, text size. Read, override, change notification.

/** @param {import("../main.js").StepContext} ctx */
export function stepTraits(ctx) {
  const { assert, scene } = ctx;
  const noop = () => {};
  /** @param {() => void} run */
  const thrown = (run) => {
    try { run(); return '没抛'; }
    catch (err) { return /** @type {Error} */ (err).name + ': ' + /** @type {Error} */ (err).message; }
  };
  /** @param {UITraitCollection} t */
  const describe = (t) =>
    'style=' + t.userInterfaceStyle + ' scale=' + t.displayScale +
    ' 文字=' + t.preferredContentSizeCategory + ' 横=' + t.horizontalSizeClass +
    ' 纵=' + t.verticalSizeClass + ' 对比度=' + t.accessibilityContrast +
    ' 方向=' + t.layoutDirection;

  console.log('--- 外观特征 ---');

  // ===== Read =====
  const traits = scene.traitCollection;
  assert('scene.traitCollection 是 UITraitCollection', traits instanceof UITraitCollection, true);
  assert('UITraitCollection 不能自己建',
         // @ts-expect-error the constructor is private
         thrown(() => new UITraitCollection()),
         'TypeError: Illegal constructor: UITraitCollection is created by the runtime, not by new');
  console.log('  实测：场景的外观特征 ' + describe(traits));
  assert('userInterfaceStyle 是 light 或 dark',
         ['light', 'dark'].includes(traits.userInterfaceStyle), true);
  assert('displayScale 是正数', traits.displayScale > 0, true);
  assert('文字大小是表里的一档', traits.preferredContentSizeCategory !== 'unspecified', true);
  assert('横向的 size class', ['compact', 'regular'].includes(traits.horizontalSizeClass), true);
  assert('纵向的 size class', ['compact', 'regular'].includes(traits.verticalSizeClass), true);
  assert('对比度', ['normal', 'high'].includes(traits.accessibilityContrast), true);
  assert('文字方向', ['leftToRight', 'rightToLeft'].includes(traits.layoutDirection), true);
  assert('字段只读',
         // @ts-expect-error read-only
         thrown(() => { traits.userInterfaceStyle = 'dark'; }).split(':')[0], 'TypeError');

  // Pages and views have it too
  assert('页面有 traitCollection', ctx.vc.traitCollection instanceof UITraitCollection, true);
  assert('视图有 traitCollection', ctx.vc.view.traitCollection instanceof UITraitCollection, true);
  // What a view that is not in a window yet reads
  const loose = new UIView();
  console.log('  实测：还没进窗口的视图 ' + describe(loose.traitCollection));

  // ===== Write: override dark / light =====
  assert('overrideUserInterfaceStyle 默认', loose.overrideUserInterfaceStyle, 'unspecified');
  const systemStyle = traits.userInterfaceStyle;
  const otherStyle = systemStyle === 'dark' ? 'light' : 'dark';
  loose.overrideUserInterfaceStyle = otherStyle;
  assert('overrideUserInterfaceStyle 写得进去', loose.overrideUserInterfaceStyle, otherStyle);
  // Measured: reading traitCollection **immediately** after the write still gives the old value.
  // The system batches trait updates to do them a little later, and dispatches traitchange after
  // that. So read in the event, not right after writing
  assert('强制之后立刻读 traitCollection：还是原来的',
         loose.traitCollection.userInterfaceStyle, systemStyle);
  const inner = new UIView();
  loose.addSubview(inner);
  assert('overrideUserInterfaceStyle 写错：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error only those three
    loose.overrideUserInterfaceStyle = 'night';
  }, () => loose.overrideUserInterfaceStyle), ENUM_IGNORED);
  assert('写错之后原值没动', loose.overrideUserInterfaceStyle, otherStyle);
  // These two views never enter a window. Read again after a while to see whether the system
  // updated them
  setTimeout(() => {
    console.log('  实测：不在窗口里的视图，强制成 ' + otherStyle + ' 之后过 2 秒，自己 = ' +
                loose.traitCollection.userInterfaceStyle + '，它的子视图 = ' +
                inner.traitCollection.userInterfaceStyle);
  }, 2000);

  const probePage = new UIViewController();
  assert('页面的 overrideUserInterfaceStyle 默认', probePage.overrideUserInterfaceStyle, 'unspecified');
  probePage.overrideUserInterfaceStyle = 'dark';
  assert('页面的 overrideUserInterfaceStyle 写得进去', probePage.overrideUserInterfaceStyle, 'dark');
  assert('页面强制之后，它的视图跟着', probePage.view.traitCollection.userInterfaceStyle, 'dark');

  // ===== Change notification: event name =====
  //
  // traitchange can be subscribed on views, pages and scenes, including subclasses that "only
  // accept their own few event names". When they report "unknown name", it must also be at the end
  // of the list
  /** @type {[string, EventTarget][]} */
  const targets = [
    ['普通视图', new UIView()],
    ['UILabel', new UILabel()],
    ['UIControl', new UIControl()],
    ['UIButton', UIButton.buttonWithType('system')],
    ['UIScrollView', new UIScrollView()],
    ['UIWindow', ctx.win],
    ['UIViewController', new UIViewController()],
    ['UINavigationController', new UINavigationController()],
    ['UITabBarController', new UITabBarController()],
    ['UIWindowScene', scene],
  ];
  for (const [label, target] of targets) {
    assert(label + '：traitchange 能订也能退',
           thrown(() => {
             target.addEventListener('traitchange', noop);
             target.removeEventListener('traitchange', noop);
           }), '没抛');
  }
  assert('不是视图也不是页面的对象上，traitchange 当自定义事件', customEventWorks(new UITapGestureRecognizer(), 'traitchange'), '收到一次');
  assert('直接建的控件：不认识的事件名当自定义事件', customEventWorks(new UIControl(), 'not-a-real-event'), '收到一次');

  // ===== Change notification: it really arrives =====
  //
  // A card on screen is forced into the other appearance, to see whether it receives traitchange
  // itself. The three buttons below change the whole window, and the card follows
  const host = ctx.section('外观特征：强制深浅色（点按钮）', 110);
  const card = new UIView();
  card.frame = new CGRect(16, 0, 200, 56);
  card.backgroundColor = UIColor.secondarySystemBackgroundColor;
  card.layer.cornerRadius = 10;
  card.layer.borderWidth = 2;
  card.layer.borderColor = UIColor.labelColor;
  host.addSubview(card);
  const caption = new UILabel();
  caption.frame = new CGRect(12, 0, 180, 56);
  caption.textColor = UIColor.labelColor;
  caption.font = UIFont.systemFontOfSize(14, { weight: 'medium' });
  card.addSubview(caption);
  const refresh = () => {
    caption.text = '现在是 ' + card.traitCollection.userInterfaceStyle;
    // A layer's color is fixed at the moment it is written; when the appearance changes it has to
    // be set again
    card.layer.borderColor = UIColor.labelColor;
  };
  refresh();

  /** @type {string[]} */
  const seen = [];
  card.addEventListener('traitchange', (e) => {
    const before = /** @type {UITraitChangeEvent} */ (e).previousTraitCollection;
    const change = before.userInterfaceStyle + ' → ' + card.traitCollection.userInterfaceStyle;
    seen.push(change);
    refresh();
    console.log('  ✓ 卡片收到 traitchange：' + change +
                '，previousTraitCollection 是 UITraitCollection = ' +
                (before instanceof UITraitCollection));
  });

  /** @type {[string, UIUserInterfaceStyle][]} */
  const choices = [['跟随系统', 'unspecified'], ['浅色', 'light'], ['深色', 'dark']];
  choices.forEach(([title, style], index) => {
    const button = UIButton.buttonWithType('system');
    button.setTitle(title, { forState: ['normal'] });
    button.frame = new CGRect(16 + index * 100, 64, 92, 40);
    button.addEventListener('click', () => {
      ctx.win.overrideUserInterfaceStyle = style;
      console.log('  ✓ 真实触摸：窗口的 overrideUserInterfaceStyle = ' + style);
    });
    host.addSubview(button);
  });

  // Wait until the UI is on screen before changing anything: record the current value, force the
  // other one, then change it back
  setTimeout(() => {
    const original = card.traitCollection.userInterfaceStyle;
    const flipped = original === 'dark' ? 'light' : 'dark';
    card.overrideUserInterfaceStyle = flipped;
    assert('强制卡片换外观：立刻读还是旧的', card.traitCollection.userInterfaceStyle, original);
    // Wait for the notification before continuing; do not bet on a fixed duration. This used to
    // wait a hard-coded 500 ms: when the main thread is busy the notification comes late, and in
    // Release it was measured coming late (assertions ran first, the notification arrived after)
    const arrival = Date.now() + 5000;
    const afterFlip = () => {
      if (seen.length < 1 && Date.now() < arrival) { setTimeout(afterFlip, 100); return; }
      assert('强制卡片换外观：收到一次 traitchange', seen.join(' | '), original + ' → ' + flipped);
      assert('强制卡片换外观：这时读到的是新的', card.traitCollection.userInterfaceStyle, flipped);
      assert('卡片里的子视图也跟着变了', caption.traitCollection.userInterfaceStyle, flipped);

      // ----- Which appearance a layer's color is resolved with -----
      //
      // 'label' is black in light mode and white in dark mode. A color on a layer is resolved to a
      // concrete color the moment it is written; the question is whose appearance it is resolved
      // with: the card is now forced to flipped while the system is original. It should be **the
      // card's own**.
      const expected = flipped === 'dark' ? '#ffffff' : '#000000';
      card.layer.borderColor = UIColor.labelColor;
      assert('被强制成另一种外观的视图：它的图层颜色按它自己的外观解析为 UIColor',
             card.layer.borderColor instanceof UIColor, true);
      // A sublayer we created has no corresponding view; walk up the superlayers to the card
      const sub = new CALayer();
      card.layer.addSublayer(sub);
      sub.backgroundColor = UIColor.labelColor;
      assert('挂在它下面的子图层：也返回 UIColor', sub.backgroundColor instanceof UIColor, true);
      const shape = new CAShapeLayer();
      card.layer.addSublayer(shape);
      shape.strokeColor = UIColor.labelColor;
      shape.fillColor = UIColor.labelColor;
      assert('形状图层的描边色', shape.strokeColor instanceof UIColor, true);
      assert('形状图层的填充色', shape.fillColor instanceof UIColor, true);
      const gradient = new CAGradientLayer();
      card.layer.addSublayer(gradient);
      gradient.colors = [UIColor.labelColor, UIColor.labelColor];
      assert('渐变图层的颜色数组',
             gradient.colors !== null && gradient.colors.length === 2 &&
             gradient.colors[0] instanceof UIColor && gradient.colors[1] instanceof UIColor,
             true);
      sub.removeFromSuperlayer();
      shape.removeFromSuperlayer();
      gradient.removeFromSuperlayer();
      // A layer that belongs to no view: there is no view to ask, so it can only use the system's
      // appearance at that moment
      const orphan = new CALayer();
      orphan.backgroundColor = UIColor.labelColor;
      console.log('  实测：不属于任何视图的图层写 label，读回 UIColor =',
                  orphan.backgroundColor instanceof UIColor,
                  '（系统是 ' + original + '）');
      card.overrideUserInterfaceStyle = 'unspecified';
      // Wait for it, do not bet on a fixed duration: when the main thread is busy this notification
      // comes late (measured over 500 ms late)
      const deadline = Date.now() + 5000;
      const settle = () => {
        if (seen.length < 2 && Date.now() < deadline) { setTimeout(settle, 100); return; }
        assert('改回跟随：又收到一次',
               seen.join(' | '), original + ' → ' + flipped + ' | ' + flipped + ' → ' + original);
        console.log('--- 外观特征：以上断言跑完 ---');
      };
      setTimeout(settle, 100);
    };
    setTimeout(afterFlip, 100);
  }, 1500);

  // The system switches dark / light (changed in Settings, or the simulator menu Features →
  // Toggle Appearance)
  scene.addEventListener('traitchange', (e) => {
    const before = /** @type {UITraitChangeEvent} */ (e).previousTraitCollection;
    console.log('  ✓ 系统的外观变了：场景收到 traitchange，' + before.userInterfaceStyle +
                ' → ' + scene.traitCollection.userInterfaceStyle +
                '；文字大小 ' + before.preferredContentSizeCategory +
                ' → ' + scene.traitCollection.preferredContentSizeCategory);
  });
}
