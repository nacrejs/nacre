import { isSimulator } from '../support.js';

// uname(): a Darwin C function that reads kernel and hardware identifiers.
//
// The first C function to cross the bridge: it is attached to the global object under its C name.
// In C the result is filled into a struct the caller provides; here it is the return value, a new
// plain object on each call. Acceptance runs only on real devices, so machine is checked against
// the shape real devices report.

/** @param {import("../main.js").StepContext} ctx */
export function stepUname(ctx) {
  const { assert } = ctx;
  console.log('--- uname ---');

  assert('uname：是函数', typeof uname, 'function');
  assert('uname：name 是 uname', uname.name, 'uname');
  assert('uname：不收参数，length 是 0', uname.length, 0);

  const info = uname();
  assert('uname：返回一个对象', typeof info === 'object' && info !== null, true);
  assert('uname：正好五个字段，顺序照 C 的结构体',
         Object.keys(info).join(','), 'sysname,nodename,release,version,machine');
  assert('uname：sysname 是字符串', typeof info.sysname, 'string');
  assert('uname：nodename 是字符串', typeof info.nodename, 'string');
  assert('uname：release 是字符串', typeof info.release, 'string');
  assert('uname：version 是字符串', typeof info.version, 'string');
  assert('uname：machine 是字符串', typeof info.machine, 'string');
  assert('uname：sysname 是 Darwin', info.sysname, 'Darwin');
  if (isSimulator()) {
    assert('uname：模拟器上 machine 是 arm64', info.machine, 'arm64');
  } else {
    assert('uname：machine 是真机的型号标识（iPhone数字,数字）',
           /^iPhone\d+,\d+$/.test(info.machine), true);
  }
  assert('uname：release 是点隔开的数字', /^\d+(\.\d+)+$/.test(info.release), true);
  assert('uname：version 以 Darwin Kernel Version 开头',
         info.version.startsWith('Darwin Kernel Version '), true);
  console.log('  uname() 读到：' + JSON.stringify(info));

  // ---- A new one each time; changing it does not affect the next ----
  const again = uname();
  assert('uname：两次调用是两个对象', again !== info, true);
  assert('uname：两次读到的一样', JSON.stringify(again), JSON.stringify(info));
  info.machine = 'changed';
  assert('uname：改了上一次的结果，下一次读到的不变', uname().machine, again.machine);

  // ---- Extra arguments are ignored (per Web IDL) ----
  /** @type {any} */
  const loose = uname;
  assert('uname：多传的参数忽略', JSON.stringify(loose(1, 'x')), JSON.stringify(again));

  // ---- Not a constructor ----
  let thrown = '没有抛';
  try {
    new loose();
  } catch (err) {
    thrown = err instanceof Error ? err.name : String(err);
  }
  assert('uname：new uname() 抛 TypeError', thrown, 'TypeError');
}
