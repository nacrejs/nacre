// How arguments are converted: per Web IDL. This file grows step by step:
//   Step 1: members of options whose value is undefined are treated as absent
//   Step 2: the API layer converts by type (number, integer, boolean, string)
//   Step 3: the native layer only validates and never converts (can't be reached from here)
//   Step 4: exception guards at the entry points: even exceptions UIKit throws itself must not
//   terminate the process
//   Step 5: object arguments are not converted; anything other than the required class throws

/** @param {import("../main.js").StepContext} ctx */
export function stepConversion(ctx) {
  const { assert } = ctx;
  // ===== Argument conversion =====
  //
  // It started with trial feedback: writing { atIndex: undefined } crashed the App outright, and
  // JS's try/catch couldn't catch it. Producing undefined from a conditional expression is very
  // common.
  console.log('--- 参数转换：options 里的 undefined ---');

  /**
   * Runs some code and returns the message of the error it throws; null if it doesn't throw.
   * @param {() => void} run
   */
  const thrown = (run) => {
    try {
      run();
      return null;
    } catch (err) {
      return /** @type {Error} */ (err).name + ': ' + /** @type {Error} */ (err).message;
    }
  };

  // ---- The three places from the feedback: these used to crash ----
  const parent = new UIView();
  const child = new UIView();
  assert('insertSubview 的 atIndex 是 undefined：等于没带，走到「三选一」的报错',
         thrown(() => parent.insertSubview(child, /** @type {any} */ ({ atIndex: undefined }))),
         'TypeError: insertSubview needs one of { atIndex } / { belowSubview } / { aboveSubview }');
  assert('没插进去', parent.subviews.length, 0);

  const stack = new UIStackView();
  assert('insertArrangedSubview 的 atIndex 是 undefined：必填的没带',
         thrown(() => stack.insertArrangedSubview(child, /** @type {any} */ ({ atIndex: undefined }))),
         'TypeError: insertArrangedSubview needs { atIndex }');

  // A 2×2 PNG
  const png = new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 2, 0, 0, 0, 2,
    8, 6, 0, 0, 0, 114, 182, 13, 36, 0, 0, 0, 17, 73, 68, 65, 84, 120, 156, 99, 248, 207,
    192, 240, 31, 132, 25, 96, 12, 0, 71, 202, 7, 249, 103, 89, 110, 183, 0, 0, 0, 0, 73,
    69, 78, 68, 174, 66, 96, 130]);
  const blob = new Blob([png]);
  const plain = UIImage.imageWithData(blob);
  const withUndefined = UIImage.imageWithData(blob, { scale: undefined });
  const scaled = UIImage.imageWithData(blob, { scale: 2 });
  assert('基线：这张图解得出来', plain !== null && '' + plain.size, 'CGSize(2, 2)');
  assert('imageWithData 的 scale 是 undefined：等于没带',
         withUndefined !== null && '' + withUndefined.size, 'CGSize(2, 2)');
  assert('对照：真的带了 scale 是另一个结果', scaled !== null && '' + scaled.size, 'CGSize(1, 1)');

  // ---- Other entry points of the same kind ----
  assert('整个 options 传 null：当成空对象',
         thrown(() => parent.insertSubview(child, /** @type {any} */ (null))),
         'TypeError: insertSubview needs one of { atIndex } / { belowSubview } / { aboveSubview }');
  const font = UIFont.systemFontOfSize(17, { weight: undefined });
  assert('systemFontOfSize 的 weight 是 undefined：用默认字重',
         font.pointSize, UIFont.systemFontOfSize(17).pointSize);
  const anchorHost = new UIView();
  const fixed = anchorHost.widthAnchor.constraintEqualToConstant(40);
  const equal = anchorHost.heightAnchor.constraintEqualToAnchor(
    anchorHost.widthAnchor, { multiplier: undefined, constant: undefined });
  assert('约束的 multiplier 是 undefined：默认 1', equal.multiplier, 1);
  assert('约束的 constant 是 undefined：默认 0', equal.constant, 0);
  assert('（对照）常数约束照常', fixed.constant, 40);

  // ---- Classes the runtime implements itself in JS had the same problem ----
  // { method: undefined } used to produce the method name "UNDEFINED"
  const request = new Request('https://example.com/', { method: undefined, headers: undefined });
  assert('Request 的 method 是 undefined：默认 GET', request.method, 'GET');
  assert('（对照）带了就用带的', new Request('https://example.com/', { method: 'post' }).method,
         'POST');
  const response = new Response(null, { status: undefined, statusText: undefined });
  assert('Response 的 status 是 undefined：默认 200', response.status, 200);
  assert('Response 的 statusText 是 undefined：默认空串', response.statusText, '');
  assert('Blob 的 type 是 undefined：默认空串', new Blob(['a'], { type: undefined }).type, '');

  // ===== Step 2: the API layer converts by type =====
  //
  // The rules match Number() / Boolean() / String(), so it feels like the Web:
  // audio.volume = '0.5', button.disabled = 'false', el.textContent = 5.
  // The type definitions stay strict (like lib.dom), so everything below has to be cast to any to
  // be written at all.
  console.log('--- 参数转换：按类型转 ---');
  const view = /** @type {any} */ (new UIView());
  const label = /** @type {any} */ (new UILabel());

  // ---- Numbers ----
  view.alpha = '0.5';
  assert("数：'0.5' 是 0.5", view.alpha, 0.5);
  view.alpha = true;
  assert('数：true 是 1', view.alpha, 1);
  view.alpha = null;
  assert('数：null 是 0（和 audio.volume = null 一样）', view.alpha, 0);
  view.alpha = 1;
  assert('数：undefined 转不出来，抛',
         thrown(() => { view.alpha = undefined; }),
         'TypeError: alpha must be a finite number, got undefined');
  assert("数：'abc' 抛", thrown(() => { view.alpha = 'abc'; }),
         'TypeError: alpha must be a finite number, got "abc"');
  assert('数：NaN 抛', thrown(() => { view.alpha = NaN; }),
         'TypeError: alpha must be a finite number, got NaN');
  assert('数：Infinity 抛', thrown(() => { view.alpha = Infinity; }),
         'TypeError: alpha must be a finite number, got Infinity');
  assert('数：对象抛', thrown(() => { view.alpha = {}; }),
         'TypeError: alpha must be a finite number, got an object');
  assert('抛了之后原值没动（以前 undefined 会把它静默写成 0）', view.alpha, 1);

  // ---- Integers ----
  view.tag = '7';
  assert("整数：'7' 是 7", view.tag, 7);
  view.tag = 3.9;
  assert('整数：3.9 向零取整是 3', view.tag, 3);
  view.tag = -3.9;
  assert('整数：-3.9 向零取整是 -3', view.tag, -3);
  assert('整数：NaN 抛，不学 Web 老接口的「当成 0」', thrown(() => { view.tag = NaN; }),
         'TypeError: tag must be a finite number, got NaN');
  label.numberOfLines = '2';
  assert("整数：numberOfLines = '2'", label.numberOfLines, 2);

  // ---- Booleans: JS truthiness ----
  /** @type {Array<[unknown, boolean]>} */
  const truthiness = [[1, true], [0, false], ['false', true], ['', false], [null, false],
                      [undefined, false], [{}, true], [NaN, false]];
  const wrong = truthiness.filter(([given, expected]) => {
    view.isHidden = given;
    return view.isHidden !== expected;
  });
  assert("布尔：1 / 0 / 'false' / '' / null / undefined / {} / NaN 都按真假值", wrong.length, 0);
  view.isHidden = false;

  // ---- Strings ----
  label.text = 5;
  assert("可空字符串：5 是 '5'（和 textContent 一样）", label.text, '5');
  label.text = true;
  assert("可空字符串：true 是 'true'", label.text, 'true');
  label.text = undefined;
  assert('可空字符串：undefined 是 null', label.text, null);
  label.text = 'x';
  label.text = null;
  assert('可空字符串：null 是 null', label.text, null);
  const field = /** @type {any} */ (new UITextField());
  field.text = 42;
  assert("不可空字符串：42 是 '42'", field.text, '42');
  field.text = null;
  assert("不可空字符串：null 是空串，不是 'null'", field.text, '');

  // ---- Arrays ----
  const gradient = /** @type {any} */ (new CAGradientLayer());
  gradient.locations = ['0', 0.5, true];
  assert('数的数组：元素逐个转', gradient.locations.join(','), '0,0.5,1');
  gradient.locations = null;
  assert('数的数组：null 就是 null', gradient.locations, null);
  assert('数的数组：元素转不出来，点名是第几个',
         thrown(() => { gradient.locations = [0, 'x']; }),
         'TypeError: locations[1] must be a finite number, got "x"');
  assert('数的数组：给的不是数组',
         thrown(() => { gradient.locations = 5; }),
         'TypeError: locations must be an array of numbers or null, got 5');

  // ---- "A number, or a name" ----
  const column = /** @type {any} */ (new UIStackView());
  column.spacing = '12';
  assert("spacing = '12'：看着像数的字符串按数用", column.spacing, 12);
  column.spacing = 'system';
  assert("spacing = 'system'：名字原样交给原生", column.spacing, 'system');

  // ---- The infinity special case is still there ----
  const anim = /** @type {any} */ (CABasicAnimation.animationWithKeyPath('opacity'));
  anim.repeatCount = Infinity;
  assert('repeatCount = Infinity 仍然合法', anim.repeatCount, Infinity);
  anim.repeatCount = '3';
  assert("repeatCount = '3'", anim.repeatCount, 3);

  // ---- Method arguments ----
  const sized = /** @type {any} */ (UIFont).systemFontOfSize('17');
  assert("systemFontOfSize('17')", sized.pointSize, 17);
  assert('systemFontOfSize(NaN)：以前是闪退',
         thrown(() => /** @type {any} */ (UIFont).systemFontOfSize(NaN)),
         'TypeError: size must be a finite number, got NaN');
  const box = /** @type {any} */ (new UIView());
  const first = new UIView();
  const second = new UIView();
  box.addSubview(first);
  box.insertSubview(second, { atIndex: '0' });
  assert("insertSubview 的 atIndex = '0'", box.subviews[0] === second, true);
  assert('insertSubview 的 atIndex = NaN：以前是闪退',
         thrown(() => box.insertSubview(new UIView(), { atIndex: NaN })),
         'TypeError: atIndex must be a finite number, got NaN');
  assert('没插进去', box.subviews.length, 2);
  first.tag = 9;
  assert("viewWithTag('9')", box.viewWithTag('9') === first, true);
  const titled = /** @type {any} */ (UIButton.buttonWithType('system'));
  titled.setTitle(5, { forState: ['normal'] });
  assert("setTitle(5)：标题是 '5'", titled.titleForState('normal'), '5');

  // ---- Struct constructors ----
  assert('new CGPoint()：不给的参数是 0', '' + new (/** @type {any} */ (CGPoint))(), 'CGPoint(0, 0)');
  assert("new CGPoint('3', null)", '' + new (/** @type {any} */ (CGPoint))('3', null), 'CGPoint(3, 0)');
  assert('new CGPoint(NaN, 0)：以前静默变成 0，现在抛',
         thrown(() => new CGPoint(NaN, 0)),
         'TypeError: a struct field must be a finite number, got NaN');

  // ===== Step 3: the native layer only validates =====
  //
  // Native type errors can't be reached from here: by the time a value gets to native, the layer
  // above has already converted it. That layer was verified with a one-off probe. What's kept here
  // are the few places the probe caught, and the fact that native still guards the "value ranges".
  console.log('--- 参数转换：原生层把关 ---');
  const host = /** @type {any} */ (new CALayer());
  host.insertSublayer(new CALayer(), { atIndex: '0' });
  assert("insertSublayer 的 atIndex = '0'：按整数用", host.sublayers.length, 1);
  assert('insertSublayer 的 atIndex = -1：范围不对，原生拒',
         thrown(() => host.insertSublayer(new CALayer(), { atIndex: -1 })),
         'TypeError: insertSublayer:atIndex: index must not be negative');
  assert('没插进去', host.sublayers.length, 1);
  assert("imageWithData 的 scale = 'big'：转不出数",
         thrown(() => /** @type {any} */ (UIImage).imageWithData(new Blob([png]), { scale: 'big' })),
         'TypeError: scale must be a finite number, got "big"');
  assert('imageWithData 给的不是 Blob',
         thrown(() => /** @type {any} */ (UIImage).imageWithData(new UIView())),
         'TypeError: imageWithData needs a Blob');
  assert('imageNamed(5)：名字按字符串用，找不到是 null，不抛',
         /** @type {any} */ (UIImage).imageNamed(5), null);

  // ===== Step 4: exception guards at the entry points =====
  //
  // The first three steps deal with "argument types". Another class of exception is thrown by UIKit
  // itself: every argument type is right, but it doesn't accept the call. These also used to crash
  // outright. Now every entry point where the engine calls native is wrapped, and the caught
  // exception becomes a TypeError.
  console.log('--- 参数转换：入口的异常保护 ---');
  const loner = new UIView();
  // Adding a view as its own subview. UIKit's own words are Can't add self as subview
  const caught = thrown(() => loner.addSubview(loner));
  console.log('  实测：addSubview(自己) → ' + caught);
  assert('UIKit 抛的异常被接住，变成 TypeError',
         caught !== null && caught.startsWith('TypeError: addSubview: raised NS'), true);
  assert('报错里带着 UIKit 给的原因', caught !== null && caught.includes('self'), true);
  assert('没加进去', loner.subviews.length, 0);
  // After it's caught, the object and the whole runtime are still usable
  const after = new UIView();
  loner.addSubview(after);
  assert('之后照常能用', loner.subviews.length, 1);

  // Direct native bindings (registered via NacreRegisterNativeClass / NacreExtendNativeClass) must
  // also catch ObjC NSException and convert it to a JS TypeError rather than crashing.
  const isolatedView = new UIView();
  const directConstraint = isolatedView.widthAnchor.constraintEqualToConstant(100);
  const directCaught = thrown(() => { directConstraint.priority = 1001; });
  console.log('  实测：直绑 NSLayoutConstraint.priority = 1001 → ' + directCaught);
  assert('直绑路径 UIKit 抛的异常也被接住，变成 TypeError',
         directCaught !== null && directCaught.startsWith('TypeError: ') &&
         directCaught.includes('raised NS'), true);
  assert('原约束优先级没被改坏', directConstraint.priority, 1000);
  directConstraint.priority = 500;
  assert('直绑异常之后对象照常能用', directConstraint.priority, 500);

  // ===== Step 5: object arguments =====
  //
  // Web IDL's rule for objects is "no conversion": el.appendChild(5) is a TypeError.
  // A wrong type here used to be treated as nil and the whole call was skipped: nothing happened,
  // and nothing was reported.
  console.log('--- 参数转换：对象参数 ---');
  const owner = /** @type {any} */ (new UIView());
  const kid = new UIView();
  const notView = UIFont.systemFontOfSize(12);   // a native object, but not a view
  const needsView = 'TypeError: addSubview needs a UIView';
  assert('addSubview(不是视图的原生对象)', thrown(() => owner.addSubview(notView)), needsView);
  assert('addSubview(null)', thrown(() => owner.addSubview(null)), needsView);
  assert('addSubview(5)', thrown(() => owner.addSubview(5)), needsView);
  assert('addSubview()', thrown(() => owner.addSubview()), needsView);
  assert('一个都没加进去', owner.subviews.length, 0);
  owner.addSubview(kid);
  assert('insertSubview 的 belowSubview 不是视图',
         thrown(() => owner.insertSubview(new UIView(), { belowSubview: notView })),
         'TypeError: insertSubview needs a UIView');
  assert('bringSubviewToFront(不是视图)', thrown(() => owner.bringSubviewToFront(notView)),
         'TypeError: bringSubviewToFront needs a UIView');
  assert('isDescendantOfView(不是视图)', thrown(() => owner.isDescendantOfView(notView)),
         'TypeError: isDescendantOfView needs a UIView');
  assert('addLayoutGuide(不是 layout guide)', thrown(() => owner.addLayoutGuide(kid)),
         'TypeError: addLayoutGuide needs a UILayoutGuide');
  assert('addArrangedSubview(不是视图)',
         thrown(() => /** @type {any} */ (new UIStackView()).addArrangedSubview(notView)),
         'TypeError: addArrangedSubview needs a UIView');
  assert('子视图还是原来那一个', owner.subviews.length, 1);

  // Arguments that could always be omitted: null works as usual; only the wrong class throws
  assert('convertPoint 的 toView 是 null：换算到窗口坐标，不抛',
         thrown(() => owner.convertPoint(new CGPoint(1, 2), { toView: null })), null);
  assert('convertPoint 的 toView 不是视图',
         thrown(() => owner.convertPoint(new CGPoint(1, 2), { toView: notView })),
         'TypeError: convertPoint needs a UIView or null');
  const pressable = /** @type {any} */ (UIButton.buttonWithType('system'));
  assert('setImage(null)：清掉这个状态的图，不抛',
         thrown(() => pressable.setImage(null, { forState: ['normal'] })), null);
  assert('setImage(不是图)',
         thrown(() => pressable.setImage(kid, { forState: ['normal'] })),
         'TypeError: setImage needs a UIImage or null');

  // Properties whose value is a native object
  const caption = /** @type {any} */ (new UILabel());
  const fontBefore = caption.font;
  assert('font = 一个颜色对象',
         thrown(() => { caption.font = UIColor.systemRedColor; }),
         'TypeError: UILabel.font needs a UIFont or null, got UIColor');
  assert("font = 'Helvetica'：字符串不是原生对象",
         thrown(() => { caption.font = 'Helvetica'; }),
         'TypeError: UILabel.font needs a UIFont or null, got "Helvetica"');
  assert('被拒之后字体没变（以前会被静默清掉）', caption.font === fontBefore, true);
  assert('backgroundColor = 字符串带视图和属性名',
         thrown(() => { caption.backgroundColor = '#ff0000'; }),
         'TypeError: UILabel.backgroundColor needs a UIColor or null, got "#ff0000"');
  assert('tintColor = 字符串带视图和属性名',
         thrown(() => { caption.tintColor = '#ff0000'; }),
         'TypeError: UILabel.tintColor needs a UIColor or null, got "#ff0000"');
  const picture = /** @type {any} */ (new UIImageView());
  assert('image = 一个视图', thrown(() => { picture.image = kid; }),
         'TypeError: UIImageView.image needs a UIImage or null, got UIView');
  assert('image = null：照常', thrown(() => { picture.image = null; }), null);
  const outline = /** @type {any} */ (new CAShapeLayer());
  assert('path = 一个视图', thrown(() => { outline.path = kid; }),
         'TypeError: CAShapeLayer.path needs a UIBezierPath or null, got UIView');
  assert('strokeColor 给颜色对象：照常（别被 path 的检查误伤）',
         thrown(() => { outline.strokeColor = UIColor.systemRedColor; }), null);

  // Array arguments: every element must be that class. Elements that weren't used to be silently
  // filtered out
  assert('activateConstraints([1, 2, 3])',
         thrown(() => /** @type {any} */ (NSLayoutConstraint).activateConstraints([1, 2, 3])),
         'TypeError: activateConstraints needs a list of NSLayoutConstraint');
  const real = kid.widthAnchor.constraintEqualToConstant(10);
  assert('activateConstraints([约束, 视图])：混进一个别的也抛',
         thrown(() => /** @type {any} */ (NSLayoutConstraint).activateConstraints([real, kid])),
         'TypeError: activateConstraints needs a list of NSLayoutConstraint');
  assert('整批都没激活', real.isActive, false);
  NSLayoutConstraint.activateConstraints([real]);
  assert('（对照）全是约束时照常', real.isActive, true);
}
