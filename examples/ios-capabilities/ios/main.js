/// <reference types="@nacrejs/types" />
/// <reference types="@nacrejs/photos" />
/// <reference types="@nacrejs/local-authentication" />
/// <reference types="@nacrejs/keychain" />
// iOS capability packages (photos, biometrics, keychain) and core vector drawing (UIBezierPath).

const SECRET_KEY = 'demo-token';
const POLICY = 'deviceOwnerAuthenticationWithBiometrics'; // Face ID / Touch ID, no passcode

application.addEventListener('sceneconnect', (e) => {
  const { page, label, section } = layoutPage(e.scene);

  // 1. @nacrejs/photos: system photo picker (no library permission prompt needed)
  const preview = new UIImageView();
  preview.contentMode = 'scaleAspectFit';
  preview.backgroundColor = UIColor.secondarySystemBackgroundColor;
  preview.heightAnchor.constraintEqualToConstant(180).isActive = true;
  const pick = () => {
    const config = new PHPickerConfiguration();
    config.filter = PHPickerFilter.imagesFilter;
    const picker = new PHPickerViewController(config);
    picker.addEventListener('pick', async ({ results }) => {
      picker.dismissViewController({ animated: true });
      if (results.length === 0) return;
      preview.image = await results[0].itemProvider.loadObjectOfClass(UIImage);
      console.log('photos: picked a photo');
    });
    page.presentViewController(picker, { animated: true });
  };
  section('1. Photo picker', 'Hands over only what the user picks: no permission needed.',
    [preview], [['Pick a photo', pick]]);

  // 2. @nacrejs/local-authentication: Face ID / Touch ID
  const probe = new LAContext();
  const why = probe.canEvaluatePolicyError(POLICY);
  const bio = label(`Biometry: ${probe.biometryType}, ${why === null ? 'ready' : 'not usable: ' + why.name}`);
  const authenticate = async () => {
    const context = new LAContext();
    try {
      await context.evaluatePolicy(POLICY, { localizedReason: 'Unlock the demo secret' });
      bio.text = 'Success: this is the device owner';
    } catch (err) {
      bio.text = 'Not authenticated: ' + /** @type {LAError} */ (err).name;
    }
    console.log('face id: ' + bio.text);
  };
  section('2. Face ID / Touch ID', 'First use shows NSFaceIDUsageDescription. Simulator: Features > Face ID.',
    [bio], [['Authenticate', authenticate]]);

  // 3. @nacrejs/keychain: encrypted persistent secrets
  const keyStatus = label('Nothing read yet');
  /** @param {() => Promise<string>} step */
  const keychain = (step) => () => step()
    .catch((err) => 'Keychain error: ' + /** @type {KeychainError} */ (err).name)
    .then((text) => { keyStatus.text = text; console.log('keychain: ' + text); });
  const save = keychain(() => application.keychain.set(SECRET_KEY, crypto.randomUUID()).then(() => 'Saved a random token'));
  const read = keychain(async () => 'Read: ' + ((await application.keychain.get(SECRET_KEY)) ?? 'nothing stored'));
  const remove = keychain(() => application.keychain.remove(SECRET_KEY).then(() => 'Deleted'));
  section('3. Keychain', 'Save, relaunch the app, then Read: still stored.',
    [keyStatus], [['Save', save], ['Read', read], ['Delete', remove]]);

  // 4. Core vector drawing: UIBezierPath shapes drawn and animated by CAShapeLayer
  const canvas = new UIView();
  canvas.heightAnchor.constraintEqualToConstant(140).isActive = true;
  /** @param {UIBezierPath} path @param {UIColor} color */
  const shape = (path, color) => {
    const layer = new CAShapeLayer();
    layer.frame = new CGRect(0, 0, 300, 140);
    layer.path = path;
    layer.fillColor = null;
    layer.strokeColor = color;
    layer.lineWidth = 8;
    canvas.layer.addSublayer(layer);
  };
  shape(UIBezierPath.bezierPathWithRoundedRect(new CGRect(8, 24, 92, 92), { cornerRadius: 20 }), UIColor.systemTealColor);
  shape(UIBezierPath.bezierPathWithArcCenter(new CGPoint(160, 70),
    { radius: 44, startAngle: -Math.PI / 2, endAngle: Math.PI * 1.5, clockwise: true }), UIColor.systemOrangeColor);
  const wave = new UIBezierPath();
  wave.moveToPoint(new CGPoint(222, 110));
  wave.addCurveToPoint(new CGPoint(292, 30),
    { controlPoint1: new CGPoint(290, 130), controlPoint2: new CGPoint(224, 10) });
  shape(wave, UIColor.systemPurpleColor);
  const replay = () => {
    const draw = CABasicAnimation.animationWithKeyPath('strokeEnd');
    draw.fromValue = 0;
    draw.toValue = 1;
    draw.duration = 1.2;
    for (const layer of canvas.layer.sublayers) layer.addAnimation(draw, { forKey: 'draw' });
  };
  section('4. Vector drawing', 'Rounded rectangle, arc and cubic curve as stroked CAShapeLayer paths.',
    [canvas], [['Replay the strokes', replay]]);

  console.log('ios-capabilities example ready');
});

// ---- Page layout ----
/** @param {UIWindowScene} scene */
function layoutPage(scene) {
  const win = new UIWindow(scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  /** @param {UIView} view @param {UIView | UILayoutGuide} to */
  const pin = (view, to) => {
    view.translatesAutoresizingMaskIntoConstraints = false;
    NSLayoutConstraint.activateConstraints([
      view.topAnchor.constraintEqualToAnchor(to.topAnchor),
      view.bottomAnchor.constraintEqualToAnchor(to.bottomAnchor),
      view.leadingAnchor.constraintEqualToAnchor(to.leadingAnchor),
      view.trailingAnchor.constraintEqualToAnchor(to.trailingAnchor),
    ]);
  };
  /** @param {string} text @param {UIFontTextStyle} [style] @param {UIColor} [color] */
  const label = (text, style = 'subheadline', color = UIColor.labelColor) => {
    const l = new UILabel();
    l.text = text;
    l.numberOfLines = 0;
    l.font = UIFont.preferredFontForTextStyle(style);
    l.textColor = color;
    return l;
  };

  const scroller = new UIScrollView();
  page.view.addSubview(scroller);
  pin(scroller, page.view.safeAreaLayoutGuide);
  const column = new UIStackView();
  column.axis = 'vertical';
  column.spacing = 28;
  column.isLayoutMarginsRelativeArrangement = true;
  column.directionalLayoutMargins = { top: 20, leading: 20, bottom: 32, trailing: 20 };
  scroller.addSubview(column);
  pin(column, scroller.contentLayoutGuide);
  column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor).isActive = true;

  /** @param {string} title @param {string} note @param {UIView[]} views @param {[string, () => void][]} actions */
  const section = (title, note, views, actions) => {
    const row = new UIStackView(actions.map(([name, action]) => {
      const b = UIButton.buttonWithType('system');
      b.setTitle(name, { forState: ['normal'] });
      b.addEventListener('click', action);
      return b;
    }));
    row.distribution = 'fillEqually';
    const stack = new UIStackView([label(title, 'title3'), label(note, 'footnote', UIColor.secondaryLabelColor), ...views, row]);
    stack.axis = 'vertical';
    stack.spacing = 10;
    column.addArrangedSubview(stack);
  };
  return { page, label, section };
}
