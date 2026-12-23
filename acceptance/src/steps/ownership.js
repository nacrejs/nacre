// Ownership mirror: whether wrapper identity survives GC.

/** @param {import("../main.js").StepContext} ctx */
export function stepOwnership(ctx) {
  const { assert } = ctx;
  // ===== Ownership mirror =====
  //
  // The JS wrappers of native objects are weak, so what must be checked is "whether wrapper
  // identity survives GC". The runtime has no way to force GC; it can only create garbage to push
  // V8 into collecting, and use a wrapper **without an owner** as the control: only if the
  // control's identity is lost too has GC really run, and only then do this run's results count. If
  // the control isn't lost, report "unverified" rather than pretending to pass.
  console.log('--- 所有权镜像（GC 之后身份是否保持）---');
  const probeHost = new UIView();
  // Regression: native anchors hold the view weakly; JS keeps only the
  // anchor, and building a constraint from it and activating it after the view's wrapper was GC'd
  // was measured to SIGSEGV before the ownership mirror was added.
  const orphanAnchor = (() => new UIView().widthAnchor)();
  {
    const probeBox = new UIView();
    /** @type {any} */ (probeBox).probe = '挂在包装上的 JS 状态';
    probeHost.addSubview(probeBox);
    // Another ownership edge: property writes. Pick a color not used elsewhere, so nothing else
    // holds it
    /** @type {any} */ (UIColor.systemGreenColor).probe = '挂在颜色包装上';
    probeHost.backgroundColor = UIColor.systemGreenColor;
    // Control: a class constant's wrapper, held by nobody on the JS side
    /** @type {any} */ (UIColor.systemBrownColor).probe = '对照';
    // The sublayer edge: JS drops the reference after addSublayer, and the wrapper must stay alive
    const probeGradient = new CAGradientLayer();
    /** @type {any} */ (probeGradient).probe = '挂在图层包装上';
    probeHost.layer.addSublayer(probeGradient);
    // The gesture recognizer edge: JS also drops the reference after addGestureRecognizer
    const probeTap = new UITapGestureRecognizer();
    /** @type {any} */ (probeTap).probe = '挂在识别器包装上';
    probeHost.addGestureRecognizer(probeTap);
    // The local references disappear at the end of this block; after that only the mirror holds
    // them
  }

  // ===== Things stored per state (UIButton) =====
  //
  // This group really did leak once: setImage:forState: handed the image to native, and native
  // retained it, but the JS side recorded no ownership edge, and imageForState read it back through
  // a plain getter. After dropping the JS reference and a GC, reading it back gave a brand-new
  // wrapper.
  //
  // **The four objects must be in exactly equivalent positions**: all stored with let, all
  // explicitly set to null. Otherwise, during the first GC the stack frame is still alive and the
  // tested objects are marked reachable from registers, while the control, never stored in a
  // variable, never was; whichever survives proves nothing. Equivalent positions are a precondition
  // only when asserting "should die".
  const stateButton = UIButton.buttonWithType('system');
  stateButton.frame = new CGRect(-200, -200, 10, 10);   // out of the way of the UI
  probeHost.addSubview(stateButton);                    // the button itself goes into the tree

  const dotBase = UIImage.imageNamed('JS/assets/dot');
  if (dotBase != null) {
    // A derived image is a brand-new native object, held by nothing else
    let stateImage = /** @type {UIImage|null} */ (
      dotBase.imageWithRenderingMode('alwaysTemplate'));
    /** @type {any} */ (stateImage).probe = '按状态存的图';
    stateButton.setImage(stateImage, { forState: ['normal'] });
    assert('基线：setImage 之后读回来就是同一个包装',
           stateButton.imageForState('normal') === stateImage, true);

    // These two color constants aren't used anywhere else
    let stateColor = /** @type {UIColor|null} */ (UIColor.systemMintColor);
    /** @type {any} */ (stateColor).probe = '按状态存的颜色';
    stateButton.setTitleColor(stateColor, { forState: ['normal'] });

    let stateBg = /** @type {UIImage|null} */ (dotBase.imageWithRenderingMode('alwaysOriginal'));
    /** @type {any} */ (stateBg).probe = '按状态存的背景图';
    stateButton.setBackgroundImage(stateBg, { forState: ['normal'] });

    stateImage = null; stateColor = null; stateBg = null;
  } else {
    console.log('  ! 取不到 dot 图，按状态那一组未验证');
  }

  // ===== new Blob() =====
  //
  // This isn't an ownership edge problem, but it only shows after GC, so it's checked here.
  // Blob's constructor used to copy only the handle's **number** onto itself; the wrapper object
  // the engine registered was held by nobody and became garbage. When that was collected the native
  // data was released with it, while the Blob object itself was still alive and well, minus its
  // data: size read null, and imageWithData said it wasn't a Blob.
  // Using it right after creation worked, so it was hard to run into normally.
  const keptBlob = new Blob([new Uint8Array([1, 2, 3])]);
  assert('基线：刚建的 Blob 有 3 个字节', keptBlob.size, 3);

  function makeGarbage() {
    for (let i = 0; i < 20; i++) {
      /** @type {object[]} */ const junk = [];
      for (let j = 0; j < 3000; j++) junk.push({ i, j, s: 'x'.repeat(16) + j });
    }
  }

  /** @param {number} roundsLeft */
  function waitForRealGC(roundsLeft) {
    makeGarbage();
    const controlCollected = /** @type {any} */ (UIColor.systemBrownColor).probe === undefined;
    if (!controlCollected && roundsLeft > 0) {
      setTimeout(() => waitForRealGC(roundsLeft - 1), 0);
      return;
    }
    if (!controlCollected) {
      console.log('  ! 对照组始终没被回收，GC 没跑够，这一轮未验证');
      return;
    }
    assert('对照组（无所有者）GC 后身份丢失', controlCollected, true);
    const kids = probeHost.subviews;
    assert('镜像持有的 view，GC 后挂在包装上的状态还在',
           /** @type {any} */ (kids[0]).probe, '挂在包装上的 JS 状态');
    // Color properties now read as strings and can't carry .probe. The property edge itself is now
    // checked by its value still being there
    assert('属性边：GC 后颜色属性还是那个值', probeHost.backgroundColor, UIColor.systemGreenColor);
    // Sublayers: probeHost.layer still carries a few subviews' layers, so filter by probe
    const keptLayers = probeHost.layer.sublayers
      .map((l) => /** @type {any} */ (l).probe)
      .filter((probe) => probe !== undefined);
    assert('子图层：GC 后包装还是原来那个', keptLayers.join(','), '挂在图层包装上');

    const keptGestures = probeHost.gestureRecognizers
      .map((g) => /** @type {any} */ (g).probe)
      .filter((probe) => probe !== undefined);
    assert('手势识别器：GC 后包装还是原来那个', keptGestures.join(','), '挂在识别器包装上');

    assert('new Blob()：GC 之后数据还在', keptBlob.size, 3);

    // Before the mirror was added, this was a segfault, not an assertion failure
    const late = orphanAnchor.constraintEqualToConstant(50);
    late.isActive = true;
    assert('GC 之后用孤儿锚点建约束并激活', late.constant, 50);
    assert('它的 view 还活着', late.isActive, true);

    // The three stored per state. The control is already gone, so they're eligible for collection
    // too: if they're still there, the ownership edges really work, rather than their turn just not
    // having come
    if (dotBase != null) {
      assert('按状态：setImage 的图 GC 后还在',
             /** @type {any} */ (stateButton.imageForState('normal')).probe, '按状态存的图');
      const keptColor = stateButton.titleColorForState('normal');
      assert('按状态：setTitleColor 的颜色 GC 后还在',
             keptColor === UIColor.systemMintColor &&
             /** @type {any} */ (keptColor).probe === '按状态存的颜色', true);
      assert('按状态：setBackgroundImage 的图 GC 后还在',
             /** @type {any} */ (stateButton.backgroundImageForState('normal')).probe,
             '按状态存的背景图');
    }

    // The navigation stack edge: JS drops the reference after push, and the wrapper must stay
    // alive.
    // The symptom of a missing ownAll is that this reads back a brand-new wrapper: the probe gone,
    // and the listeners gone too
    const nav = ctx.nav;
    if (nav != null) {
      const top = nav.topViewController;
      assert('导航栈：GC 后栈顶还是原来那个包装',
             /** @type {any} */ (top).probe, '挂在包装上的 JS 状态');
      assert('导航栈：标题也还在', top && top.title, '幽灵页');
    } else {
      console.log('  ! 没拿到导航控制器，这一条未验证');
    }
  }
  waitForRealGC(80);

}
