// Frosted glass: UIVisualEffectView and the effects it shows: UIBlurEffect (blur), UIVibrancyEffect
// (makes content on top of a blur more vivid), UIGlassEffect (iOS 26 glass), UIGlassContainerEffect
// (groups several pieces of glass).
//
// What can be checked automatically: whether the objects can be created, each member's default and
// reads/writes, what invalid writes throw. **How it looks on screen (how blurry, the glass's
// refraction, the vibrancy) can't be checked here**; it can only be looked at.

import { assert, iosMajor } from '../support.js';

/**
 * @param {string} label
 * @param {() => unknown} fn
 * @param {string} needle
 */
function throws(label, fn, needle) {
  try {
    fn();
    assert(label, '没抛', '抛 ' + needle);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const ok = err instanceof TypeError && message.includes(needle);
    assert(label, ok ? needle : err.name + ': ' + message, needle);
  }
}

const BLUR_STYLES = /** @type {const} */ ([
  'extraLight', 'light', 'dark', 'regular', 'prominent',
  'systemUltraThinMaterial', 'systemThinMaterial', 'systemMaterial',
  'systemThickMaterial', 'systemChromeMaterial',
  'systemUltraThinMaterialLight', 'systemThinMaterialLight', 'systemMaterialLight',
  'systemThickMaterialLight', 'systemChromeMaterialLight',
  'systemUltraThinMaterialDark', 'systemThinMaterialDark', 'systemMaterialDark',
  'systemThickMaterialDark', 'systemChromeMaterialDark',
]);

const VIBRANCY_STYLES = /** @type {const} */ ([
  'label', 'secondaryLabel', 'tertiaryLabel', 'quaternaryLabel',
  'fill', 'secondaryFill', 'tertiaryFill', 'separator',
]);

