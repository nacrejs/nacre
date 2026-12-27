// Local storage: application.storage, of class SharedPreferences.

const P = 'acceptance.';
const LAUNCHES = 'acceptanceLaunchCount';

const later = () => new Promise((resolve) => setTimeout(resolve, 300));

/** @param {() => unknown} fn */
function thrownBy(fn) {
  try {
    fn();
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
  return '没有抛';
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepStorage(ctx) {
  const { assert } = ctx;
  console.log('--- 本地存储 ---');

  const storage = application.storage;
  assert('存储：application.storage 是 SharedPreferences', storage instanceof SharedPreferences, true);
  assert('存储：继承 EventTarget', storage instanceof EventTarget, true);
  assert('存储：每次读到同一个对象', application.storage === storage, true);
  assert('存储：不能 new',
         thrownBy(() => new /** @type {any} */ (SharedPreferences)()).startsWith('TypeError: Illegal constructor: SharedPreferences'),
         true);

  const before = storage.get(LAUNCHES);
  const launches = (typeof before === 'number' ? before : 0) + 1;
  if (before === null) {
    console.log('  存储：第一次跑这一步，跨进程读回来的那条留到下一次');
  } else {
    assert('存储：上一次跑写的启动次数，这一次的进程里读得到', typeof before === 'number' && before >= 1, true);
  }
  storage.set(LAUNCHES, launches);
  console.log('  存储：这是第 ' + launches + ' 次跑这一步');

  for (const k of storage.keys()) if (k.startsWith(P)) storage.remove(k);

  /** @type {[string, StorageValue][]} */
  const cases = [
    ['string', '你好'],
    ['empty', ''],
    ['int', 42],
    ['negative', -7],
    ['double', 0.1],
    ['maxSafe', Number.MAX_SAFE_INTEGER],
    ['true', true],
    ['false', false],
    ['array', [1, 'a', true, [2]]],
    ['object', { a: 1, b: { c: 'd' }, e: [] }],
  ];
  for (const [name, value] of cases) {
    storage.set(P + name, value);
    assert('存储：' + name + ' 读回来一样', JSON.stringify(storage.get(P + name)), JSON.stringify(value));
  }
  assert('存储：0.1 读回来还是 0.1', storage.get(P + 'double'), 0.1);
  assert('存储：整数读回来是 number', typeof storage.get(P + 'int'), 'number');
  assert('存储：false 读回来是 false，不是 null', storage.get(P + 'false'), false);
  assert('存储：空串读回来是空串', storage.get(P + 'empty'), '');

  const obj = /** @type {{ a: number }} */ (storage.get(P + 'object'));
  obj.a = 99;
  assert('存储：改读到的对象，不影响存着的值', /** @type {{ a: number }} */ (storage.get(P + 'object')).a, 1);

  assert('存储：没有的键读到 null', storage.get(P + 'missing'), null);
  assert('存储：has 有的键', storage.has(P + 'int'), true);
  assert('存储：has 没有的键', storage.has(P + 'missing'), false);

  const keys = storage.keys();
  assert('存储：keys 是数组', Array.isArray(keys), true);
  assert('存储：keys 列出写过的键',
         keys.filter((k) => k.startsWith(P)).sort().join(','),
         cases.map((c) => P + c[0]).sort().join(','));
  assert('存储：keys 里有启动次数那个键', keys.includes(LAUNCHES), true);
  assert('存储：keys 每次给一个新数组', storage.keys() !== keys, true);

  storage.remove(P + 'int');
  assert('存储：remove 之后读到 null', storage.get(P + 'int'), null);
  assert('存储：remove 之后 has 是 false', storage.has(P + 'int'), false);
  storage.set(P + 'string', null);
  assert('存储：set 成 null 等于删除', storage.has(P + 'string'), false);
  assert('存储：删一个没有的键不抛', thrownBy(() => storage.remove(P + 'never')), '没有抛');

  const where = 'set("' + P + 'bad")';
  /** @type {Record<string, unknown>} */
  const circular = {};
  circular.self = circular;
  const only = 'cannot be stored; only strings, finite numbers, booleans, arrays and plain objects of those';
  /** @type {[string, unknown, string][]} */
  const bad = [
    ['undefined', undefined, 'TypeError: set: value is undefined; pass null to remove the key'],
    ['NaN', NaN, 'DataCloneError: ' + where + ': NaN and Infinity cannot be stored'],
    ['Infinity', Infinity, 'DataCloneError: ' + where + ': NaN and Infinity cannot be stored'],
    ['函数', () => 1, 'DataCloneError: ' + where + ': function ' + only],
    ['Symbol', Symbol('x'), 'DataCloneError: ' + where + ': symbol ' + only],
    ['BigInt', 1n, 'DataCloneError: ' + where + ': bigint ' + only],
    ['Date', new Date(0), 'DataCloneError: ' + where + ': only plain objects can be stored, got Date'],
    ['数组里的 null', [1, null], 'DataCloneError: ' + where + '[1]: null ' + only],
    ['数组里的 undefined', [1, undefined], 'DataCloneError: ' + where + '[1]: undefined ' + only],
    ['落单的代理项', 'a\ud800', 'DataCloneError: ' + where + ': strings with an unpaired surrogate cannot be stored'],
    ['自己引用自己', circular, 'DataCloneError: ' + where + '.self: circular structures cannot be stored'],
  ];
  storage.set(P + 'bad', 'keep');
  for (const [name, value, message] of bad) {
    // @ts-expect-error values that cannot be stored
    assert('存储：存' + name + '当场抛', thrownBy(() => storage.set(P + 'bad', value)), message);
  }
  assert('存储：存不了的值抛了之后，原来的值不变', storage.get(P + 'bad'), 'keep');
  // @ts-expect-error undefined members are tolerated
  storage.set(P + 'bad', { a: undefined, b: 1 });
  assert('存储：对象里值是 undefined 的成员视为没写', JSON.stringify(storage.get(P + 'bad')), '{"b":1}');

  /** @type {any} */
  const loose = storage;
  assert('存储：get 的键不是字符串', thrownBy(() => loose.get(1)), 'TypeError: get: key must be a string');
  assert('存储：set 的键不是字符串', thrownBy(() => loose.set(null, 1)), 'TypeError: set: key must be a string');
  assert('存储：remove 的键不是字符串', thrownBy(() => loose.remove({})), 'TypeError: remove: key must be a string');
  assert('存储：has 的键不是字符串', thrownBy(() => loose.has(undefined)), 'TypeError: has: key must be a string');

  /** @type {Event[]} */
  const events = [];
  /** @param {Event} e */
  const onChange = (e) => { events.push(e); };
  storage.addEventListener('change', onChange);

  storage.set(P + 'watched', 1);
  const setAt = Date.now();
  assert('存储：change 不在 set 里当场派发', events.length, 0);
  while (events.length === 0 && Date.now() - setAt < 1000) await new Promise((resolve) => setTimeout(resolve, 10));
  console.log('  存储：实测 set 之后 ' + (Date.now() - setAt) + ' 毫秒收到 change');
  await later();
  assert('存储：set 之后来一个 change', events.length, 1);
  const first = /** @type {SharedPreferencesChangeEvent} */ (events[0]);
  assert('存储：change 是 SharedPreferencesChangeEvent', first instanceof SharedPreferencesChangeEvent, true);
  assert('存储：change 带改了的键', first.key, P + 'watched');
  assert('存储：change 不能取消', first.cancelable, false);
  assert('存储：change 的 target 是 storage', first.target === storage, true);

  events.length = 0;
  storage.set(P + 'watched', 1);
  await later();
  assert('存储：写一样的值不发 change', events.length, 0);

  storage.set(P + 'watched', 2);
  storage.remove(P + 'watched');
  await later();
  assert('存储：改一次、删一次，来两个 change',
         events.map((e) => /** @type {SharedPreferencesChangeEvent} */ (e).key).join(','),
         P + 'watched,' + P + 'watched');

  events.length = 0;
  storage.remove(P + 'never');
  await later();
  assert('存储：删一个没有的键不发 change', events.length, 0);

  events.length = 0;
  storage.clear();
  assert('存储：clear 之后 keys 是空的', storage.keys().length, 0);
  await later();
  assert('存储：clear 来一个 change', events.length, 1);
  assert('存储：clear 的 change 键是 null',
         events.length > 0 ? /** @type {SharedPreferencesChangeEvent} */ (events[0]).key : '没来', null);
  storage.set(LAUNCHES, launches);

  storage.removeEventListener('change', onChange);
  events.length = 0;
  storage.set(P + 'after', true);
  await later();
  assert('存储：去掉监听器之后不再收到', events.length, 0);
  storage.remove(P + 'after');

  const made = new SharedPreferencesChangeEvent('change', { key: 'x' });
  assert('存储：new SharedPreferencesChangeEvent 带 key', made.key, 'x');
  assert('存储：key 不给是 null', new SharedPreferencesChangeEvent('change').key, null);
  assert('存储：key 只读', thrownBy(() => { /** @type {any} */ (made).key = 'y'; }).startsWith('TypeError'), true);
}
