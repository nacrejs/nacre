// Files: application.fileSystem, of class FileSystem.

/** @param {() => unknown} fn */
function thrownBy(fn) {
  try {
    fn();
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
  return '没有抛';
}

/** @param {Promise<unknown>} p */
async function failureOf(p) {
  try {
    await p;
    return '兑现了';
  } catch (err) {
    if (!(err instanceof Error)) return String(err);
    const cause = /** @type {any} */ (err).cause;
    const causeName = cause instanceof Error ? cause.name : String(cause);
    const isDom = err instanceof DOMException;
    return (isDom ? 'DOMException ' : 'Error ') + err.name + ' (cause ' + causeName + ')';
  }
}

/** @param {ArrayBuffer} buffer */
const bytesOf = (buffer) => Array.from(new Uint8Array(buffer)).join(',');

/** @param {import("../main.js").StepContext} ctx */
export async function stepFileSystem(ctx) {
  const { assert } = ctx;
  console.log('--- 文件读写 ---');

  const fs = application.fileSystem;
  assert('文件：application.fileSystem 是 FileSystem', fs instanceof FileSystem, true);
  assert('文件：每次读到同一个对象', application.fileSystem === fs, true);
  assert('文件：不能 new',
         thrownBy(() => new /** @type {any} */ (FileSystem)()).startsWith('TypeError: Illegal constructor: FileSystem'),
         true);

  assert('文件：files 是绝对路径，以 /files 结尾', fs.files.startsWith('/') && fs.files.endsWith('/files'), true);
  assert('文件：noBackupFiles 以 /no_backup 结尾', fs.noBackupFiles.startsWith('/') && fs.noBackupFiles.endsWith('/no_backup'), true);
  assert('文件：cache 以 /cache 结尾', fs.cache.startsWith('/') && fs.cache.endsWith('/cache'), true);
  assert('文件：assets 是固定的前缀', fs.assets, '/android_asset/app');
  assert('文件：三个目录在同一个 App 目录下',
         fs.files.slice(0, -'/files'.length) === fs.cache.slice(0, -'/cache'.length), true);
  assert('文件：没有 iOS 的 documents', 'documents' in fs, false);
  assert('文件：没有 iOS 的 temporary', 'temporary' in fs, false);
  /** @type {any} */
  const looseFs = fs;
  assert('文件：目录是只读的', thrownBy(() => { looseFs.files = '/tmp'; }).startsWith('TypeError'), true);

  const marker = fs.files + '/acceptance-last-run.txt';
  if (await fs.exists(marker)) {
    const last = Number(await fs.readText(marker));
    assert('文件：上一次跑写的文件，这一次的进程里读得到', Number.isFinite(last) && last <= Date.now(), true);
  } else {
    console.log('  文件：第一次跑这一步，跨进程读回来的那条留到下一次');
  }
  await fs.writeText(marker, String(Date.now()));

  const root = fs.files + '/acceptance-fs';
  if (await fs.exists(root)) await fs.remove(root);
  assert('文件：makeDirectory 兑现成 undefined', await fs.makeDirectory(root + '/a/b'), undefined);
  assert('文件：中间各层一起建了', await fs.exists(root + '/a'), true);
  assert('文件：目录已经在了，makeDirectory 不报错', await failureOf(fs.makeDirectory(root + '/a')), '兑现了');

  const text = root + '/a/t.txt';
  assert('文件：writeText 兑现成 undefined', await fs.writeText(text, '你好 Nacre'), undefined);
  assert('文件：readText 读回来一样', await fs.readText(text), '你好 Nacre');
  await fs.writeText(text, '换掉');
  assert('文件：writeText 替换整个文件', await fs.readText(text), '换掉');
  await fs.writeText(text, '你好 Nacre');

  const info = await fs.stat(text);
  assert('文件：stat 的 size 是字节数', info.size, 12);
  assert('文件：stat 的 isDirectory 是 false', info.isDirectory, false);
  assert('文件：stat 的 modified 是刚才的毫秒时间戳',
         typeof info.modified === 'number' && Math.abs(Date.now() - info.modified) < 60000, true);
  assert('文件：目录的 isDirectory 是 true', (await fs.stat(root + '/a')).isDirectory, true);

  const bin = root + '/bin';
  await fs.writeBytes(bin, new Blob([new Uint8Array([0, 1, 2, 255])]));
  const read = await fs.readBytes(bin);
  assert('文件：readBytes 兑现成 ArrayBuffer', read instanceof ArrayBuffer, true);
  assert('文件：字节读回来一样', bytesOf(read), '0,1,2,255');

  const big = 'x'.repeat(1024 * 1024);
  await fs.writeText(root + '/big.txt', big);
  assert('文件：1 MB 的文本读回来长度一样', (await fs.readText(root + '/big.txt')).length, big.length);

  assert('文件：readDirectory 列出名字',
         (await fs.readDirectory(root + '/a')).slice().sort().join(','), 'b,t.txt');
  assert('文件：exists 有的', await fs.exists(text), true);
  assert('文件：exists 没有的', await fs.exists(root + '/none'), false);

  await fs.copy(text, root + '/copy.txt');
  assert('文件：copy 之后新位置读得到', await fs.readText(root + '/copy.txt'), '你好 Nacre');
  assert('文件：copy 之后原位置还在', await fs.exists(text), true);
  await fs.copy(root + '/a', root + '/a2');
  assert('文件：copy 目录连里面的一起拷', await fs.readText(root + '/a2/t.txt'), '你好 Nacre');
  assert('文件：copy 目录连空的子目录一起拷', await fs.exists(root + '/a2/b'), true);
  assert('文件：copy 到已经有的位置被拒',
         await failureOf(fs.copy(text, root + '/copy.txt')),
         'DOMException InvalidModificationError (cause FileAlreadyExistsException)');

  await fs.move(root + '/copy.txt', root + '/moved.txt');
  assert('文件：move 之后原位置没了', await fs.exists(root + '/copy.txt'), false);
  assert('文件：move 之后新位置读得到', await fs.readText(root + '/moved.txt'), '你好 Nacre');
  assert('文件：move 到已经有的位置被拒',
         await failureOf(fs.move(root + '/moved.txt', text)),
         'DOMException InvalidModificationError (cause FileAlreadyExistsException)');

  await fs.remove(root + '/moved.txt');
  assert('文件：remove 文件之后没了', await fs.exists(root + '/moved.txt'), false);
  await fs.remove(root + '/a2');
  assert('文件：remove 目录连里面的一起删', await fs.exists(root + '/a2'), false);

  assert('文件：读没有的文件',
         await failureOf(fs.readText(root + '/none.txt')),
         'DOMException NotFoundError (cause NoSuchFileException)');
  try {
    await fs.readText(root + '/none.txt');
  } catch (err) {
    const e = /** @type {DOMException} */ (err);
    assert('文件：NotFoundError 的 code 是 8', e.code, 8);
    assert('文件：cause 的 message 不是空的', String(/** @type {any} */ (e).cause.message).length > 0, true);
  }
  assert('文件：删没有的文件', await failureOf(fs.remove(root + '/none')), 'DOMException NotFoundError (cause NoSuchFileException)');
  assert('文件：stat 没有的文件', await failureOf(fs.stat(root + '/none')), 'DOMException NotFoundError (cause NoSuchFileException)');
  assert('文件：上一级目录不在时写',
         await failureOf(fs.writeText(root + '/no/such/dir.txt', 'x')),
         'DOMException NotFoundError (cause NoSuchFileException)');
  assert('文件：把文件当目录列',
         await failureOf(fs.readDirectory(text)),
         'DOMException TypeMismatchError (cause NotDirectoryException)');
  assert('文件：在文件的位置上建目录',
         await failureOf(fs.makeDirectory(text)),
         'DOMException InvalidModificationError (cause FileAlreadyExistsException)');
  assert('文件：写到 App 的目录外面',
         await failureOf(fs.writeText('/data/acceptance.txt', 'x')),
         'DOMException NotAllowedError (cause AccessDeniedException)');
  assert('文件：文件名里有 \\0',
         await failureOf(fs.writeText(fs.files + '/a\u0000b', 'x')),
         'DOMException TypeMismatchError (cause InvalidPathException)');

  assert('文件：路径不是字符串', thrownBy(() => looseFs.readText(1)), 'TypeError: readText: path must be a non-empty string');
  assert('文件：路径是空串', thrownBy(() => fs.exists('')), 'TypeError: exists: path must be a non-empty string');
  assert('文件：相对路径', thrownBy(() => fs.readText('notes/a.txt')),
         "TypeError: readText: path must be absolute (start with '/'), got 'notes/a.txt'");
  assert('文件：move 的第二个路径不对', thrownBy(() => looseFs.move(text, null)), 'TypeError: move: path must be a non-empty string');
  assert('文件：writeText 的内容不是字符串', thrownBy(() => looseFs.writeText(text, 5)),
         'TypeError: writeText: the second argument must be a string');
  assert('文件：writeBytes 的内容不是 Blob', thrownBy(() => looseFs.writeBytes(bin, 'x')),
         'TypeError: writeBytes: the second argument must be a Blob');

  const hello = fs.assets + '/data/hello.txt';
  assert('文件：读 assets 里的文本', await fs.readText(hello), '你好 assets\n');
  const png = await fs.readBytes(fs.assets + '/images/alpha.png');
  assert('文件：读 assets 里的图片，开头是 PNG 的签名',
         bytesOf(png.slice(0, 4)), '137,80,78,71');
  assert('文件：路径里的 .. 也认', await fs.readText(fs.assets + '/images/../data/hello.txt'), '你好 assets\n');
  assert('文件：exists assets 里有的', await fs.exists(hello), true);
  assert('文件：exists assets 里的目录', await fs.exists(fs.assets + '/data'), true);
  assert('文件：exists assets 里没有的', await fs.exists(fs.assets + '/data/none.txt'), false);
  const assetInfo = await fs.stat(hello);
  assert('文件：stat assets 里的文件，size 是字节数', assetInfo.size, 14);
  assert('文件：stat assets 里的文件，isDirectory 是 false', assetInfo.isDirectory, false);
  assert('文件：stat assets 里的文件，modified 是 null', assetInfo.modified, null);
  assert('文件：stat assets 里的目录', (await fs.stat(fs.assets + '/data')).isDirectory, true);
  assert('文件：列 assets 里的目录', (await fs.readDirectory(fs.assets + '/data')).join(','), 'hello.txt');
  assert('文件：列 assets 本身',
         (await fs.readDirectory(fs.assets)).filter((n) => n !== 'google-services.json').slice().sort().join(','),
         'data,fonts,images,web');
  assert('文件：读 assets 里没有的',
         await failureOf(fs.readText(fs.assets + '/data/none.txt')),
         'DOMException NotFoundError (cause FileNotFoundException)');
  assert('文件：stat assets 里没有的',
         await failureOf(fs.stat(fs.assets + '/data/none.txt')),
         'DOMException NotFoundError (cause FileNotFoundException)');

  await fs.copy(hello, root + '/from-assets.txt');
  assert('文件：从 assets 拷出来', await fs.readText(root + '/from-assets.txt'), '你好 assets\n');
  await fs.copy(fs.assets + '/data', root + '/data-copy');
  assert('文件：从 assets 拷一个目录出来', await fs.readText(root + '/data-copy/hello.txt'), '你好 assets\n');

  const readOnly = 'DOMException NoModificationAllowedError (cause ReadOnlyFileSystemException)';
  assert('文件：往 assets 里写', await failureOf(fs.writeText(fs.assets + '/x.txt', 'x')), readOnly);
  assert('文件：往 assets 里写字节', await failureOf(fs.writeBytes(fs.assets + '/x.bin', new Blob(['x']))), readOnly);
  assert('文件：在 assets 里建目录', await failureOf(fs.makeDirectory(fs.assets + '/d')), readOnly);
  assert('文件：删 assets 里的', await failureOf(fs.remove(hello)), readOnly);
  assert('文件：把 assets 里的移走', await failureOf(fs.move(hello, root + '/moved-asset.txt')), readOnly);
  assert('文件：拷到 assets 里', await failureOf(fs.copy(text, fs.assets + '/t.txt')), readOnly);
  assert('文件：移走被拒之后 assets 里的还在', await fs.exists(hello), true);

  await fs.remove(root);
  assert('文件：收尾删掉测试目录', await fs.exists(root), false);
}
