// Subclassing native classes: inheritance lives in the JS layer only. new builds the native class
// nearest on the prototype chain, the subclass's fields and methods live on the wrapper, and the
// system never calls methods the subclass overrides.
//
// The synchronous part (stepSubclass) checks construction; the part that needs the screen and a GC
// (stepSubclassLive) runs with the queued steps.
//
// This section also keeps the three kinds of "no native object" apart:
//   1. Subclassing a class that can't be new'd → Illegal constructor, naming the nearest native
//      class
//   2. Object.create                            → Illegal invocation, same as Chrome
//   3. new UIWindow()                           → not bound to a scene yet; a **valid** state, and
//                                                 its message stays the same

import { assert, collectGarbage } from '../support.js';

/**
 * @param {string} label
 * @param {() => unknown} fn
 * @param {string} needle a fragment that must appear in the error message
 */
function throws(label, fn, needle) {
  try {
    fn();
    assert(label, '没抛', '抛 ' + needle);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    assert(label, message.includes(needle) ? needle : message, needle);
  }
}

/**
 * Runs fn; returns its result, or the error's message prefixed with "抛了：" if it threw.
 * @template T
 * @param {() => T} fn
 * @returns {T | string}
 */
function attempt(fn) {
  try {
    return fn();
  } catch (err) {
    return '抛了：' + (err instanceof Error ? err.message : String(err));
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function stepSubclass() {
  console.log('--- 继承原生类 ---');

  // ---- 1. Basic use: fields, private fields, methods, instanceof, native properties ----
  class Card extends UIView {
    #count = 0;
    label = 'card';
    bump() { this.#count++; this.alpha = 0.5; return this.#count; }
  }
  const card = attempt(() => new Card());
  assert('继承 UIView：new 出来是子类的实例', card instanceof Card, true);
  if (card instanceof Card) {
    assert('也是 UIView 的实例', card instanceof UIView, true);
    assert('子类的字段', card.label, 'card');
    assert('子类的方法和私有字段', card.bump(), 1);
    assert('子类实例读写原生属性', card.alpha, 0.5);
    const box = new UIView();
    box.addSubview(card);
    assert('子类实例能交给原生，读回来是同一个', box.subviews[0] === card, true);
    assert('从原生读回父视图', card.superview === box, true);
  }

  // ---- 2. Several levels: native builds the nearest native class (UILabel, not UIView) ----
  class LabelBase extends UILabel {}
  class FancyLabel extends LabelBase {
    constructor() {
      super();
      this.level = 2;
    }
  }
  const fancy = attempt(() => new FancyLabel());
  assert('两层继承 UILabel：new 成功', fancy instanceof FancyLabel, true);
  if (fancy instanceof FancyLabel) {
    assert('原生建的是 UILabel：text 默认是 null', fancy.text, null);
    fancy.text = '你好';
    assert('原生建的是 UILabel：text 写了读回', fancy.text, '你好');
    assert('三层 instanceof 都对',
           fancy instanceof LabelBase && fancy instanceof UILabel && fancy instanceof UIView, true);
    assert('子类构造里写的字段', fancy.level, 2);
  }

  // ---- 3. Constructor arguments go down through super(...) ----
  class Row extends UIStackView {
    /** @param {UIView[]} views */
    constructor(views) { super(views); }
  }
  assert('继承 UIStackView：构造参数经 super 传下去',
         attempt(() => new Row([new UIView(), new UIView()]).arrangedSubviews.length), 2);
  class Nav extends UINavigationController {}
  assert('继承 UINavigationController：根页面经构造传下去',
         attempt(() => new Nav(new UIViewController()).viewControllers.length), 1);
  class Done extends UIBarButtonItem {}
  assert('继承 UIBarButtonItem：options 经构造传下去',
         attempt(() => new Done({ title: '完成' }).title), '完成');

  // ---- 4. A page subclass is still the runtime's own page class: the override points work ----
  class MyPage extends UIViewController { kind = 'mine'; }
  assert('继承 UIViewController：方向、状态栏的属性能写',
         attempt(() => {
           const page = new MyPage();
           page.prefersStatusBarHidden = true;
           return page.prefersStatusBarHidden;
         }), true);
  assert('继承 UINavigationController：状态栏的属性能写',
         attempt(() => {
           const nav = new Nav(new UIViewController());
           nav.prefersStatusBarHidden = true;
           return nav.prefersStatusBarHidden;
         }), true);
  class Tabs extends UITabBarController {}
  assert('继承 UITabBarController：状态栏的属性能写',
         attempt(() => {
           const tabs = new Tabs();
           tabs.prefersStatusBarHidden = true;
           return tabs.prefersStatusBarHidden;
         }), true);

  // ---- 5. The runtime's own code doesn't go through members a subclass overrides ----
  // Options given to the constructor are applied without calling the subclass's setters
  let titleSets = 0;
  class CountedItem extends UIBarButtonItem {}
  const baseTitle = /** @type {PropertyDescriptor} */ (
    Object.getOwnPropertyDescriptor(UIBarItem.prototype, 'title'));
  // Cast to object: TypeScript would otherwise read this as declaring an accessor on the class
  Object.defineProperty(/** @type {object} */ (CountedItem.prototype), 'title', {
    get() { return baseTitle.get?.call(this); },
    /** @param {unknown} value */
    set(value) { titleSets++; baseTitle.set?.call(this, value); },
  });
  const counted = attempt(() => new CountedItem({ title: '好' }));
  if (counted instanceof CountedItem) {
    assert('构造里的 options 不经过子类覆写的 setter', titleSets, 0);
    assert('构造里的 title 照样设上了', counted.title, '好');
    counted.title = '行';
    assert('JS 自己写 title 才经过子类的 setter', titleSets, 1);
  } else {
    assert('继承 UIBarButtonItem 带 options 构造', counted, '成功');
  }
  let tabTitleSets = 0;
  class CountedTab extends UITabBarItem {}
  Object.defineProperty(/** @type {object} */ (CountedTab.prototype), 'title', {
    get() { return baseTitle.get?.call(this); },
    /** @param {unknown} value */
    set(value) { tabTitleSets++; baseTitle.set?.call(this, value); },
  });
  assert('UITabBarItem 构造里的 options 也不经过子类的 setter',
         attempt(() => { new CountedTab({ title: '首页' }); return tabTitleSets; }), 0);
  // attribute() doesn't go through an overridden attributesAtIndex()
  class LoudText extends NSAttributedString {
    /** @returns {NSAttributedStringAttributes} */
    attributesAtIndex() { throw new Error('the override was called'); }
  }
  assert('attribute() 不经过子类覆写的 attributesAtIndex()',
         attempt(() => new LoudText('嗨', { foregroundColor: UIColor.systemRedColor })
           .attribute('foregroundColor', { atIndex: 0 })), UIColor.systemRedColor);

  // ---- 6. Classes that can't be new'd: a subclass can't either; the message names the nearest
  // native class ----
  // @ts-expect-error made only by factories: the private constructor blocks extends too
  class MyColor extends UIColor {}
  // @ts-expect-error the private constructor makes new a compile error too
  throws('继承运行时建的类', () => new MyColor(),
         'Illegal constructor: UIColor is created by the runtime, not by new');
  class MyObject extends NSObject { constructor() { super(); } }
  throws('继承空壳 NSObject', () => new MyObject(),
         'Illegal constructor: NSObject cannot be constructed');
  class MyResponder extends UIResponder { constructor() { super(); } }
  throws('继承空壳 UIResponder', () => new MyResponder(),
         'Illegal constructor: UIResponder cannot be constructed');
  class MyBarItem extends UIBarItem { constructor() { super(); } }
  throws('继承抽象的 UIBarItem', () => new MyBarItem(),
         'Illegal constructor: UIBarItem cannot be constructed');
  class MyRecognizer extends UIGestureRecognizer {}
  throws('继承抽象的 UIGestureRecognizer', () => new MyRecognizer(),
         'Illegal constructor: UIGestureRecognizer is abstract');
  // @ts-expect-error made only by class methods: the private constructor blocks extends too
  class MyBlur extends UIBlurEffect {}
  // @ts-expect-error the private constructor makes new a compile error too
  throws('继承只由类方法建的类', () => new MyBlur(),
         'Illegal constructor: UIBlurEffect is created by the runtime, not by new');
  // @ts-expect-error has no instances: the private constructor blocks extends too
  class MyFormatter extends CNContactFormatter {}
  // @ts-expect-error the private constructor makes new a compile error too
  throws('继承能力包里没有实例的类', () => new MyFormatter(),
         'Illegal constructor: CNContactFormatter has no instances here');

  // Cells are created by the system from the native class, so a JS subclass can't be registered
  class MyCell extends UICollectionViewListCell {}
  const cellList = new UICollectionView(UICollectionViewCompositionalLayout.layoutWithListConfiguration(
    new UICollectionLayoutListConfiguration('plain')));
  throws('registerClass 不收 JS 子类：格子由系统建',
         () => cellList.registerClass(MyCell, { forCellWithReuseIdentifier: 'cell' }),
         'registerClass needs a native cell class: the system creates the cells, so MyCell would ' +
         'never be built; register UICollectionViewListCell instead');

  // ---- 7. Classes that can't be constructed themselves: unchanged ----
  // @ts-expect-error NSObject is an abstract shell
  throws('new NSObject()', () => new NSObject(), 'NSObject cannot be constructed');
  // @ts-expect-error same as above
  throws('new UIResponder()', () => new UIResponder(), 'UIResponder cannot be constructed');
  // @ts-expect-error same as above
  throws('new UIScene()', () => new UIScene(), 'UIScene cannot be constructed');
  // @ts-expect-error UIBarItem cannot be constructed
  throws('new UIBarItem()', () => new UIBarItem(),
         'UIBarItem cannot be constructed');
  // @ts-expect-error made only by factories
  throws('new UIColor()', () => new UIColor(),
         'UIColor is created by the runtime, not by new');

  // ---- 8. Object.create: the prototype chain is right, but no constructor ever ran ----
  const ghostView = /** @type {UIView} */ (Object.create(UIView.prototype));
  throws('Object.create 读属性', () => ghostView.frame, 'frame: Illegal invocation');
  throws('Object.create 挂监听器', () => ghostView.addEventListener('x', () => {}),
         'Illegal invocation');
  throws('Object.create 派发事件', () => ghostView.dispatchEvent(new Event('x')),
         'Illegal invocation');
  throws('Object.create 当参数传', () => new UIView().addSubview(ghostView),
         'has no native object yet');
  assert('Object.create 的原型链本来就该是对的', ghostView instanceof UIView, true);

  // ---- 9. Not yet bound to a scene is a valid state, with its own message, subclass or not ----
  const unbound = new UIWindow();
  throws('new UIWindow() 读属性仍报「还没连接到场景」',
         () => unbound.rootViewController,
         'this object is not connected to a scene yet');
  class MyWindow extends UIWindow {}
  throws('继承 UIWindow：没连场景时一样报「还没连接到场景」',
         () => new MyWindow().rootViewController,
         'this object is not connected to a scene yet');

  // ---- 10. Upper-layer classes and capability packages ----
  class MyWKWebView extends WKWebView {}
  assert('继承 WKWebView', attempt(() => new MyWKWebView().configuration instanceof WKWebViewConfiguration), true);
  class MyDetector extends BarcodeDetector {}
  assert('继承 BarcodeDetector', attempt(() => new MyDetector() instanceof BarcodeDetector), true);
  class MySession extends AVCaptureSession {}
  assert('继承 AVCaptureSession', attempt(() => new MySession().isRunning), false);
  class MyContent extends UNMutableNotificationContent { tag = 'x'; }
  assert('继承 UNMutableNotificationContent：子类的字段和内容都能写',
         attempt(() => {
           const content = new MyContent();
           content.title = '标题';
           return content.tag + content.title;
         }), 'x标题');

  // ---- 11. Ordinary construction: every one must still work ----
  assert('new UIView()', new UIView() instanceof UIView, true);
  assert('new UILabel()', new UILabel().text, null);   // the default is nil, not an empty string
  assert('new UIImageView()', new UIImageView() instanceof UIImageView, true);
  assert('new UIScrollView()', new UIScrollView().isScrollEnabled, true);
  assert('new UIStackView([...])', new UIStackView([new UIView()]).arrangedSubviews.length, 1);
  assert('new UIViewController()', new UIViewController().title, null);
  assert('new UIButton()', new UIButton().isEnabled, true);
  assert('new UIBarButtonItem({...})', new UIBarButtonItem({ title: '完成' }).title, '完成');
  assert('new UILayoutGuide()', new UILayoutGuide() instanceof UILayoutGuide, true);
  assert('new UINavigationController(root)',
         new UINavigationController(new UIViewController()).viewControllers.length, 1);
  assert('new Blob([...])', new Blob(['hi']).size, 2);

  // ---- 12. The wrapper factory still works (it doesn't go through the constructor) ----
  const probe = new UIView();
  probe.backgroundColor = UIColor.systemRedColor;
  assert('工厂建的 UIColor 还是同一个包装',
         UIColor.systemRedColor === UIColor.systemRedColor, true);
  assert('写 UIColor 对象，读回同一个 UIColor', probe.backgroundColor, UIColor.systemRedColor);
  assert('工厂建的 CALayer 可用', typeof probe.layer.cornerRadius, 'number');
  assert('工厂建的锚点可用', probe.widthAnchor instanceof NSLayoutDimension, true);
}

/**
 * Subclass instances on screen and through a GC: they keep their identity while the ownership
 * mirror holds them, events reach their listeners, and the system never calls their overrides.
 * @param {import('../main.js').StepContext} ctx
 * @returns {Promise<void>}
 */
export async function stepSubclassLive(ctx) {
  console.log('--- 继承原生类：在界面上、经过 GC ---');

  class Card extends UIView { label = 'card'; }
  class Tapper extends UIButton { taps = 0; }
  class LaidOut extends UIView {
    layouts = 0;
    layoutSubviews() { this.layouts++; }
  }
  class MyPage extends UIViewController { kind = 'mine'; }
  class Grid extends UICollectionView {}

  /** @type {Set<string>} */
  const collected = new Set();
  const registry = new FinalizationRegistry((/** @type {string} */ name) => { collected.add(name); });

  const holder = new UIView();
  ctx.vc.view.addSubview(holder);

  // Built inside a function so no local variable keeps them alive: only the tree, the stack and
  // the list's ownership edges do
  /** @type {UINavigationController | null} */
  let nav = null;
  /** @type {Grid | null} */
  let grid = null;
  const built = attempt(() => {
    holder.addSubview(new Card());
    const tapper = new Tapper();
    tapper.addEventListener('touchupinside', () => { tapper.taps++; });
    holder.addSubview(tapper);
    registry.register(new Card(), 'loose card');
    nav = new UINavigationController(new MyPage());
    const config = new UICollectionLayoutListConfiguration('plain');
    const layout = UICollectionViewCompositionalLayout.layoutWithListConfiguration(config);
    /** @type {any} */ (layout).tag = 'grid layout';
    grid = new Grid(layout);
    return 'ok';
  });
  if (built !== 'ok') {
    assert('在界面上建子类实例', built, 'ok');
    holder.removeFromSuperview();
    return;
  }

  const ran = await collectGarbage();
  if (!ran) {
    console.log('  ! 对照组没被回收，GC 没跑到，这一组未验证');
    holder.removeFromSuperview();
    return;
  }
  assert('没人拿着的子类实例被回收了', collected.has('loose card'), true);

  const [first, second] = holder.subviews;
  assert('树里的子类实例 GC 之后还是子类', first instanceof Card, true);
  assert('树里的子类实例 GC 之后字段还在', first instanceof Card && first.label, 'card');
  assert('树里的 UIButton 子类 GC 之后还是子类', second instanceof Tapper, true);
  if (second instanceof Tapper) {
    second.sendActionsForControlEvents(['touchupinside']);
    await sleep(100);
    assert('原生派发的事件到了子类实例的监听器', second.taps, 1);
  }
  const stackNav = /** @type {UINavigationController | null} */ (nav);
  const root = stackNav === null ? null : stackNav.viewControllers[0];
  assert('导航栈里的页面子类 GC 之后还是子类', root instanceof MyPage && root.kind, 'mine');
  const list = /** @type {Grid | null} */ (grid);
  assert('继承 UICollectionView：持有的布局 GC 之后还是原来那个',
         list === null ? null : /** @type {any} */ (list.collectionViewLayout).tag, 'grid layout');

  // The system lays the view out, and never calls the subclass's layoutSubviews
  const laidOut = new LaidOut();
  holder.addSubview(laidOut);
  laidOut.setNeedsLayout();
  holder.layoutIfNeeded();
  await sleep(50);
  assert('系统布局时不调子类的 layoutSubviews', laidOut.layouts, 0);

  // A window subclass: built first, the native object comes when the scene is assigned
  class MyWindow extends UIWindow { kind = 'win'; }
  const win = new MyWindow();
  const bound = attempt(() => {
    win.windowScene = ctx.scene;
    return win.isKeyWindow;
  });
  assert('继承 UIWindow：赋值 windowScene 后建出原生对象', bound, false);
  assert('继承 UIWindow：读回的场景就是赋值的那个', win.windowScene === ctx.scene, true);
  attempt(() => { win.windowScene = null; });

  holder.removeFromSuperview();
}
