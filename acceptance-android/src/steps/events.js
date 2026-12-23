// Copied from acceptance/src/steps/events.js, minus the runtime, view, page, animation and web page
// event classes (only the five Web standard ones remain), and the conversion assertions that use
// them and native objects.
//
// Event classes: one class per combination of fields.
//
// The Web's approach: MouseEvent has clientX, KeyboardEvent does not. So every event with fields is
// a real class: it can be constructed (new XxxEvent(type, init), fields taken from init, defaults
// for anything not given), works with instanceof, and its fields are read-only getters on the
// prototype (the one the system needs an answer for on the spot is writable).
// Each class itself is tested here; whether the events native code sends are of that class is
// tested in the respective steps.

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
 * Each class: name, parent class, an init, the read-only fields
 * @type {Array<[string, string, Record<string, unknown>, string[]]>}
 */
const CLASSES = [
  // ---- Web standards (core) ----
  ['CustomEvent', 'Event', { detail: { a: 1 } }, ['detail']],
  ['MessageEvent', 'Event', { data: 'hi', origin: 'wss://example.com', lastEventId: '7' },
    ['data', 'origin', 'lastEventId', 'source', 'ports']],
  ['CloseEvent', 'Event', { code: 1000, reason: 'bye', wasClean: true }, ['code', 'reason', 'wasClean']],
  ['ErrorEvent', 'Event', { message: 'm', filename: 'f.js', lineno: 3, colno: 4, error: null },
    ['message', 'filename', 'lineno', 'colno', 'error']],
  ['PromiseRejectionEvent', 'Event', { reason: 'r', promise: Promise.resolve() }, ['reason', 'promise']],
];

/** @param {import("../main.js").StepContext} ctx */
export function stepEvents(ctx) {
  const { assert } = ctx;
  console.log('--- 事件类 ---');
  const g = /** @type {Record<string, any>} */ (/** @type {unknown} */ (globalThis));

  for (const [name, parentName, init, readonly] of CLASSES) {
    const Cls = g[name];
    assert(name + '：全局上有这个类', typeof Cls, 'function');
    if (typeof Cls !== 'function') continue;
    assert(name + '：父类是 ' + parentName, Object.getPrototypeOf(Cls.prototype), g[parentName].prototype);
    assert(name + '：不带 new 调用抛 TypeError', thrown(() => Cls('x')), 'TypeError');
    const e = new Cls('sample', init);
    assert(name + '：是 Event 的实例', e instanceof Event, true);
    assert(name + '：type', e.type, 'sample');
    const fields = readonly;
    // Fields are taken from init
    // Arrays are converted to a new array per Web IDL and compared by content; anything else is the
    // same value
    const same = (/** @type {unknown} */ a, /** @type {unknown} */ b) =>
      Array.isArray(b) ? Array.isArray(a) && JSON.stringify(a) === JSON.stringify(b) : a === b;
    const wrong = Object.keys(init).filter((key) => !same(e[key], init[key]));
    assert(name + '：字段从 init 里取', wrong.join(', '), '');
    // The fields are all getters on the prototype chain; the instance has none of its own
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
    // Writing a read-only field throws TypeError and leaves the value unchanged
    const writableByMistake = readonly.filter((key) => {
      const before = e[key];
      const result = thrown(() => { e[key] = { changed: true }; });
      return result !== 'TypeError' || e[key] !== before;
    });
    assert(name + '：只读字段写了抛 TypeError、值不变', writableByMistake.join(', '), '');
    // Can be created without init
    assert(name + '：不给 init 也能建', thrown(() => new Cls('bare')), '没抛');
  }

  // ---- Defaults: the Web's dictionary defaults ----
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

  // ---- Values in init are converted per Web IDL (as in the other APIs); only the types handed to
  // native code are exact ----
  // Numbers: converted with Number(); throws TypeError when the result is not a finite number
  assert('转换：CloseEvent.code 给字符串按数转', new CloseEvent('close', { code: /** @type {any} */ ('1000') }).code, 1000);
  assert('转换：CloseEvent.code 是整数，向零取整', new CloseEvent('close', { code: /** @type {any} */ (1000.9) }).code, 1000);
  assert('转换：CloseEvent.code 给 abc 抛 TypeError',
         thrown(() => new CloseEvent('close', { code: /** @type {any} */ ('abc') })), 'TypeError');
  // Booleans: Boolean()
  assert('转换：CloseEvent.wasClean 给 1 是 true', new CloseEvent('close', { wasClean: /** @type {any} */ (1) }).wasClean, true);
  // Non-nullable strings: String(); null gives an empty string
  assert('转换：CloseEvent.reason 给 null 是空串', new CloseEvent('close', { reason: /** @type {any} */ (null) }).reason, '');
  assert('转换：MessageEvent.origin 给数按字符串转', new MessageEvent('message', { origin: /** @type {any} */ (5) }).origin, '5');
  assert('转换：ErrorEvent.lineno 给字符串按整数转', new ErrorEvent('error', { lineno: /** @type {any} */ ('12') }).lineno, 12);
  // Any value: as is
  const detail = { a: 1 };
  assert('转换：CustomEvent.detail 原样', new CustomEvent('c', { detail }).detail, detail);
  // undefined counts as not given and takes the default
  assert('转换：给 undefined 取默认值', new CloseEvent('close', { code: undefined }).code, 0);

  // ---- cancelable still comes from init ----
  assert('CustomEvent：cancelable 从 init 里来',
         new CustomEvent('c', { cancelable: true }).cancelable, true);

  // ---- Dispatch a CustomEvent yourself ----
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

  // ---- Event / EventTarget native contract ----
  assert('new Event() 不给参数抛 TypeError', thrown(() => new (/** @type {any} */ (Event))()), 'TypeError');
  assert('Event(' + "'x'" + ') 不带 new 调用抛 TypeError', thrown(() => (/** @type {any} */ (Event))('x')), 'TypeError');
  let fakeIllegal = false;
  try {
    Object.create(EventTarget.prototype).addEventListener('tap', () => {});
  } catch (err) {
    fakeIllegal = err instanceof TypeError && err.message.includes('Illegal invocation');
  }
  assert('Object.create(EventTarget.prototype) 调 addEventListener 抛 Illegal invocation', fakeIllegal, true);
}
