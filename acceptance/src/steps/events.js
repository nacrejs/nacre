// Event classes: one combination of fields is one class.
//
// The Web's approach: MouseEvent has clientX, KeyboardEvent doesn't. So every event with fields is
// a real class: it can be new'd (new XxxEvent(type, init), with fields taken from init and defaults
// for those not given), it works with instanceof, and its fields are read-only getters on the
// prototype (the one the system needs an answer for synchronously is writable).
// This tests each class itself; whether the events native sends are of that class is tested in
// their own steps.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : String(err);
  }
}

/**
 * Each class: name, parent class, an init, read-only fields, writable fields
 * @type {Array<[string, string, Record<string, unknown>, string[], string[]]>}
 */
const CLASSES = [
  // ---- Web standard (core) ----
  ['CustomEvent', 'Event', { detail: { a: 1 } }, ['detail'], []],
  ['MessageEvent', 'Event', { data: 'hi', origin: 'wss://example.com', lastEventId: '7' },
    ['data', 'origin', 'lastEventId', 'source', 'ports'], []],
  ['CloseEvent', 'Event', { code: 1000, reason: 'bye', wasClean: true }, ['code', 'reason', 'wasClean'], []],
  ['ErrorEvent', 'Event', { message: 'm', filename: 'f.js', lineno: 3, colno: 4, error: null },
    ['message', 'filename', 'lineno', 'colno', 'error'], []],
  ['PromiseRejectionEvent', 'Event', { reason: 'r', promise: Promise.resolve() }, ['reason', 'promise'], []],
  // ---- Runtime ----
  ['OpenURLEvent', 'Event', { url: 'myapp://x', scene: null, sourceApplication: null },
    ['url', 'scene', 'sourceApplication'], []],
  ['SceneEvent', 'Event', { scene: null }, ['scene'], []],
  // ---- Views, controls, gestures ----
  ['UIControlTouchEvent', 'Event', { location: null, tapCount: 2 }, ['location', 'tapCount'], []],
  ['UIGestureRecognizerEvent', 'Event', { location: null, numberOfTouches: 1 },
    ['location', 'numberOfTouches'], []],
  ['UIPanGestureRecognizerEvent', 'UIGestureRecognizerEvent', { numberOfTouches: 1 },
    ['location', 'numberOfTouches', 'translation', 'velocity'], []],
  ['UIPinchGestureRecognizerEvent', 'UIGestureRecognizerEvent', { scale: 2, velocity: 0.5 },
    ['location', 'numberOfTouches', 'scale', 'velocity'], []],
  ['UIRotationGestureRecognizerEvent', 'UIGestureRecognizerEvent', { rotation: 1, velocity: 0 },
    ['location', 'numberOfTouches', 'rotation', 'velocity'], []],
  ['UIScrollViewDragEndEvent', 'Event', { velocity: null, targetContentOffset: null },
    ['velocity'], ['targetContentOffset']],
  ['UICollectionViewItemEvent', 'Event', { indexPath: null }, ['indexPath'], []],
  ['UITextBeforeInputEvent', 'Event', { range: null, replacementString: 'x' }, ['range', 'replacementString'], []],
  ['UITextViewLinkClickEvent', 'Event', { url: 'https://example.com', range: null }, ['url', 'range'], []],
  ['UITraitChangeEvent', 'Event', { previousTraitCollection: null }, ['previousTraitCollection'], []],
  ['UIScreenKeyboardEvent', 'Event', { frame: null, previousFrame: null, duration: 0.25 },
    ['frame', 'previousFrame', 'duration'], []],
  ['UIWindowSceneGeometryChangeEvent', 'Event', { previousInterfaceOrientation: 'portrait' },
    ['previousInterfaceOrientation'], []],
  // ---- Pages ----
  ['UIViewControllerAppearanceEvent', 'Event', { animated: true }, ['animated'], []],
  ['UINavigationControllerEvent', 'Event', { viewController: null }, ['viewController'], []],
  ['UITabBarControllerEvent', 'Event', { viewController: null }, ['viewController'], []],
  ['UIActivityViewControllerCompletionEvent', 'Event', { activityType: null, completed: false, activityError: null },
    ['activityType', 'completed', 'activityError'], []],
  // ---- Animation ----
  ['CAAnimationEvent', 'Event', { finished: true }, ['finished'], []],
  ['CADisplayLinkEvent', 'Event', { frame: { timestamp: 1, duration: 0.016, targetTimestamp: 1.016 } }, ['frame'], []],
  // ---- Web content (native WebKit) ----
  ['WKNavigationActionEvent', 'Event', { url: 'https://example.com', isMainFrame: true, navigationType: 'other' },
    ['url', 'isMainFrame', 'navigationType'], []],
  ['WKNavigationCommitEvent', 'Event', { statusCode: 200 }, ['statusCode'], []],
  ['WKNavigationFailEvent', 'Event',
    { errorCode: -1003, errorDescription: 'd', url: 'https://example.com' },
    ['errorCode', 'errorDescription', 'url'], []],
  ['WKScriptMessageEvent', 'Event', { name: 'c', body: { ok: true }, webView: null, isMainFrame: true },
    ['name', 'body', 'webView', 'isMainFrame'], []],
];

