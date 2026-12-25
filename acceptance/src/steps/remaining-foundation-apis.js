/**
 * Consolidated acceptance checks for remaining Foundation, Storage, FileSystem,
 * URL, and URLSearchParams doc claims.
 */

/** @param {() => Promise<unknown>} fn */
async function asyncThrown(fn) {
  try {
    await fn();
    return { threw: false, name: '', code: undefined, message: '' };
  } catch (err) {
    const anyErr = /** @type {any} */ (err);
    return {
      threw: true,
      name: err instanceof Error ? err.name : typeof err,
      code: anyErr?.cause?.code,
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

/** @param {import("../main.js").StepContext} ctx */
export async function stepRemainingFoundationApis(ctx) {
  const { assert } = ctx;
  console.log('--- Foundation / Storage / URL 剩余项补充验收 ---');

  // ===== 1. NSLocale =====
  {
    const cn = new NSLocale('zh-Hans-CN');
    assert('NSLocale zh-Hans-CN scriptCode', cn.scriptCode, 'Hans');
    assert('NSLocale zh-Hans-CN collationIdentifier 默认 standard',
           cn.collationIdentifier, 'standard');

    const root = new NSLocale('und');
    console.log('  实测：und locale currencyCode =', root.currencyCode,
                'collationIdentifier =', root.collationIdentifier);
    assert('und locale 无货币 currencyCode === null', root.currencyCode, null);

    const badCal = cn.localizedStringForCalendarIdentifier('invalid-cal-zzz');
    const badCol = cn.localizedStringForCollationIdentifier('invalid-col-zzz');
    const badClr = cn.localizedStringForCollatorIdentifier('invalid-clr-zzz');
    const badCtry = cn.localizedStringForCountryCode('ZZ');
    const badCurr = cn.localizedStringForCurrencyCode('ZZZ');
    const badLang = cn.localizedStringForLanguageCode('zzz');
    const badScript = cn.localizedStringForScriptCode('Zzzz');
    const badVar = cn.localizedStringForVariantCode('INVALIDVAR');
    const badCtryInv = cn.localizedStringForCountryCode('INVALID_CTRY');
    const badScriptInv = cn.localizedStringForScriptCode('INVALID_SCRIPT');
    console.log('  实测：NSLocale 非法代码本地化返回值 =',
                JSON.stringify({ badCal, badCol, badClr, badCtry, badCurr, badLang, badScript, badVar, badCtryInv, badScriptInv }));
    assert('NSLocale 非法日历/排序/货币/语言/变体返回 null，ZZ/Zzzz 返回本地化未知标签',
           badCal === null && badCol === null && badClr === null &&
           badCurr === null && badLang === null && badVar === null &&
           typeof badCtry === 'string' && typeof badScript === 'string', true);
  }

  // ===== 2. FileSystem =====
  {
    const fs = application.fileSystem;
    const base = fs.temporary + '/nacre-rem-fs-' + Date.now();
    await fs.makeDirectory(base);

    const src = base + '/src.txt';
    const dst = base + '/dst.txt';
    await fs.writeText(src, 'one');
    await fs.writeText(dst, 'two');

    const copyExist = await asyncThrown(() => fs.copy(src, dst));
    console.log('  实测：fs.copy 目标已存在 =', JSON.stringify(copyExist));
    assert('fs.copy 目标已存在被拒绝', copyExist.threw, true);

    const moveExist = await asyncThrown(() => fs.move(src, dst));
    console.log('  实测：fs.move 目标已存在 =', JSON.stringify(moveExist));
    assert('fs.move 目标已存在被拒绝', moveExist.threw, true);

    const removeMissing = await asyncThrown(() => fs.remove(base + '/no-such-file'));
    console.log('  实测：fs.remove 不存在路径 =', JSON.stringify(removeMissing));
    assert('fs.remove 不存在路径被拒绝', removeMissing.threw, true);

    const writeNoDir = await asyncThrown(() => fs.writeText(base + '/missing-dir/a.txt', 'hi'));
    console.log('  实测：fs.writeText 父目录不存在 =', JSON.stringify(writeNoDir));
    assert('fs.writeText 父目录不存在被拒绝', writeNoDir.threw, true);

    const dirStat = await fs.stat(base);
    console.log('  实测：fs.stat 目录 =', JSON.stringify({ isDirectory: dirStat.isDirectory, size: dirStat.size }));
    assert('fs.stat 目录 isDirectory === true', dirStat.isDirectory, true);

    const binPath = base + '/bad-utf8.bin';
    await fs.writeBytes(binPath, new Blob([new Uint8Array([0xff, 0xfe, 0xfd])]));
    const badUtf8 = await asyncThrown(() => fs.readText(binPath));
    console.log('  实测：fs.readText 非法 UTF-8 =', JSON.stringify(badUtf8));
    assert('fs.readText 非法 UTF-8 拒绝', badUtf8.threw, true);

    await fs.writeText(base + '/b.txt', 'b');
    await fs.writeText(base + '/a.txt', 'a');
    const names = await fs.readDirectory(base);
    console.log('  实测：readDirectory 返回 =', names.join(','));
    assert('readDirectory 包含新建文件',
           names.includes('a.txt') && names.includes('b.txt'), true);

    const badAsset = await asyncThrown(() => fs.readText(fs.assets + '/definitely-missing-dir/x.txt'));
    console.log('  实测：读 assets 缺失文件 =', JSON.stringify(badAsset));
    assert('读不存在的 assets 文件返回 NotFoundError', badAsset.name, 'NotFoundError');

    await fs.remove(base);
  }

  // ===== 3. storage (NSUserDefaults) =====
  {
    const { storage } = application;
    const prefix = 'nacre.rem.test.';
    storage.remove(prefix + 'missing');
    storage.set(prefix + 'str', 'hello');
    storage.set(prefix + 'num', 42);
    storage.set(prefix + 'nonNumStr', 'abc');
    storage.set(prefix + 'obj', { a: 1, b: 2, c: 3 });

    assert('storage arrayForKey 缺失返回 null', storage.arrayForKey(prefix + 'missing'), null);
    assert('storage dictionaryForKey 缺失返回 null', storage.dictionaryForKey(prefix + 'missing'), null);
    assert('storage dictionaryForKey 非对象返回 null', storage.dictionaryForKey(prefix + 'str'), null);
    assert('storage doubleForKey 缺失返回 0', storage.doubleForKey(prefix + 'missing'), 0);
    assert('storage stringArrayForKey 缺失返回 null', storage.stringArrayForKey(prefix + 'missing'), null);
    assert('storage integerForKey 非数字字符串返回 0', storage.integerForKey(prefix + 'nonNumStr'), 0);
    console.log('  实测：storage.stringForKey(42) =', JSON.stringify(storage.stringForKey(prefix + 'num')),
                'obj=', JSON.stringify(storage.stringForKey(prefix + 'obj')));
    assert('storage stringForKey 对数字转字符串 "42"', storage.stringForKey(prefix + 'num'), '42');
    assert('storage stringForKey 对对象返回 null', storage.stringForKey(prefix + 'obj'), null);

    const roundTrip = /** @type {Record<string, number>} */ (storage.dictionaryForKey(prefix + 'obj'));
    assert('storage 超过两个键的对象值完整保留',
           roundTrip?.a === 1 && roundTrip?.b === 2 && roundTrip?.c === 3, true);

    storage.remove(prefix + 'str');
    storage.remove(prefix + 'num');
    storage.remove(prefix + 'nonNumStr');
    storage.remove(prefix + 'obj');
  }

  // ===== 4. URL & URLSearchParams =====
  {
    const zh = new URL('https://a.com/路径/子项?q=1');
    console.log('  实测：URL 中文路径 pathname =', zh.pathname);
    assert('URL 中文路径 percent-encoded', zh.pathname, '/%E8%B7%AF%E5%BE%84/%E5%AD%90%E9%A1%B9');

    const idn = new URL('https://例え.jp/x');
    console.log('  实测：URL 非 ASCII 域名 hostname =', idn.hostname);
    assert('URL 非 ASCII 域名在 Nacre 中按 UTF-8 小写 hex percent-encode',
           idn.hostname, '%e4%be%8b%e3%81%88.jp');

    assert('URL.canParse("/x", "https://a.com")', URL.canParse('/x', 'https://a.com'), true);
    assert('URL.canParse("/x")', URL.canParse('/x'), false);

    const u = new URL('https://a.com/x');
    u.host = 'b.com:8080';
    assert('改 host 为 b.com:8080 后 href', u.href, 'https://b.com:8080/x');
    assert('此时 hostname 不含端口，port 为 8080', u.hostname + ':' + u.port, 'b.com:8080');
    u.port = '443';
    assert('改成默认端口 443 后 port 读出空串', u.port, '');
    u.username = 'me';
    assert('改 username 后 href', u.href, 'https://me@b.com/x');
    assert('URL.toJSON() 返回 href 字符串', u.toJSON(), u.href);
    const uQuery = new URL('https://a.com/x?y=1');
    assert('URL.toString() === String(u)', uQuery.toString(), 'https://a.com/x?y=1');
    assert('JSON.stringify({ link: uQuery })', JSON.stringify({ link: uQuery }), '{"link":"https://a.com/x?y=1"}');

    const p1 = new URLSearchParams('a=1');
    p1.append('a', '2');
    p1.append('c', '中 文');
    assert('URLSearchParams append 编码结果', p1.toString(), 'a=1&a=2&c=%E4%B8%AD+%E6%96%87');

    const pFromArr = new URLSearchParams([['x', '1'], ['y', '2'], ['x', '3']]);
    assert('URLSearchParams 二维数组构造 get("x") + getAll("x")',
           pFromArr.get('x') + '|' + pFromArr.getAll('x').join(','), '1|1,3');

    pFromArr.delete('x', '999');
    assert('URLSearchParams delete(name, 不匹配的值) 不删除', pFromArr.getAll('x').join(','), '1,3');
    pFromArr.delete('x', '1');
    assert('URLSearchParams delete(name, 匹配的值) 只删匹配项', pFromArr.getAll('x').join(','), '3');

    const pHas = new URLSearchParams('a=1&b=2');
    assert('URLSearchParams has(name, value)',
           [pHas.has('a'), pHas.has('a', '1'), pHas.has('a', '2')].join(','), 'true,true,false');

    const pIter = new URLSearchParams('a=1&b=2');
    /** @type {string[]} */
    const seen = [];
    for (const [k, v] of pIter.entries()) {
      seen.push(k + '=' + v);
      if (k === 'a') pIter.append('c', '3');
    }
    console.log('  实测：遍历期间 append 后实际看到 =', seen.join(','));
    assert('URLSearchParams 遍历期间修改仍只看到开始时的快照',
           seen.join(','), 'a=1,b=2');

    const pForEach = new URLSearchParams('a=1&b=2');
    /** @type {string[]} */
    const feLog = [];
    pForEach.forEach((v, k) => {
      feLog.push(k + ':' + v);
      if (k === 'a') pForEach.append('c', '3');
    });
    console.log('  实测：forEach 遍历期间 append 看到 =', feLog.join(','));
    assert('URLSearchParams.forEach 遍历期间修改同样保持开始时快照',
           feLog.join(','), 'a:1,b:2');

    const pSort = new URLSearchParams('b=1&a=2&b=0&a=1');
    pSort.sort();
    assert('URLSearchParams sort 保持同名顺序', pSort.toString(), 'a=2&a=1&b=1&b=0');

    const pEnc = new URLSearchParams({ q: '中 文', x: 'a&b' });
    assert('URLSearchParams toString 编码', pEnc.toString(), 'q=%E4%B8%AD+%E6%96%87&x=a%26b');
  }
}
