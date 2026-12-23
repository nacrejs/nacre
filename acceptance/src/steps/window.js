// JS creates the window and root page, then checks UIView geometry, hierarchy, appearance and text.

import { enumIgnored, ENUM_IGNORED, iosMajor } from '../support.js';
import { createWaterfall } from '../waterfall.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepWindow(ctx) {
  const { assert, scene } = ctx;
  console.log('--- JS 创建窗口 ---');
  const win = new UIWindow(scene);
  console.log('✓ new UIWindow(scene) 成功');
  console.log('  instanceof UIWindow =', win instanceof UIWindow,
              '| instanceof UIView =', win instanceof UIView,
              '| instanceof UIResponder =', win instanceof UIResponder);
  console.log('  windowScene === 传进去的 scene =', win.windowScene === scene);
  console.log('  windowLevel =', win.windowLevel, '| isKeyWindow =', win.isKeyWindow);

  console.log('  --- 延迟创建：不传 scene ---');
  const lazy = new UIWindow();
  console.log('  无参构造成功，windowScene =', lazy.windowScene, '（还没连上）');
  try { lazy.makeKeyAndVisible(); console.log('  ✗ 未连接就能调方法'); }
  catch (err) { console.log('  ✓ 未连接时调方法被拒:', err.message); }
  lazy.windowScene = scene;
  console.log('  赋值 windowScene 后原生对象才创建，isKeyWindow =', lazy.isKeyWindow);
  console.log('  windowScene === scene =', lazy.windowScene === scene);

  const vc = new UIViewController();
  // The acceptance app declares landscape (the page orientation step rotates the screen); the root
  // page normally allows only portrait
  vc.supportedInterfaceOrientations = ['portrait'];
  console.log('  new UIViewController() 成功, instanceof =', vc instanceof UIViewController);
  win.rootViewController = vc;
  console.log('  rootViewController 写入后读回是同一个 =', win.rootViewController === vc);

  // Change notifications for isKeyWindow / isHidden. Listeners must be registered before
  // makeKeyAndVisible, or the events have already been sent
  for (const type of ['becomekey', 'resignkey', 'becomevisible', 'becomehidden']) {
    win.addEventListener(type, (e) => {
      console.log('✓ 窗口事件:', e.type,
                  '| isKeyWindow =', win.isKeyWindow,
                  '| isHidden =', win.isHidden,
                  '| target 是这个窗口 =', e.target === win);
    });
  }

  win.makeKeyAndVisible();
  console.log('  makeKeyAndVisible 后 isKeyWindow =', win.isKeyWindow);
  // UIWindowScene.windows is not exposed yet (ObjC has it, we have not done it), so there is
  // nothing to look at here

  console.log('  --- UIColor：类级属性 ---');
  const bg = UIColor.systemBackgroundColor;
  console.log('  UIColor.systemBackgroundColor instanceof UIColor =', bg instanceof UIColor,
              '| instanceof NSObject =', bg instanceof NSObject);
  console.log('  两次取同一个常量是同一个对象 =', bg === UIColor.systemBackgroundColor);
  console.log('  不同常量是不同对象 =', bg !== UIColor.labelColor);
  // @ts-expect-error no such color constant
  console.log('  不存在的颜色 =', UIColor.nosuchColor);
  // @ts-expect-error UIColor cannot be constructed directly
  try { new UIColor(); console.log('  ✗ UIColor 居然能构造'); }
  catch (err) { console.log('  ✓ UIColor 不可直接构造:', err.message); }

  vc.view.backgroundColor = UIColor.systemBackgroundColor;
  assert('UIView.backgroundColor 读回 UIColor 对象',
         vc.view.backgroundColor instanceof UIColor, true);
  assert('UIView.backgroundColor 读回语义色 === UIColor.systemBackgroundColor',
         vc.view.backgroundColor === UIColor.systemBackgroundColor, true);
  vc.view.backgroundColor = null;
  assert('UIView.backgroundColor 置 null 读回 null', vc.view.backgroundColor, null);
  vc.view.backgroundColor = UIColor.systemBackgroundColor;
  console.log('  最终底色 = systemBackgroundColor（跟随深色模式）');

  // Direct V8 binding & @available -> undefined checks (Batch 1B)
  assert('new NSObject() 抛 TypeError', (() => {
    try { new (/** @type {any} */ (NSObject))(); return false; }
    catch (e) { return e instanceof TypeError; }
  })(), true);
  assert('new UIResponder() 抛 TypeError', (() => {
    try { new (/** @type {any} */ (UIResponder))(); return false; }
    catch (e) { return e instanceof TypeError; }
  })(), true);
  assert('Object.create(UIView.prototype).isHidden 抛 Illegal invocation', (() => {
    try { Object.create(UIView.prototype).isHidden; return false; }
    catch (e) { return e instanceof TypeError && /Illegal invocation/.test(e.message); }
  })(), true);
  // iOS 27.0 property is omitted on iOS 26.x runtime -> undefined
  assert('UIWindowScene 27.0 属性 closureConfirmation 在 26 平台为 undefined',
         scene.closureConfirmation, undefined);
  // iOS 26.0 members exist on 26.x runtime and are undefined below iOS 26
  if (iosMajor() >= 26) {
    assert('UIColor.redColor.standardDynamicRangeColor (26.0) 在 26+ 上可用',
           UIColor.redColor.standardDynamicRangeColor !== undefined &&
           UIColor.redColor.standardDynamicRangeColor instanceof UIColor, true);
    assert('CALayer.contentsHeadroom (26.0) 在 26+ 上可用',
           win.layer.contentsHeadroom !== undefined, true);
    assert('UIView.updatePropertiesIfNeeded (26.0) 在 26+ 上可用',
           typeof win.updatePropertiesIfNeeded, 'function');
  } else {
    assert('UIColor.redColor.standardDynamicRangeColor (26.0) 在 26 以下为 undefined',
           UIColor.redColor.standardDynamicRangeColor, undefined);
    assert('CALayer.contentsHeadroom (26.0) 在 26 以下为 undefined',
           win.layer.contentsHeadroom, undefined);
    assert('UIView.updatePropertiesIfNeeded (26.0) 在 26 以下为 undefined',
           typeof win.updatePropertiesIfNeeded, 'undefined');
  }

  console.log('  --- 结构体 ---');
  const r = new CGRect(10, 20, 100, 50);
  console.log('  ' + r, '| origin =', '' + r.origin, '| size =', '' + r.size);
  console.log('  origin / size 不参与 JSON =', JSON.stringify(r));
  // @ts-expect-error struct fields are read-only
  try { r.x = 999; console.log('  ✗ 结构体居然能改'); }
  catch (err) { console.log('  ✓ 改结构体被拒:', err.message); }
  // @ts-expect-error missing height; struct fields must all be present
  try { vc.view.frame = { x: 0, y: 0, width: 10 }; console.log('  ✗ 缺字段居然通过'); }
  catch (err) { console.log('  ✓ 缺字段被拒:', err.message); }

  console.log('  --- UIView 的几何 ---');
  console.log('  rootView.frame =', '' + vc.view.frame);
  console.log('  rootView.bounds =', '' + vc.view.bounds);
  console.log('  rootView.center =', '' + vc.view.center);
  console.log('  safeAreaInsets =', '' + vc.view.safeAreaInsets);

  // Layout: a vertically scrolling waterfall, one section per step (see waterfall.js). From here on
  // each step puts things into its own section and no longer touches the root view directly
  const waterfall = createWaterfall(vc);
  ctx.section = waterfall.section;
  ctx.column = waterfall.column;
  ctx.dock = waterfall.dock;
  // What this part checks is "superview and subview", so it uses a section's content area as
  // the superview
  const canvas = waterfall.section('UIView：几何、层级、外观', 230);

  console.log('  --- 建子视图 ---');
  const box = new UIView();
  console.log('  new UIView() 成功, instanceof UIView =', box instanceof UIView,
              '| instanceof UIResponder =', box instanceof UIResponder);
  box.frame = new CGRect(16, 0, 200, 120);
  box.backgroundColor = UIColor.systemIndigoColor;
  console.log('  写入 frame 后读回 =', '' + box.frame);
  console.log('  写入时用普通对象也行：');
  const box2 = new UIView();
  box2.frame = { x: 36, y: 150, width: 160, height: 80 };
  box2.backgroundColor = UIColor.systemTealColor;
  box2.alpha = 0.6;
  console.log('    box2.frame =', '' + box2.frame, '| alpha =', box2.alpha);

  console.log('  --- 层级 ---');
  console.log('  加之前 superview =', box.superview, '| window =', box.window);
  canvas.addSubview(box);
  canvas.addSubview(box2);
  console.log('  addSubview 之后 superview === 父视图 =', box.superview === canvas);
  console.log('  box.window === win =', box.window === win);
  console.log('  父视图.subviews.length =', canvas.subviews.length);
  console.log('  subviews[0] === box =', canvas.subviews[0] === box);
  console.log('  isDescendantOfView(父视图) =', box.isDescendantOfView(canvas));

  box.tag = 42;
  console.log('  viewWithTag(42) === box =', canvas.viewWithTag(42) === box);
  console.log('  viewWithTag(99) =', canvas.viewWithTag(99));

  console.log('  --- insertSubview 的 options ---');
  const box3 = new UIView();
  box3.frame = new CGRect(76, 50, 120, 120);
  box3.backgroundColor = UIColor.systemOrangeColor;
  canvas.insertSubview(box3, { aboveSubview: box });
  console.log('  insertSubview(aboveSubview) 后 subviews.length =',
              canvas.subviews.length);
  console.log('  box3 在 box 之后 =',
              canvas.subviews.indexOf(box3) > canvas.subviews.indexOf(box));
  // @ts-expect-error options must say where to insert
  try { canvas.insertSubview(box3, {}); console.log('  ✗ 空 options 居然通过'); }
  catch (err) { console.log('  ✓ 空 options 被拒:', err.message); }

  console.log('  --- 坐标转换 ---');
  console.log('  box 的原点转到 父视图 =',
              '' + box.convertPoint(new CGPoint(0, 0), { toView: canvas }));
  console.log('  sizeThatFits({200,200}) =',
              '' + box.sizeThatFits(new CGSize(200, 200)));

  console.log('  --- 移除 ---');
  const tmp = new UIView();
  canvas.addSubview(tmp);
  const before = canvas.subviews.length;
  tmp.removeFromSuperview();
  console.log('  removeFromSuperview:', before, '→', canvas.subviews.length,
              '| superview =', tmp.superview);

  console.log('  --- 枚举：字符串 ---');
  box.contentMode = 'scaleAspectFit';
  console.log('  contentMode 写入后读回 =', box.contentMode);
  assert('瞎写的枚举值：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error 'cover' is not a UIViewContentMode
    box.contentMode = 'cover';
  }, () => box.contentMode), ENUM_IGNORED);
  // Known gap: a misspelled property name does not raise an error. JS wrapper objects are
  // extensible, so the assignment just attaches an ordinary property to the JS object without
  // going through the bridge, and the native layer's "no such writable property" can no longer
  // be triggered
  // @ts-expect-error exactly this gap: the runtime does not catch it, type checking does
  box.noSuchPropertyOops = 1;
  // @ts-expect-error same as above
  console.log('  属性名拼错 =', box.noSuchPropertyOops,
              '← 悄悄挂在 JS 对象上了，没到原生层（已知缺口）');
  console.log('  普通 UIView 的 intrinsicContentSize =',
              '' + box.intrinsicContentSize, '（-1 表示没有固有尺寸）');

  console.log('  --- 严格模式 ---');
  // Read-only properties: readonly at the iOS level, so failing to write is correct, but it must
  // not be silent
  try {
    // @ts-expect-error superview is read-only
    box.superview = null;
    console.log('  ✗ 写只读属性居然没动静');
  } catch (err) {
    console.log('  ✓ 写只读属性被拒:', err.constructor.name);
  }
  // Struct fields: this one always throws (it has its own throwing setter), and still throws in
  // strict mode
  // @ts-expect-error struct fields are read-only
  try { box.frame.x = 10; console.log('  ✗ 改结构体字段居然通过'); }
  catch (err) { console.log('  ✓ 改结构体字段被拒:', err.message); }
  // Assignment to an undeclared name: in sloppy mode it would quietly create a global
  try {
    // @ts-expect-error undeclared variable
    undeclaredOops = 1;
    console.log('  ✗ 未声明的赋值建出了 globalThis.undeclaredOops =',
                /** @type {any} */ (globalThis).undeclaredOops);
  } catch (err) {
    console.log('  ✓ 未声明的赋值被拒:', err.constructor.name);
  }

  console.log('  --- UIFont ---');
  const f17 = UIFont.systemFontOfSize(17);
  console.log('  systemFontOfSize(17):', f17.fontName, '| pointSize =', f17.pointSize,
              '| lineHeight =', f17.lineHeight.toFixed(2));
  const bold = UIFont.systemFontOfSize(28, { weight: 'bold' });
  console.log('  systemFontOfSize(28, {weight:bold}):', bold.fontName);
  const body = UIFont.preferredFontForTextStyle('body');
  console.log('  preferredFontForTextStyle(body): pointSize =', body.pointSize,
              '（跟随系统文字大小设置）');
  console.log('  同一个 systemFontOfSize(17) 取两次 ===',
              UIFont.systemFontOfSize(17) === f17);
  // @ts-expect-error UIFont cannot be constructed directly; use the class methods
  try { new UIFont(); console.log('  ✗ UIFont 居然能构造'); }
  catch (err) { console.log('  ✓ UIFont 不可直接构造:', err.message); }

  // An enum in an argument position throws like one in a property position; it does not silently
  // return null or fall back to a default
  try {
    // @ts-expect-error 'extrabold' is not a UIFontWeight
    UIFont.systemFontOfSize(17, { weight: 'extrabold' });
    console.log('  ✗ 瞎写的字重居然通过');
  } catch (err) {
    console.log('  ✓ 认不出的字重被拒:', err.constructor.name + ':', err.message);
  }
  try {
    // @ts-expect-error 'subtitle' is not a UIFontTextStyle
    UIFont.preferredFontForTextStyle('subtitle');
    console.log('  ✗ 瞎写的文本样式居然通过');
  } catch (err) {
    console.log('  ✓ 认不出的文本样式被拒:', err.message);
  }
  // "There is no such thing" and "you asked wrong" must be distinguishable: a font name that is not
  // found is a valid answer
  console.log('  找不到的字体名 =', UIFont.fontWithName('NoSuchFont', { size: 17 }),
              '← 合法答案，不是错误');

  console.log('  --- UILabel ---');
  const title = new UILabel();
  console.log('  instanceof UILabel =', title instanceof UILabel,
              '| instanceof UIView =', title instanceof UIView);
  title.text = 'Hello, Nacre';
  const titleFont = UIFont.systemFontOfSize(34, { weight: 'bold' });
  title.font = titleFont;
  title.textColor = UIColor.labelColor;
  title.textAlignment = 'center';
  console.log('  text =', JSON.stringify(title.text),
              '| textAlignment =', title.textAlignment);
  console.log('  font 读回 === 刚设进去的那个 =', title.font === titleFont);

  // Intrinsic size: the text knows how big it should be. This is reading layout synchronously
  const fit = title.intrinsicContentSize;
  console.log('  intrinsicContentSize =', '' + fit, '← 文字自己算出来的');
  console.log('  sizeThatFits({402,999}) =',
              '' + title.sizeThatFits(new CGSize(402, 999)));

  // The large title goes at the top of the waterfall. It is an arranged subview; its position and
  // width are set by the container, no frame needed
  waterfall.column.insertArrangedSubview(title, { atIndex: 0 });

  console.log('  --- 多行 + 截断 ---');
  const body2 = new UILabel();
  // Deliberately long, to make sure it exceeds two lines without a line limit, so the line limit
  // can be tested
  body2.text = '这是一段刻意写得很长的说明文字，用来验证多行排版、行数限制和' +
               '尾部截断是不是真的生效了。如果行数限制没起作用，不限行数时' +
               '算出来的高度就会和限制两行时一样，那这个用例就白写了。';
  body2.font = UIFont.systemFontOfSize(15);
  body2.textColor = UIColor.secondaryLabelColor;
  body2.lineBreakMode = 'byTruncatingTail';
  body2.textAlignment = 'natural';
  const w = vc.view.bounds.width - 48;
  body2.preferredMaxLayoutWidth = w;

  body2.numberOfLines = 0;
  const freeFit = body2.sizeThatFits(new CGSize(w, 9999));
  body2.numberOfLines = 2;
  const bodyFit = body2.sizeThatFits(new CGSize(w, 9999));
  console.log('  numberOfLines = 2 | lineBreakMode =', body2.lineBreakMode);
  console.log('  限两行 =', '' + bodyFit, '| 不限行数 =', '' + freeFit);
  console.log('  行数限制生效 =', freeFit.height > bodyFit.height,
              '（不限行数更高）');

  console.log('  --- 等宽字体 ---');
  const mono = new UILabel();
  mono.text = '0123456789';
  mono.font = UIFont.monospacedSystemFontOfSize(20, { weight: 'medium' });
  mono.textColor = UIColor.systemTealColor;
  mono.textAlignment = 'center';
  const monoFit = mono.intrinsicContentSize;
  // Only once the heights of both texts are measured do we know how tall this section needs to be
  const textHost = waterfall.section('UILabel：多行截断、等宽字体',
                                     bodyFit.height + 12 + monoFit.height);
  body2.frame = new CGRect(24, 0, w, bodyFit.height);
  textHost.addSubview(body2);
  mono.frame = new CGRect(0, bodyFit.height + 12, vc.view.bounds.width, monoFit.height);
  textHost.addSubview(mono);
  console.log('  等宽字体 =', mono.font.fontName);

  ctx.vc = vc;
  ctx.win = win;
}