/** @param {import("../main.js").StepContext} ctx */
export async function stepEvents(ctx) {
  const { assert } = ctx;
  console.log('--- 事件类 ---');
  const g = /** @type {Record<string, any>} */ (/** @type {unknown} */ (globalThis));

  for (const [name, parentName, rawInit, readonly, writable] of CLASSES) {
    // The two with a scene use a real scene: OpenURLEvent requires scene to be a UIWindowScene
    const init = 'scene' in rawInit ? { ...rawInit, scene: ctx.scene } : rawInit;
    const Cls = g[name];
    assert(name + '：全局上有这个类', typeof Cls, 'function');
    if (typeof Cls !== 'function') continue;
    assert(name + '：父类是 ' + parentName, Object.getPrototypeOf(Cls.prototype), g[parentName].prototype);
    assert(name + '：不带 new 调用抛 TypeError', thrown(() => Cls('x')), 'TypeError');
    const e = new Cls('sample', init);
    assert(name + '：是 Event 的实例', e instanceof Event, true);
    assert(name + '：type', e.type, 'sample');
    const fields = readonly.concat(writable);
    // Fields are taken from init
    // Arrays are converted per Web IDL into a new array and compared by content; everything else is
    // the same value
    const same = (/** @type {unknown} */ a, /** @type {unknown} */ b) =>
      Array.isArray(b) ? Array.isArray(a) && JSON.stringify(a) === JSON.stringify(b) : a === b;
    const wrong = Object.keys(init).filter((key) => !same(e[key], init[key]));
    assert(name + '：字段从 init 里取', wrong.join(', '), '');
    // All fields are getters on the prototype chain; the instance has none of its own
    const notGetter = fields.filter((key) => {
      for (let p = Object.getPrototypeOf(e); p !== null; p = Object.getPrototypeOf(p)) {
        const desc = Object.getOwnPropertyDescriptor(p, key);
        if (desc !== undefined) return typeof desc.get !== 'function';
      }
      return true;
    });
    assert(name + '：字段是原型上的 getter', notGetter.join(', '), '');
    const own = fields.filter((key) => Object.prototype.hasOwnProperty.call(e, key));
    assert(name + '：实例自己没有字段', own.join(', '), '');
    // Writing a read-only field throws TypeError and the value doesn't change
    const writableByMistake = readonly.filter((key) => {
      const before = e[key];
      const result = thrown(() => { e[key] = { changed: true }; });
      return result !== 'TypeError' || e[key] !== before;
    });
    assert(name + '：只读字段写了抛 TypeError、值不变', writableByMistake.join(', '), '');
    // Writable fields can be written
    for (const key of writable) {
      const value = new CGPoint(1, 2);
      e[key] = value;
      assert(name + '：' + key + ' 可写', e[key], value);
    }
    // Can be created without init; OpenURLEvent is the exception: url and scene are required
    assert(name + (name === 'OpenURLEvent' ? '：不给 init 抛 TypeError' : '：不给 init 也能建'),
           thrown(() => new Cls('bare')), name === 'OpenURLEvent' ? 'TypeError' : '没抛');
  }

  // ---- Defaults: per the Web's dictionary defaults ----
  const custom = new CustomEvent('c');
  assert('CustomEvent：detail 默认 null', custom.detail, null);
  const message = new MessageEvent('message');
  assert('MessageEvent：默认值', JSON.stringify([message.data, message.origin, message.lastEventId,
                                                message.source, message.ports]), '[null,"","",null,[]]');
  assert('MessageEvent：ports 是冻结的数组', Object.isFrozen(message.ports), true);
  const close = new CloseEvent('close');
  assert('CloseEvent：默认值', JSON.stringify([close.code, close.reason, close.wasClean]), '[0,"",false]');
  const error = new ErrorEvent('error');
  assert('ErrorEvent：默认值', JSON.stringify([error.message, error.filename, error.lineno, error.colno]),
         '["","",0,0]');
  assert('ErrorEvent：error 默认 undefined', error.error, undefined);

  // ---- Values in init are converted per Web IDL (like other APIs); only the types handed to
  // native are exact ----
  const g2 = /** @type {Record<string, any>} */ (/** @type {unknown} */ (globalThis));
  // Numbers: converted with Number(); anything that doesn't become a finite number throws TypeError
  assert('转换：CloseEvent.code 给字符串按数转', new CloseEvent('close', { code: /** @type {any} */ ('1000') }).code, 1000);
  assert('转换：CloseEvent.code 是整数，向零取整', new CloseEvent('close', { code: /** @type {any} */ (1000.9) }).code, 1000);
  assert('转换：CloseEvent.code 给 abc 抛 TypeError',
         thrown(() => new CloseEvent('close', { code: /** @type {any} */ ('abc') })), 'TypeError');
  assert('转换：UIPinchGestureRecognizerEvent.scale 给字符串按数转',
         new UIPinchGestureRecognizerEvent('changed', { scale: /** @type {any} */ ('1.5') }).scale, 1.5);
  // Booleans: Boolean()
  assert('转换：CloseEvent.wasClean 给 1 是 true', new CloseEvent('close', { wasClean: /** @type {any} */ (1) }).wasClean, true);
  assert('转换：CAAnimationEvent.finished 给 \'false\' 是 true（JS 的真假值）',
         new CAAnimationEvent('stop', { finished: /** @type {any} */ ('false') }).finished, true);
  // Non-nullable strings: String(); null gives an empty string
  assert('转换：CloseEvent.reason 给 null 是空串', new CloseEvent('close', { reason: /** @type {any} */ (null) }).reason, '');
  assert('转换：MessageEvent.origin 给数按字符串转', new MessageEvent('message', { origin: /** @type {any} */ (5) }).origin, '5');
  assert('转换：ErrorEvent.lineno 给字符串按整数转', new ErrorEvent('error', { lineno: /** @type {any} */ ('12') }).lineno, 12);
  // Nullable strings: null stays null
  assert('转换：UIActivityViewControllerCompletionEvent.activityType 给 null 是 null',
         new UIActivityViewControllerCompletionEvent('complete', { activityType: null }).activityType, null);
  // Structs: a struct or a plain object with all the fields; anything else throws TypeError; a
  // nullable one given null is null
  const touched = new UIControlTouchEvent('touchdown', { location: /** @type {any} */ ({ x: 1, y: '2' }), tapCount: /** @type {any} */ ('2') });
  assert('转换：location 给普通对象建成 CGPoint', touched.location instanceof CGPoint &&
         touched.location.x === 1 && touched.location.y === 2, true);
  assert('转换：tapCount 给字符串按整数转', touched.tapCount, 2);
  assert('转换：location 给 null 是 null', new UIControlTouchEvent('touchdown', { location: null }).location, null);
  assert('转换：location 给字符串抛 TypeError',
         thrown(() => new UIControlTouchEvent('touchdown', { location: /** @type {any} */ ('here') })), 'TypeError');
  assert('转换：UIScreenKeyboardEvent.frame 给普通对象建成 CGRect',
         new UIScreenKeyboardEvent('keyboardshow', { frame: /** @type {any} */ ({ x: 0, y: 1, width: 2, height: 3 }) }).frame instanceof CGRect, true);
  assert('转换：UITextBeforeInputEvent.range 给普通对象建成 NSRange',
         new UITextBeforeInputEvent('beforeinput', { range: /** @type {any} */ ({ location: 1, length: 2 }) }).range instanceof NSRange, true);
  // Native objects: not converted; the wrong class throws TypeError
  assert('转换：UINavigationControllerEvent.viewController 给普通对象抛 TypeError',
         thrown(() => new UINavigationControllerEvent('show', { viewController: /** @type {any} */ ({}) })), 'TypeError');
  const page = new UIViewController();
  assert('转换：viewController 给页面原样收下', new UINavigationControllerEvent('show', { viewController: page }).viewController, page);
  assert('转换：SceneEvent.scene 给字符串抛 TypeError',
         thrown(() => new g2.SceneEvent('sceneconnect', { scene: 'main' })), 'TypeError');
  // WKScriptMessageEvent.webView enforces WKWebView class
  assert('转换：WKScriptMessageEvent.webView 给普通对象抛 TypeError',
         thrown(() => new WKScriptMessageEvent('scriptmessage', { webView: /** @type {any} */ ({}) })), 'TypeError');
  // Any value: as is
  const detail = { a: 1 };
  assert('转换：CustomEvent.detail 原样', new CustomEvent('c', { detail }).detail, detail);
  // undefined counts as not given and takes the default
  assert('转换：给 undefined 取默认值', new CloseEvent('close', { code: undefined }).code, 0);

  // ---- cancelable still comes from init ----
  assert('CustomEvent：cancelable 从 init 里来',
         new CustomEvent('c', { cancelable: true }).cancelable, true);

  // ---- Dispatching a CustomEvent ourselves ----
  const target = new EventTarget();
  /** @type {unknown} */
  let got = null;
  target.addEventListener('ping', (e) => { got = /** @type {CustomEvent} */ (e).detail; });
  target.dispatchEvent(new CustomEvent('ping', { detail: 42 }));
  assert('CustomEvent：派发出去，监听器拿到 detail', got, 42);
  class MyCustomEvent extends CustomEvent {}
  let myErrMsg = '';
  try {
    new /** @type {any} */ (MyCustomEvent)();
  } catch (err) {
    myErrMsg = err instanceof Error ? err.message : String(err);
  }
  assert('用户继承 CustomEvent 构造报错带 CustomEvent（不带用户类名）',
         myErrMsg.startsWith("Failed to construct 'CustomEvent':"), true);

  // ---- An event name containing \0: not handed to native, only a custom event ----
  // Native event names never contain \0. Subscribing to 'traitchange\0x' and then unsubscribing
  // must not close native's traitchange as well. A scroll view is used: in JS a plain view hands
  // only the name traitchange to native, while a scroll view hands every name
  const view = new UIScrollView();
  ctx.win.addSubview(view);
  let realChanges = 0;
  let oddCalls = 0;
  view.addEventListener('traitchange', () => { realChanges++; });
  const onOdd = () => { oddCalls++; };
  view.addEventListener('traitchange\0x', onOdd);
  view.removeEventListener('traitchange\0x', onOdd);
  view.overrideUserInterfaceStyle = view.traitCollection.userInterfaceStyle === 'dark' ? 'light' : 'dark';
  const until = Date.now() + 5000;
  while (realChanges === 0 && Date.now() < until) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert('事件名带 \\0：订了再取消，真的 traitchange 照样收到', realChanges > 0, true);
  assert('事件名带 \\0：取消之后不再收到', oddCalls, 0);
  view.addEventListener('traitchange\0x', onOdd);
  view.dispatchEvent(new Event('traitchange\0x'));
  assert('事件名带 \\0：照自定义事件派发', oddCalls, 1);
  view.removeFromSuperview();
}
