// Device information: Build and Build.VERSION.
import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

/**
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/**
 * @param {import('../main.js').StepContext} ctx
 */
export async function stepBuild(ctx) {
  const { assert } = ctx;
  console.log('  --- 设备信息 ---');
  /** @type {any} */
  const g = globalThis;
  assert('有 Build 这个类', typeof g.Build, 'function');
  if (typeof g.Build !== 'function') return;
  /** @type {any} */
  const B = g.Build;
  assert('new Build() 抛 TypeError', thrown(() => new B()), 'TypeError');
  assert('Build.VERSION 是对象', typeof B.VERSION, 'object');
  const V = B.VERSION;

  const strings = ['BOARD', 'BOOTLOADER', 'BRAND', 'DEVICE', 'DISPLAY', 'FINGERPRINT', 'HARDWARE', 'HOST',
                   'ID', 'MANUFACTURER', 'MODEL', 'PRODUCT', 'TAGS', 'TYPE', 'USER'];
  assert('字符串字段都是字符串', strings.filter((k) => typeof B[k] !== 'string').join(','), '');
  assert('UNKNOWN 是 "unknown"', B.UNKNOWN, 'unknown');
  assert('TIME 是整数毫秒', Number.isInteger(B.TIME) && B.TIME > Date.UTC(2020, 0, 1), true);
  for (const k of ['SUPPORTED_ABIS', 'SUPPORTED_32_BIT_ABIS', 'SUPPORTED_64_BIT_ABIS']) {
    assert(k + ' 是冻结的字符串数组',
           Array.isArray(B[k]) && Object.isFrozen(B[k]) && B[k].every((/** @type {unknown} */ s) => typeof s === 'string'), true);
  }
  assert('SUPPORTED_ABIS 里有 arm64-v8a', B.SUPPORTED_ABIS.includes('arm64-v8a'), true);
  assert('SDK_INT 是整数，至少 30', Number.isInteger(V.SDK_INT) && V.SDK_INT >= 30, true);
  assert('PREVIEW_SDK_INT 是整数', Number.isInteger(V.PREVIEW_SDK_INT), true);
  assert('VERSION 的字符串字段都是字符串',
         ['BASE_OS', 'CODENAME', 'INCREMENTAL', 'RELEASE', 'RELEASE_OR_CODENAME', 'SECURITY_PATCH']
           .filter((k) => typeof V[k] !== 'string').join(','), '');
  assert('SOC_MODEL 在 12 起才有', 'SOC_MODEL' in B, V.SDK_INT >= 31);
  assert('SKU 在 12 起才有', 'SKU' in B, V.SDK_INT >= 31);
  assert('MEDIA_PERFORMANCE_CLASS 在 12 起才有', 'MEDIA_PERFORMANCE_CLASS' in V, V.SDK_INT >= 31);
  assert('RELEASE_OR_PREVIEW_DISPLAY 在 13 起才有', 'RELEASE_OR_PREVIEW_DISPLAY' in V, V.SDK_INT >= 33);
  assert('SDK_INT_FULL 在 16 起才有', 'SDK_INT_FULL' in V, V.SDK_INT >= 36);
  assert('STRONGBOX_MODEL 在 17 起才有', 'STRONGBOX_MODEL' in B, V.SDK_INT >= 37);
  if (V.SDK_INT >= 36) {
    assert('SDK_INT_FULL 的整数部分就是 SDK_INT', Math.floor(V.SDK_INT_FULL / 100000), V.SDK_INT);
  }
  assert('FINGERPRINT 由其他字段拼成',
         B.FINGERPRINT,
         `${B.BRAND}/${B.PRODUCT}/${B.DEVICE}:${V.RELEASE_OR_CODENAME}/${B.ID}/${V.INCREMENTAL}:${B.TYPE}/${B.TAGS}`);
  assert('radioVersion 是字符串或 null', B.radioVersion === null || typeof B.radioVersion === 'string', true);
  const partitions = B.fingerprintedPartitions;
  assert('fingerprintedPartitions 是冻结的数组', Array.isArray(partitions) && Object.isFrozen(partitions), true);
  if (Array.isArray(partitions) && partitions.length > 0) {
    const p = partitions[0];
    assert('分区的三个字段',
           typeof p.name === 'string' && typeof p.fingerprint === 'string' && Number.isInteger(p.buildTimeMillis), true);
    assert('分区是冻结的', Object.isFrozen(p), true);
    assert('有 system 分区', partitions.some((/** @type {any} */ x) => x.name === 'system'), true);
  }
  if (V.SDK_INT_FULL >= 3600001) {
    assert('getBackportedFixStatus 给枚举名',
           ['unknown', 'fixed', 'notApplicable', 'notFixed'].includes(B.getBackportedFixStatus(0)), true);
    assert('getBackportedFixStatus 参数不是数抛 TypeError', thrown(() => B.getBackportedFixStatus('x')), 'TypeError');
  } else {
    assert('getBackportedFixStatus 在 16 QPR2 之前没有', 'getBackportedFixStatus' in B, false);
  }

  assert('写 Build.MODEL 抛 TypeError', thrown(() => { B.MODEL = 'x'; }), 'TypeError');
  assert('写 Build.VERSION.SDK_INT 抛 TypeError', thrown(() => { V.SDK_INT = 1; }), 'TypeError');
  assert('写 Build.VERSION 抛 TypeError', thrown(() => { B.VERSION = {}; }), 'TypeError');
  assert('往 SUPPORTED_ABIS 里加抛 TypeError', thrown(() => { B.SUPPORTED_ABIS.push('x'); }), 'TypeError');
  assert('两次读到的是同一个数组', B.SUPPORTED_ABIS === B.SUPPORTED_ABIS, true);

  for (const k of ['CPU_ABI', 'CPU_ABI2', 'RADIO', 'SERIAL', 'getSerial', 'getMajorSdkVersion', 'VERSION_CODES']) {
    assert('不提供 Build.' + k, k in B, false);
  }
  assert('不提供 Build.VERSION.SDK', 'SDK' in V, false);

  /** @type {Record<string, () => unknown>} */
  const props = {
    'ro.product.model': () => B.MODEL,
    'ro.product.manufacturer': () => B.MANUFACTURER,
    'ro.product.brand': () => B.BRAND,
    'ro.product.device': () => B.DEVICE,
    'ro.product.name': () => B.PRODUCT,
    'ro.product.board': () => B.BOARD,
    'ro.hardware': () => B.HARDWARE,
    'ro.bootloader': () => B.BOOTLOADER,
    'ro.build.display.id': () => B.DISPLAY,
    'ro.build.fingerprint': () => B.FINGERPRINT,
    'ro.build.id': () => B.ID,
    'ro.build.tags': () => B.TAGS,
    'ro.build.type': () => B.TYPE,
    'ro.build.user': () => B.USER,
    'ro.build.host': () => B.HOST,
    'ro.build.date.utc': () => String(B.TIME / 1000),
    'ro.product.cpu.abilist': () => B.SUPPORTED_ABIS.join(','),
    'ro.product.cpu.abilist64': () => B.SUPPORTED_64_BIT_ABIS.join(','),
    'ro.build.version.release': () => V.RELEASE,
    'ro.build.version.incremental': () => V.INCREMENTAL,
    'ro.build.version.sdk': () => String(V.SDK_INT),
    'ro.build.version.codename': () => V.CODENAME,
    'ro.build.version.security_patch': () => V.SECURITY_PATCH,
  };
  if (V.SDK_INT >= 31) {
    props['ro.soc.manufacturer'] = () => B.SOC_MANUFACTURER;
    props['ro.soc.model'] = () => B.SOC_MODEL;
  }
  let values = null;
  try {
    const res = await fetch(TEST_SERVER_ORIGIN + '/getprop?names=' + Object.keys(props).join(','));
    values = res.ok ? /** @type {{ values: Record<string, string> }} */ (await res.json()).values : null;
  } catch {
    values = null;
  }
  assert('测试服务读到了手机的系统属性', values !== null, true);
  if (values === null) return;
  const mismatched = Object.entries(props)
    .filter(([name, read]) => read() !== values[name])
    .map(([name, read]) => name + '=' + JSON.stringify(values[name]) + ' 但读到 ' + JSON.stringify(read()));
  assert('和手机的系统属性一致', mismatched.join('; '), '');
}