/** @param {import("../main.js").StepContext} ctx */
export function stepEffects(ctx) {
  // Create the section first: its position in the flow is decided by call order
  const host = ctx.section('毛玻璃：模糊 + 鲜明、玻璃、带颜色的玻璃（底下是彩条）', 72);
  console.log('--- 毛玻璃：UIVisualEffectView 和效果 ---');

  // ===== Effect objects: none of the four classes is created with new =====
  throws('UIVisualEffect 是基类，不能 new',
         // @ts-expect-error the constructor is not public
         () => new UIVisualEffect(), 'Illegal constructor');
  throws('UIBlurEffect 不能 new，报错里指到工厂方法',
         // @ts-expect-error the constructor is not public
         () => new UIBlurEffect(), 'UIBlurEffect.effectWithStyle');
  throws('UIVibrancyEffect 不能 new，报错里指到工厂方法',
         // @ts-expect-error the constructor is not public
         () => new UIVibrancyEffect(), 'UIVibrancyEffect.effectForBlurEffect');
  if (typeof UIGlassEffect === 'function') {
    const Glass = UIGlassEffect;
    throws('UIGlassEffect 不能 new，报错里指到工厂方法',
           // @ts-expect-error the constructor is not public
           () => new Glass(), 'UIGlassEffect.effectWithStyle');
  } else if (iosMajor() < 26) {
    assert('UIGlassEffect 在 iOS 26 以下为 undefined', typeof UIGlassEffect, 'undefined');
  } else {
    assert('UIGlassEffect 在 iOS 26+ 上可用', typeof UIGlassEffect, 'function');
  }

  // ===== UIBlurEffect =====
  const blur = UIBlurEffect.effectWithStyle('systemMaterial');
  assert('模糊：工厂给的是 UIBlurEffect', blur instanceof UIBlurEffect, true);
  assert('它也是 UIVisualEffect', blur instanceof UIVisualEffect, true);
  assert('它也是 NSObject', blur instanceof NSObject, true);
  // Measured: calling with the same style twice, native gives two objects (equal by isEqual,
  // different pointers)
  assert('同一种样式调两次，得到两个对象',
         UIBlurEffect.effectWithStyle('systemMaterial') !== blur, true);

  let blurMade = 0;
  for (const style of BLUR_STYLES) {
    if (UIBlurEffect.effectWithStyle(style) instanceof UIBlurEffect) blurMade += 1;
  }
  assert('二十种模糊样式都建得出来', blurMade, 20);

  throws('不认识的模糊样式被拒，可选值列出来了',
         // @ts-expect-error no such style
         () => UIBlurEffect.effectWithStyle('frosted'), 'systemMaterial');
  // The header has UIBlurEffectStyleExtraDark, but marks it unavailable on iOS (tvOS only)
  throws('extraDark 只有 tvOS 有，这里不认',
         // @ts-expect-error this value doesn't exist on iOS
         () => UIBlurEffect.effectWithStyle('extraDark'), 'expected one of');
  throws('样式给数字被拒（枚举只认名字）',
         // @ts-expect-error requires a name
         () => UIBlurEffect.effectWithStyle(2), 'expected one of');
  throws('样式不给被拒',
         // @ts-expect-error missing argument
         () => UIBlurEffect.effectWithStyle(), 'expected one of');

  // ===== UIVibrancyEffect =====
  const vibrancy = UIVibrancyEffect.effectForBlurEffect(blur);
  assert('鲜明：工厂给的是 UIVibrancyEffect', vibrancy instanceof UIVibrancyEffect, true);
  assert('它也是 UIVisualEffect', vibrancy instanceof UIVisualEffect, true);
  assert('它不是 UIBlurEffect', vibrancy instanceof UIBlurEffect, false);
  assert('调两次得到两个对象',
         UIVibrancyEffect.effectForBlurEffect(blur) !== vibrancy, true);

  let vibrancyMade = 0;
  for (const style of VIBRANCY_STYLES) {
    const made = UIVibrancyEffect.effectForBlurEffect(blur, { style });
    if (made instanceof UIVibrancyEffect) vibrancyMade += 1;
  }
  assert('八种鲜明样式都建得出来', vibrancyMade, 8);
  // An options member that is undefined counts as absent; passing null for the whole options counts
  // as an empty object
  assert('{ style: undefined } 等于没带',
         UIVibrancyEffect.effectForBlurEffect(blur, { style: undefined })
           instanceof UIVibrancyEffect, true);
  assert('options 传 {} 可以',
         UIVibrancyEffect.effectForBlurEffect(blur, {}) instanceof UIVibrancyEffect, true);
  assert('options 传 null 可以',
         // @ts-expect-error options isn't nullable in the type; at runtime null is an empty object
         UIVibrancyEffect.effectForBlurEffect(blur, null) instanceof UIVibrancyEffect, true);

  throws('不认识的鲜明样式被拒，可选值列出来了',
         // @ts-expect-error no such style
         () => UIVibrancyEffect.effectForBlurEffect(blur, { style: 'title' }), 'secondaryLabel');
  throws('第一个参数不给被拒',
         // @ts-expect-error missing argument
         () => UIVibrancyEffect.effectForBlurEffect(), 'effectForBlurEffect needs a UIBlurEffect');
  throws('第一个参数是 null 被拒',
         // @ts-expect-error not nullable
         () => UIVibrancyEffect.effectForBlurEffect(null),
         'effectForBlurEffect needs a UIBlurEffect');
  throws('第一个参数是视图被拒',
         // @ts-expect-error requires a blur effect
         () => UIVibrancyEffect.effectForBlurEffect(new UIView()),
         'effectForBlurEffect needs a UIBlurEffect');
  throws('第一个参数是别的效果（不是模糊）被拒',
         // @ts-expect-error requires a blur effect
         () => UIVibrancyEffect.effectForBlurEffect(vibrancy),
         'effectForBlurEffect needs a UIBlurEffect');
  throws('第一个参数是样式名被拒（要的是效果对象）',
         // @ts-expect-error requires a blur effect
         () => UIVibrancyEffect.effectForBlurEffect('systemMaterial'),
         'effectForBlurEffect needs a UIBlurEffect');

  // ===== UIGlassEffect (iOS 26) =====
  if (typeof UIGlassEffect === 'function') {
    const Glass = UIGlassEffect;
    const glass = Glass.effectWithStyle('regular');
    assert('玻璃：工厂给的是 UIGlassEffect', glass instanceof Glass, true);
    assert('它也是 UIVisualEffect', glass instanceof UIVisualEffect, true);
    assert('clear 也建得出来',
           Glass.effectWithStyle('clear') instanceof Glass, true);
    throws('不认识的玻璃样式被拒，可选值列出来了',
           // @ts-expect-error no such style
           () => Glass.effectWithStyle('frosted'), 'clear');

    // The defaults were measured on the simulator with a small native program (iOS 27.2)
    assert('玻璃：isInteractive 默认 false', glass.isInteractive, false);
    assert('玻璃：tintColor 默认 null', glass.tintColor, null);

    glass.isInteractive = true;
    assert('isInteractive 写得进去', glass.isInteractive, true);
    // Booleans per Web IDL: JS truthiness
    // @ts-expect-error the type requires a boolean; at runtime it's converted by truthiness
    glass.isInteractive = 0;
    assert('isInteractive = 0 得到 false', glass.isInteractive, false);
    // @ts-expect-error same as above
    glass.isInteractive = 'false';
    assert("isInteractive = 'false' 得到 true（非空字符串是真值）", glass.isInteractive, true);
    glass.isInteractive = false;

    glass.tintColor = UIColor.systemPinkColor;
    assert('tintColor 读回 UIColor', glass.tintColor === UIColor.systemPinkColor, true);
    glass.tintColor = UIColor.systemBlueColor;
    assert('tintColor 写颜色对象，读回 UIColor', glass.tintColor === UIColor.systemBlueColor, true);
    let glassBad = false;
    try {
      // @ts-expect-error color string is rejected in 0.1.0
      glass.tintColor = 'no-such-color';
    } catch (e) {
      glassBad = e instanceof TypeError;
    }
    assert('tintColor 写字符串抛 TypeError，保留旧值',
           glassBad && glass.tintColor === UIColor.systemBlueColor, true);
    glass.tintColor = null;
    assert('tintColor 可以清掉', glass.tintColor, null);

    const tinted = Glass.effectWithStyle('regular');
    tinted.tintColor = UIColor.systemGreenColor;
    tinted.isInteractive = true;
    const glassView = new UIVisualEffectView(tinted);
    const readBack = glassView.effect;
    assert('玻璃：读回来的是 UIGlassEffect', readBack instanceof Glass, true);
    assert('玻璃：读回来的不是写进去的那个对象', readBack !== tinted, true);
    assert('玻璃：读两次也不是同一个对象', glassView.effect !== readBack, true);
    assert('副本带着赋值时的 tintColor',
           /** @type {UIGlassEffect} */ (readBack).tintColor instanceof UIColor, true);
    assert('副本带着赋值时的 isInteractive',
           /** @type {UIGlassEffect} */ (readBack).isInteractive, true);
    tinted.tintColor = UIColor.systemOrangeColor;
    assert('赋值之后改原对象，视图里的不变',
           /** @type {UIGlassEffect} */ (glassView.effect).tintColor === UIColor.systemGreenColor,
           true);
    /** @type {UIGlassEffect} */ (readBack).isInteractive = false;
    assert('改读回来的副本，视图里的也不变',
           /** @type {UIGlassEffect} */ (glassView.effect).isInteractive, true);
    glassView.effect = tinted;
    assert('重新赋一次才生效',
           /** @type {UIGlassEffect} */ (glassView.effect).tintColor === UIColor.systemOrangeColor,
           true);
  }

  // ===== UIGlassContainerEffect (iOS 26) =====
  if (typeof UIGlassContainerEffect === 'function') {
    const GlassContainer = UIGlassContainerEffect;
    const container = new GlassContainer();
    assert('玻璃容器：new 得出来', container instanceof GlassContainer, true);
    assert('它也是 UIVisualEffect', container instanceof UIVisualEffect, true);
    assert('玻璃容器：spacing 默认 0', container.spacing, 0);
    container.spacing = 24;
    assert('spacing 写得进去', container.spacing, 24);
    // @ts-expect-error the type requires a number; at runtime it's converted with Number()
    container.spacing = '12';
    assert("spacing = '12' 得到 12", container.spacing, 12);
    const group = new GlassContainer();
    group.spacing = 16;
    const groupView = new UIVisualEffectView(group);
    const groupBack = groupView.effect;
    assert('玻璃容器：读回来的是 UIGlassContainerEffect',
           groupBack instanceof GlassContainer, true);
    assert('玻璃容器：读回来的也是副本', groupBack !== group, true);
    assert('副本带着赋值时的 spacing',
           /** @type {UIGlassContainerEffect} */ (groupBack).spacing, 16);
    throws('spacing 转不出数被拒',
           // @ts-expect-error requires a number
           () => { container.spacing = 'wide'; }, 'spacing must be a finite number');
    throws('spacing = undefined 被拒',
           // @ts-expect-error requires a number
           () => { container.spacing = undefined; }, 'spacing must be a finite number');
    throws('spacing 是负数被拒', () => { container.spacing = -5; },
           'spacing must be a non-negative number');
    assert('被拒之后 spacing 还是原来的值', container.spacing, 12);
  } else if (iosMajor() < 26) {
    assert('UIGlassContainerEffect 在 iOS 26 以下为 undefined',
           typeof UIGlassContainerEffect, 'undefined');
  }

  // ===== UIVisualEffectView =====
  const plain = new UIVisualEffectView();
  assert('效果视图：new 得出来', plain instanceof UIVisualEffectView, true);
  assert('它是 UIView', plain instanceof UIView, true);
  assert('不给效果：effect 是 null', plain.effect, null);
  // A few defaults on the UIView side, measured. Rounded corners need clipsToBounds turned on
  // yourself
  assert('默认 backgroundColor 是 null', plain.backgroundColor, null);
  assert('默认不裁剪', plain.clipsToBounds, false);
  assert('默认接收触摸', plain.isUserInteractionEnabled, true);

  // ---- contentView ----
  const content = plain.contentView;
  assert('contentView 是 UIView', content instanceof UIView, true);
  assert('contentView 不是效果视图自己', /** @type {UIView} */ (content) !== plain, true);
  assert('contentView 读两次是同一个包装', plain.contentView === content, true);
  assert('contentView 的父视图是效果视图', content.superview === plain, true);
  throws('contentView 只读',
         // @ts-expect-error read-only property
         () => { plain.contentView = new UIView(); }, 'contentView');

  plain.frame = new CGRect(0, 0, 200, 100);
  plain.layoutIfNeeded();
  assert('contentView 跟着效果视图的大小走',
         content.frame.width + '×' + content.frame.height, '200×100');

  // Content goes into contentView
  const inner = new UILabel();
  content.addSubview(inner);
  assert('内容加到 contentView 上', content.subviews.length, 1);
  assert('加进去的视图，父视图是 contentView', inner.superview === content, true);

  // The most common pitfall: adding directly onto the effect view itself. UIKit throws an exception
  // for this; the runtime stops it before the call, and the error says where to add it
  const stray = new UIView();
  throws('addSubview 直接加到效果视图上被拒',
         () => plain.addSubview(stray), 'add them to its contentView');
  throws('insertSubview { atIndex } 也被拒',
         () => plain.insertSubview(stray, { atIndex: 0 }),
         'add them to its contentView');
  throws('insertSubview { belowSubview } 也被拒',
         () => plain.insertSubview(stray, { belowSubview: content }),
         'add them to its contentView');
  throws('insertSubview { aboveSubview } 也被拒',
         () => plain.insertSubview(stray, { aboveSubview: content }),
         'add them to its contentView');
  assert('被拒的视图没有进任何树', stray.superview, null);
  assert('contentView 里的内容没受影响', content.subviews.length, 1);

  // ---- effect: reads and writes ----
  plain.effect = blur;
  assert('effect 写模糊，读回来是同一个对象', plain.effect === blur, true);
  assert('换效果之后 contentView 还是原来那个', plain.contentView === content, true);
  assert('换效果之后内容还在', content.subviews.length, 1);
  plain.effect = vibrancy;
  assert('effect 写鲜明，读回来是同一个对象', plain.effect === vibrancy, true);
  plain.effect = null;
  assert('effect 可以清掉', plain.effect, null);
  plain.effect = blur;
  // @ts-expect-error the type is UIVisualEffect | null; at runtime undefined counts as none
  plain.effect = undefined;
  assert('effect = undefined 也是清掉', plain.effect, null);

  plain.effect = blur;
  throws('effect 写视图被拒',
         // @ts-expect-error requires an effect
         () => { plain.effect = new UIView(); },
         'UIVisualEffectView.effect needs a UIVisualEffect or null, got UIView');
  throws('effect 写颜色对象被拒',
         // @ts-expect-error requires an effect
         () => { plain.effect = UIColor.systemBlueColor; },
         'UIVisualEffectView.effect needs a UIVisualEffect or null, got UIColor');
  throws('effect 写样式名被拒（要的是效果对象）',
         // @ts-expect-error requires an effect
         () => { plain.effect = 'systemMaterial'; },
         'UIVisualEffectView.effect needs a UIVisualEffect or null, got "systemMaterial"');
  assert('被拒之后 effect 还是原来那个', plain.effect === blur, true);

  // ---- Giving an effect at construction ----
  const blurred = new UIVisualEffectView(blur);
  assert('new UIVisualEffectView(blur)：effect 就是它', blurred.effect === blur, true);
  assert('一个效果对象可以给多个视图用', plain.effect === blurred.effect, true);
  assert('new UIVisualEffectView(null)：effect 是 null', new UIVisualEffectView(null).effect, null);
  assert('new UIVisualEffectView(undefined)：effect 是 null',
         new UIVisualEffectView(undefined).effect, null);
  throws('构造时给视图被拒',
         // @ts-expect-error requires an effect
         () => new UIVisualEffectView(new UIView()),
         'UIVisualEffectView needs a UIVisualEffect or null');
  throws('构造时给样式名被拒（要的是效果对象）',
         // @ts-expect-error requires an effect
         () => new UIVisualEffectView('systemMaterial'),
         'UIVisualEffectView needs a UIVisualEffect or null');

  // ---- Glass: the view stores a copy ----
  //
  // Measured: blur and vibrancy are immutable; assigned to a view and read back, they are the same
  // object. Glass and the glass container have writable properties, so the view stores **a copy
  // taken at assignment**, and each read of effect gives yet another new copy. So:
  //   - what's read back isn't the object that was written, and two reads don't give the same one
  //   - changing the original object after assignment doesn't affect the view; assign it again for
  //     the change to take effect

  // ===== Ownership: the view holds the effect =====
  //
  // After JS drops its reference to the effect object, its wrapper must not be collected: reading
  // it back must give the same object, with the JS state attached to it intact. This step **doesn't
  // force GC itself** (other steps do, and more pressure would crowd them); it only keeps an effect
  // nobody holds as a control: once the control is collected, a full GC has run, and only then do
  // this group's results count
  const keptByProperty = new UIVisualEffectView();
  let controlCollected = false;
  const registry = new FinalizationRegistry(() => { controlCollected = true; });
  /** @type {UIVisualEffectView} */
  let keptByConstructor;
  (() => {
    const viaProperty = UIBlurEffect.effectWithStyle('dark');
    /** @type {any} */ (viaProperty).probe = '挂在效果的包装上（属性写入）';
    keptByProperty.effect = viaProperty;
    const viaConstructor = UIBlurEffect.effectWithStyle('light');
    /** @type {any} */ (viaConstructor).probe = '挂在效果的包装上（构造时给的）';
    keptByConstructor = new UIVisualEffectView(viaConstructor);
    registry.register(UIBlurEffect.effectWithStyle('prominent'), 'control');
  })();
  let waited = 0;
  const checkOwnership = () => {
    // registry must be held by someone, or the callback never comes
    if (registry === null) return;
    if (!controlCollected) {
      waited += 1;
      if (waited < 45) { setTimeout(checkOwnership, 1000); return; }
      console.log('--- 毛玻璃：持有边 ---');
      console.log('  ! 对照组 45 秒里没被回收，GC 没跑到，这一组未验证');
      return;
    }
    console.log('--- 毛玻璃：持有边 ---');
    assert('对照组（没人持有的效果）被回收了', controlCollected, true);
    assert('属性写进去的效果：GC 后读回来还是原来那个包装',
           /** @type {any} */ (keptByProperty.effect).probe, '挂在效果的包装上（属性写入）');
    assert('构造时给的效果：GC 后读回来还是原来那个包装',
           /** @type {any} */ (keptByConstructor.effect).probe, '挂在效果的包装上（构造时给的）');
    console.log('--- 毛玻璃：以上断言跑完 ---');
  };
  setTimeout(checkOwnership, 8000);

  // ===== On screen =====
  //
  // A row of color stripes underneath, covered by three tiles: blur + vibrant text, glass, and
  // tinted interactive glass. Whether the effects look good can only be checked by eye; this only
  // makes sure they're created and placed
  const stripes = [UIColor.systemRedColor, UIColor.systemOrangeColor, UIColor.systemYellowColor,
                   UIColor.systemGreenColor, UIColor.systemTealColor, UIColor.systemBlueColor,
                   UIColor.systemIndigoColor, UIColor.systemPurpleColor, UIColor.systemPinkColor];
  stripes.forEach((color, i) => {
    const stripe = new UIView();
    stripe.frame = new CGRect(16 + i * 38, 4, 38, 64);
    stripe.backgroundColor = color;
    host.addSubview(stripe);
  });

  /**
   * @param {number} index
   * @param {UIVisualEffect} effect
   * @returns {UIVisualEffectView}
   */
  const tile = (index, effect) => {
    const view = new UIVisualEffectView(effect);
    view.frame = new CGRect(24 + index * 112, 12, 104, 48);
    view.layer.cornerRadius = 12;
    view.clipsToBounds = true;
    host.addSubview(view);
    return view;
  };
  /**
   * @param {UIView} parent
   * @param {string} text
   */
  const caption = (parent, text) => {
    const label = new UILabel();
    label.frame = new CGRect(0, 0, 104, 48);
    label.text = text;
    label.textAlignment = 'center';
    label.font = UIFont.boldSystemFontOfSize(15);
    parent.addSubview(label);
    return label;
  };

  // First tile: blur with a vibrancy layer on top; the text goes into the vibrancy layer's
  // contentView
  const material = UIBlurEffect.effectWithStyle('systemThinMaterial');
  const blurTile = tile(0, material);
  const vivid = new UIVisualEffectView(
    UIVibrancyEffect.effectForBlurEffect(material, { style: 'label' }));
  vivid.frame = new CGRect(0, 0, 104, 48);
  blurTile.contentView.addSubview(vivid);
  caption(vivid.contentView, '模糊');

  // Second and third tiles: glass (iOS 26+)
  let hasGlass = false;
  if (typeof UIGlassEffect === 'function') {
    hasGlass = true;
    const Glass = UIGlassEffect;
    const glassTile = tile(1, Glass.effectWithStyle('regular'));
    caption(glassTile.contentView, '玻璃');

    const lively = Glass.effectWithStyle('clear');
    lively.tintColor = UIColor.colorWithRed(1, { green: 45 / 255, blue: 85 / 255, alpha: 0.35 });
    lively.isInteractive = true;
    const livelyTile = tile(2, lively);
    caption(livelyTile.contentView, '带色玻璃');
  }

  assert((hasGlass ? '三' : '一') + '块效果视图都放上去了',
         host.subviews.filter((v) => v instanceof UIVisualEffectView).length, hasGlass ? 3 : 1);
  assert('鲜明那一层在模糊的 contentView 里', vivid.superview === blurTile.contentView, true);
  console.log('  ✓ 屏幕上：一排彩条，上面三块圆角的效果——模糊（字是鲜明效果）、玻璃、' +
              '带粉色的玻璃。看起来对不对这里验不了');
}
