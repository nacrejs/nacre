// AndroidKeyStore: application.keyStore (class KeyStore).

const ALIAS_MAIN = 'acceptance.keystore.main';
const ALIAS_TEMP = 'acceptance.keystore.temp';
const ALIAS_PERSIST = 'acceptance.keystore.persist';
const STORAGE_PERSIST_KEY = 'acceptanceKeyStoreCipher';
const VALID_SECURITY_LEVELS = new Set([
  'software',
  'trustedEnvironment',
  'strongBox',
  'unknownSecure',
  'unknown',
]);

/** @param {() => unknown} fn */
function syncThrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {Promise<unknown>} p @param {(v: unknown) => string} [summarize] */
async function settled(p, summarize) {
  if (!(p instanceof Promise)) return 'notPromise:' + typeof p;
  try {
    const v = await p;
    return 'resolved:' + (summarize ? summarize(v) : String(v));
  } catch (err) {
    if (!(err instanceof Error)) return 'rejected:nonError:' + typeof err;
    const isDom = typeof DOMException !== 'undefined' && err instanceof DOMException ? 'DOMException:' : '';
    const hasCause = err.cause instanceof Error ? ':cause=' + err.cause.name : '';
    return 'rejected:' + isDom + err.name + hasCause;
  }
}

/** @param {Uint8Array} a @param {Uint8Array} b */
function bytesEqual(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/** @param {Uint8Array} bytes */
function toBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

/** @param {string} b64 */
function fromBase64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepKeyStore(ctx) {
  const { assert } = ctx;
  console.log('--- KeyStore ---');

  assert('KeyStore 类存在', typeof KeyStore, 'function');
  const ks = application.keyStore;
  assert('application.keyStore 是 KeyStore', ks instanceof KeyStore, true);
  assert('application.keyStore 不继承 EventTarget', ks instanceof EventTarget, false);
  assert('application.keyStore 每次返回同一对象', application.keyStore === ks, true);
  assert('KeyStore 不能用 new 构造',
         syncThrown(() => new /** @type {any} */ (KeyStore)()), 'TypeError');

  const fake = Object.create(KeyStore.prototype);
  assert('假实例调 hasKey 拒绝成 TypeError',
         await settled(KeyStore.prototype.hasKey.call({}, 'a')), 'rejected:TypeError');
  assert('Object.create 原型对象调 generateKey 拒绝成 TypeError',
         await settled(fake.generateKey('a')), 'rejected:TypeError');
  assert('假实例调 deleteKey 拒绝成 TypeError',
         await settled(KeyStore.prototype.deleteKey.call({}, 'a')), 'rejected:TypeError');
  assert('假实例调 aliases 拒绝成 TypeError',
         await settled(KeyStore.prototype.aliases.call({})), 'rejected:TypeError');
  assert('假实例调 getKeyInfo 拒绝成 TypeError',
         await settled(KeyStore.prototype.getKeyInfo.call({}, 'a')), 'rejected:TypeError');
  assert('假实例调 encrypt 拒绝成 TypeError',
         await settled(KeyStore.prototype.encrypt.call({}, 'a', new Uint8Array(4))), 'rejected:TypeError');
  assert('假实例调 decrypt 拒绝成 TypeError',
         await settled(KeyStore.prototype.decrypt.call({}, 'a', new Uint8Array(20), { iv: new Uint8Array(12) })),
         'rejected:TypeError');

  assert('generateKey 缺参拒绝 TypeError',
         await settled(/** @type {any} */ (ks).generateKey()), 'rejected:TypeError');
  assert('generateKey 空别名拒绝 TypeError',
         await settled(ks.generateKey('')), 'rejected:TypeError');
  assert('generateKey 非字符串别名拒绝 TypeError',
         await settled(ks.generateKey(/** @type {any} */ (123))), 'rejected:TypeError');
  assert('generateKey options 非对象拒绝 TypeError',
         await settled(ks.generateKey(ALIAS_TEMP, /** @type {any} */ ('bad'))), 'rejected:TypeError');
  assert('generateKey options 数组拒绝 TypeError',
         await settled(ks.generateKey(ALIAS_TEMP, /** @type {any} */ ([]))), 'rejected:TypeError');
  assert('generateKey keySize 非数字拒绝 TypeError',
         await settled(ks.generateKey(ALIAS_TEMP, { keySize: /** @type {any} */ ('256') })), 'rejected:TypeError');
  assert('generateKey keySize=512 拒绝 RangeError',
         await settled(ks.generateKey(ALIAS_TEMP, { keySize: /** @type {any} */ (512) })), 'rejected:RangeError');
  assert('generateKey keySize=0 拒绝 RangeError',
         await settled(ks.generateKey(ALIAS_TEMP, { keySize: /** @type {any} */ (0) })), 'rejected:RangeError');
  assert('generateKey overwrite 非布尔拒绝 TypeError',
         await settled(ks.generateKey(ALIAS_TEMP, { overwrite: /** @type {any} */ (1) })), 'rejected:TypeError');

  assert('hasKey 空别名拒绝 TypeError', await settled(ks.hasKey('')), 'rejected:TypeError');
  assert('hasKey 缺参拒绝 TypeError', await settled(/** @type {any} */ (ks).hasKey()), 'rejected:TypeError');
  assert('deleteKey 非字符串拒绝 TypeError', await settled(ks.deleteKey(/** @type {any} */ (null))), 'rejected:TypeError');
  assert('getKeyInfo 空别名拒绝 TypeError', await settled(ks.getKeyInfo('')), 'rejected:TypeError');

  await ks.deleteKey(ALIAS_MAIN);
  await ks.deleteKey(ALIAS_TEMP);

  assert('不存在的别名 hasKey 为 false', await ks.hasKey(ALIAS_MAIN), false);
  assert('不存在的别名 getKeyInfo 为 null', await ks.getKeyInfo(ALIAS_MAIN), null);
  assert('deleteKey 删除不存在的别名幂等完成', await settled(ks.deleteKey('acceptance.keystore.missing')), 'resolved:undefined');

  await ks.generateKey(ALIAS_MAIN);
  assert('generateKey 默认生成后 hasKey 为 true', await ks.hasKey(ALIAS_MAIN), true);

  const listAfterGen = await ks.aliases();
  assert('aliases 返回数组', Array.isArray(listAfterGen), true);
  assert('aliases 包含刚生成的别名', listAfterGen.includes(ALIAS_MAIN), true);

  const infoMain = await ks.getKeyInfo(ALIAS_MAIN);
  assert('getKeyInfo 返回非 null 对象', infoMain !== null && typeof infoMain === 'object', true);
  if (infoMain !== null) {
    assert('getKeyInfo 返回冻结对象', Object.isFrozen(infoMain), true);
    assert('getKeyInfo 默认 keySize 为 256', infoMain.keySize, 256);
    assert('getKeyInfo.isInsideSecureHardware 是布尔值', typeof infoMain.isInsideSecureHardware, 'boolean');
    const validLevel = Build.VERSION.SDK_INT >= 31
      ? (typeof infoMain.securityLevel === 'string' && VALID_SECURITY_LEVELS.has(infoMain.securityLevel))
      : infoMain.securityLevel === null;
    assert('getKeyInfo.securityLevel 合法', validLevel, true);
  }

  assert('同名密钥未传 overwrite 拒绝 InvalidModificationError',
         await settled(ks.generateKey(ALIAS_MAIN)), 'rejected:DOMException:InvalidModificationError');

  await ks.generateKey(ALIAS_TEMP, { keySize: 128 });
  const infoTemp128 = await ks.getKeyInfo(ALIAS_TEMP);
  assert('指定 keySize=128 生效', infoTemp128 !== null && infoTemp128.keySize, 128);

  await ks.generateKey(ALIAS_TEMP, { keySize: 256, overwrite: true });
  const infoTemp256 = await ks.getKeyInfo(ALIAS_TEMP);
  assert('overwrite: true 可覆盖为 256 位', infoTemp256 !== null && infoTemp256.keySize, 256);

  assert('encrypt 空别名拒绝 TypeError',
         await settled(ks.encrypt('', new Uint8Array([1, 2]))), 'rejected:TypeError');
  assert('encrypt 非 BufferSource(字符串) 拒绝 TypeError',
         await settled(ks.encrypt(ALIAS_MAIN, /** @type {any} */ ('secret'))), 'rejected:TypeError');
  assert('encrypt 非 BufferSource(普通数组) 拒绝 TypeError',
         await settled(ks.encrypt(ALIAS_MAIN, /** @type {any} */ ([1, 2, 3]))), 'rejected:TypeError');
  assert('encrypt options 非对象拒绝 TypeError',
         await settled(ks.encrypt(ALIAS_MAIN, new Uint8Array(4), /** @type {any} */ (42))), 'rejected:TypeError');
  assert('encrypt aad 非 BufferSource 拒绝 TypeError',
         await settled(ks.encrypt(ALIAS_MAIN, new Uint8Array(4), { aad: /** @type {any} */ ('aad') })), 'rejected:TypeError');
  assert('encrypt 不存在的密钥拒绝 NotFoundError',
         await settled(ks.encrypt('acceptance.keystore.missing', new Uint8Array([1, 2]))),
         'rejected:DOMException:NotFoundError');

  assert('decrypt 缺 options 拒绝 TypeError',
         await settled(/** @type {any} */ (ks).decrypt(ALIAS_MAIN, new Uint8Array(20))), 'rejected:TypeError');
  assert('decrypt 缺 iv 拒绝 TypeError',
         await settled(ks.decrypt(ALIAS_MAIN, new Uint8Array(20), /** @type {any} */ ({}))), 'rejected:TypeError');
  assert('decrypt iv 非 BufferSource 拒绝 TypeError',
         await settled(ks.decrypt(ALIAS_MAIN, new Uint8Array(20), { iv: /** @type {any} */ ('123456789012') })),
         'rejected:TypeError');
  assert('decrypt iv 长度 16 字节拒绝 RangeError',
         await settled(ks.decrypt(ALIAS_MAIN, new Uint8Array(20), { iv: new Uint8Array(16) })),
         'rejected:RangeError');
  assert('decrypt iv 长度 0 字节拒绝 RangeError',
         await settled(ks.decrypt(ALIAS_MAIN, new Uint8Array(20), { iv: new Uint8Array(0) })),
         'rejected:RangeError');
  assert('decrypt ciphertext 非 BufferSource 拒绝 TypeError',
         await settled(ks.decrypt(ALIAS_MAIN, /** @type {any} */ ('cipher'), { iv: new Uint8Array(12) })),
         'rejected:TypeError');
  assert('decrypt ciphertext 小于 16 字节(无完整 tag)拒绝 OperationError',
         await settled(ks.decrypt(ALIAS_MAIN, new Uint8Array(8), { iv: new Uint8Array(12) })),
         'rejected:DOMException:OperationError');
  assert('decrypt 不存在的密钥拒绝 NotFoundError',
         await settled(ks.decrypt('acceptance.keystore.missing', new Uint8Array(24), { iv: new Uint8Array(12) })),
         'rejected:DOMException:NotFoundError');

  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const tokenText = JSON.stringify({ access: 'tok_abc123', refresh: 'ref_xyz789', ts: 1700000000 });
  const tokenBytes = enc.encode(tokenText);

  const sealed1 = await ks.encrypt(ALIAS_MAIN, tokenBytes);
  assert('encrypt 返回冻结对象', Object.isFrozen(sealed1), true);
  assert('encrypt 返回 iv 是 12 字节 Uint8Array',
         sealed1.iv instanceof Uint8Array && sealed1.iv.byteLength === 12, true);
  assert('encrypt 返回 ciphertext 是含 16 字节 tag 的 Uint8Array',
         sealed1.ciphertext instanceof Uint8Array && sealed1.ciphertext.byteLength === tokenBytes.byteLength + 16,
         true);
  assert('iv 与 ciphertext 不共享同一个 ArrayBuffer',
         sealed1.iv.buffer !== sealed1.ciphertext.buffer, true);

  const sealed2 = await ks.encrypt(ALIAS_MAIN, tokenBytes);
  assert('连续加密同一明文每次产生不同随机 IV', bytesEqual(sealed1.iv, sealed2.iv), false);
  assert('连续加密同一明文密文不同', bytesEqual(sealed1.ciphertext, sealed2.ciphertext), false);

  const opened1 = await ks.decrypt(ALIAS_MAIN, sealed1.ciphertext, { iv: sealed1.iv });
  assert('decrypt 返回 Uint8Array', opened1 instanceof Uint8Array, true);
  assert('decrypt 还原明文内容一致', dec.decode(opened1), tokenText);

  const sealedEmpty = await ks.encrypt(ALIAS_MAIN, new Uint8Array(0));
  assert('0 字节明文加密产出 16 字节 tag', sealedEmpty.ciphertext.byteLength, 16);
  const openedEmpty = await ks.decrypt(ALIAS_MAIN, sealedEmpty.ciphertext, { iv: sealedEmpty.iv });
  assert('0 字节明文解密还原为空 Uint8Array', openedEmpty.byteLength, 0);

  const backing = new Uint8Array([99, 99, 10, 20, 30, 40, 88, 88]);
  const sub = new Uint8Array(backing.buffer, 2, 4);
  const aadBacking = new Uint8Array([77, 1, 2, 3, 77]);
  const aadSub = new DataView(aadBacking.buffer, 1, 3);
  const sealedSub = await ks.encrypt(ALIAS_MAIN, sub, { aad: aadSub });
  const openedSub = await ks.decrypt(ALIAS_MAIN, /** @type {ArrayBuffer} */ (sealedSub.ciphertext.buffer), {
    iv: new DataView(sealedSub.iv.buffer),
    aad: new Uint8Array([1, 2, 3]),
  });
  assert('TypedArray 子视图与 DataView/ArrayBuffer + AAD 往返一致',
         bytesEqual(openedSub, sub), true);

  const tamperedCipher = sealed1.ciphertext.slice();
  tamperedCipher[0] ^= 0xff;
  assert('篡改密文拒绝为 OperationError',
         (await settled(ks.decrypt(ALIAS_MAIN, tamperedCipher, { iv: sealed1.iv }))).startsWith('rejected:DOMException:OperationError'),
         true);

  const tamperedIv = sealed1.iv.slice();
  tamperedIv[0] ^= 0xff;
  assert('篡改 IV 拒绝为 OperationError',
         (await settled(ks.decrypt(ALIAS_MAIN, sealed1.ciphertext, { iv: tamperedIv }))).startsWith('rejected:DOMException:OperationError'),
         true);

  assert('缺少 AAD 解密带 AAD 的密文拒绝为 OperationError',
         (await settled(ks.decrypt(ALIAS_MAIN, sealedSub.ciphertext, { iv: sealedSub.iv }))).startsWith('rejected:DOMException:OperationError'),
         true);

  assert('篡改 AAD 解密拒绝为 OperationError',
         (await settled(ks.decrypt(ALIAS_MAIN, sealedSub.ciphertext, { iv: sealedSub.iv, aad: new Uint8Array([1, 2, 9]) }))).startsWith('rejected:DOMException:OperationError'),
         true);

  assert('用错误密钥解密拒绝为 OperationError',
         (await settled(ks.decrypt(ALIAS_TEMP, sealed1.ciphertext, { iv: sealed1.iv }))).startsWith('rejected:DOMException:OperationError'),
         true);

  await ks.deleteKey(ALIAS_TEMP);
  assert('deleteKey 后 hasKey 变为 false', await ks.hasKey(ALIAS_TEMP), false);
  assert('deleteKey 后 getKeyInfo 变为 null', await ks.getKeyInfo(ALIAS_TEMP), null);
  assert('deleteKey 后 aliases 不再包含该别名', (await ks.aliases()).includes(ALIAS_TEMP), false);
  assert('deleteKey 后用该别名加密拒绝 NotFoundError',
         await settled(ks.encrypt(ALIAS_TEMP, new Uint8Array([1]))), 'rejected:DOMException:NotFoundError');

  await ks.deleteKey(ALIAS_MAIN);

  const prevRaw = /** @type {{ iv?: unknown; ciphertext?: unknown } | null} */ (application.storage.get(STORAGE_PERSIST_KEY));
  const persistKeyExists = await ks.hasKey(ALIAS_PERSIST);
  if (prevRaw !== null && typeof prevRaw === 'object' && !Array.isArray(prevRaw) &&
      typeof prevRaw.iv === 'string' && typeof prevRaw.ciphertext === 'string' && persistKeyExists) {
    const restored = await ks.decrypt(ALIAS_PERSIST, fromBase64(prevRaw.ciphertext), {
      iv: fromBase64(prevRaw.iv),
    });
    assert('跨进程恢复：上次存入的 KeyStore 密钥与 storage 密文成功解密',
           dec.decode(restored), 'nacre-keystore-token-v1');
  } else {
    console.log('  KeyStore：首次运行或缺少上次数据，跨进程解密留到下一次验证');
  }

  await ks.generateKey(ALIAS_PERSIST, { overwrite: true });
  const freshSealed = await ks.encrypt(ALIAS_PERSIST, enc.encode('nacre-keystore-token-v1'));
  application.storage.set(STORAGE_PERSIST_KEY, {
    iv: toBase64(freshSealed.iv),
    ciphertext: toBase64(freshSealed.ciphertext),
  });
  const storedBack = /** @type {{ iv: string; ciphertext: string }} */ (application.storage.get(STORAGE_PERSIST_KEY));
  assert('storage 存下的密文可在当前进程解密',
         dec.decode(await ks.decrypt(ALIAS_PERSIST, fromBase64(storedBack.ciphertext), { iv: fromBase64(storedBack.iv) })),
         'nacre-keystore-token-v1');
}
