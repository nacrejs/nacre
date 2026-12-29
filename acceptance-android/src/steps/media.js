// Acceptance tests for MediaStore, ContentResolver write/persistable permissions,
// Activity.pickVisualMedia, and Activity.takePicture.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/** @param {Promise<unknown>} p @param {number} ms */
function outcome(p, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('超时'), ms);
    p.then(
      (value) => { clearTimeout(timer); resolve(JSON.stringify(value)); },
      (err) => { clearTimeout(timer); resolve('拒绝 ' + (err instanceof Error ? err.name : String(err))); },
    );
  });
}

/**
 * @template T
 * @param {Promise<T>} p @param {number} ms
 * @returns {Promise<T | undefined>}
 */
function valueOf(p, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(undefined), ms);
    p.then(
      (value) => { clearTimeout(timer); resolve(value); },
      () => { clearTimeout(timer); resolve(undefined); },
    );
  });
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepMedia(ctx) {
  const { assert } = ctx;
  console.log('--- 选图与存图 ---');
  const activity = ctx.activity;
  if (!activity) {
    assert('有页面', false, true);
    return;
  }

  // ===== MediaStore =====
  const columns = MediaStore.MediaColumns;
  assert('VOLUME_EXTERNAL', MediaStore.VOLUME_EXTERNAL, 'external');
  assert('VOLUME_EXTERNAL_PRIMARY', MediaStore.VOLUME_EXTERNAL_PRIMARY, 'external_primary');
  assert('Images URI', MediaStore.Images.Media.EXTERNAL_CONTENT_URI, 'content://media/external/images/media');
  assert('Video URI', MediaStore.Video.Media.EXTERNAL_CONTENT_URI, 'content://media/external/video/media');
  assert('Audio URI', MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, 'content://media/external/audio/media');
  assert('Downloads URI', MediaStore.Downloads.EXTERNAL_CONTENT_URI, 'content://media/external/downloads');
  assert('getContentUri external_primary',
         MediaStore.Images.Media.getContentUri('external_primary'),
         'content://media/external_primary/images/media');
  assert('Files.getContentUri', MediaStore.Files.getContentUri('external'), 'content://media/external/file');
  assert('MediaColumns.DISPLAY_NAME', columns.DISPLAY_NAME, '_display_name');
  assert('MediaColumns.MIME_TYPE', columns.MIME_TYPE, 'mime_type');
  assert('MediaStore 不能 new', thrown(() => new /** @type {any} */ (MediaStore)()), 'TypeError');

  // ===== ContentResolver write + read + update + delete =====
  const resolver = application.contentResolver;
  const bmp = Bitmap.createBitmap(8, 8, 'argb8888');
  bmp.eraseColor(Color.RED);
  const png = bmp.compress('png');
  const collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
  const name = 'nacre-acceptance-' + Date.now() + '.png';

  assert('insert values 不是对象拒绝 TypeError',
         await outcome(resolver.insert(collection, /** @type {any} */ ('x')), 3000), '拒绝 TypeError');
  assert('insert 空列名拒绝 TypeError',
         await outcome(resolver.insert(collection, { '': 1 }), 3000), '拒绝 TypeError');

  const uri = await valueOf(resolver.insert(collection, {
    [columns.DISPLAY_NAME]: name,
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/NacreAcceptance',
    [columns.IS_PENDING]: 1,
    [columns.DATE_TAKEN]: Date.now(),
  }), 5000);
  assert('insert 返回媒体库 URI', typeof uri === 'string' && uri.startsWith('content://media/'), true);
  if (typeof uri !== 'string') return;

  assert('write 非二进制内容拒绝 TypeError',
         await outcome(resolver.write(uri, /** @type {any} */ (42)), 3000), '拒绝 TypeError');
  assert('write png Blob 兑现', await outcome(resolver.write(uri, png), 5000), undefined);
  assert('update 改 1 条', await outcome(resolver.update(uri, { [columns.IS_PENDING]: 0 }), 5000), '1');
  const back = await valueOf(resolver.read(uri), 5000);
  assert('读回大小与写入一致', back?.size, png.size);
  assert('getType 是 image/png', resolver.getType(uri), 'image/png');

  await resolver.write(uri, new Uint8Array([1, 2, 3]), { append: true });
  assert('write append 追加字节', (await valueOf(resolver.read(uri), 5000))?.size, png.size + 3);
  await resolver.write(uri, await png.arrayBuffer());
  assert('write 收 ArrayBuffer 且覆盖写', (await valueOf(resolver.read(uri), 5000))?.size, png.size);

  // ===== Persisted URI permissions =====
  assert('persistedUriPermissions 冻结', Object.isFrozen(resolver.persistedUriPermissions), true);
  assert('read/write 均为 false 抛 TypeError',
         thrown(() => resolver.takePersistableUriPermission(uri, { read: false, write: false })), 'TypeError');
  assert('自存媒体无持久授权抛 NotAllowedError',
         thrown(() => resolver.takePersistableUriPermission(uri)), 'NotAllowedError');

  // ===== PickVisualMedia =====
  assert('maxItems=0 抛 RangeError', thrown(() => activity.pickVisualMedia({ maxItems: 0 })), 'RangeError');
  assert('maxItems 超限抛 RangeError', thrown(() => activity.pickVisualMedia({ maxItems: 1e9 })), 'RangeError');
  assert('mediaType 错抛 TypeError',
         thrown(() => activity.pickVisualMedia({ mediaType: /** @type {any} */ ('pictures') })), 'TypeError');
  assert('defaultTab 错抛 TypeError',
         thrown(() => activity.pickVisualMedia({ defaultTab: /** @type {any} */ ('recent') })), 'TypeError');
  assert('accentColor 非数字抛 TypeError',
         thrown(() => activity.pickVisualMedia({ accentColor: /** @type {any} */ ('#ff0000') })), 'TypeError');

  const cancelled = activity.pickVisualMedia({ mediaType: 'imageOnly', accentColor: Color.BLUE });
  assert('选择器开启时重入抛 InvalidStateError', thrown(() => activity.pickVisualMedia()), 'InvalidStateError');
  await sleep(2500);
  request('key back');
  assert('取消选图兑现 []', await outcome(cancelled, 15000), '[]');

  await sleep(1000);
  const picking = activity.pickVisualMedia({ mediaType: 'imageOnly' });
  await sleep(2500);
  request('photopicker pick');
  const picked = await valueOf(picking, 20000);
  assert('选图返回 1 张', picked?.length, 1);
  const pickedUri = picked?.[0];
  assert('选图返回 content:// URI', typeof pickedUri === 'string' && pickedUri.startsWith('content://'), true);
  if (typeof pickedUri === 'string') {
    assert('选回媒体可读且大小匹配', (await valueOf(resolver.read(pickedUri), 5000))?.size, png.size);
  }

  assert('delete 删 1 条', await outcome(resolver.delete(uri), 5000), '1');
  assert('删除后 read 拒绝 NotFoundError', await outcome(resolver.read(uri), 5000), '拒绝 NotFoundError');

  // ===== takePicture pre-grant validation & permission check =====
  assert('takePicture options 非对象抛 TypeError',
         thrown(() => activity.takePicture(/** @type {any} */ (42))), 'TypeError');
  assert('takePicture 相对路径抛 TypeError',
         thrown(() => activity.takePicture({ path: 'relative/photo.jpg' })), 'TypeError');
  assert('takePicture 沙盒外路径拒绝 InvalidAccessError',
         await outcome(activity.takePicture({ path: '/data/local/tmp/nacre-cam.jpg' }), 5000),
         '拒绝 InvalidAccessError');
  assert('takePicture 目录路径拒绝 InvalidAccessError',
         await outcome(activity.takePicture({ path: application.fileSystem.cache }), 5000),
         '拒绝 InvalidAccessError');
  assert('takePicture 缺父目录拒绝 NotFoundError',
         await outcome(activity.takePicture({ path: application.fileSystem.cache + '/missing-cam-dir/a.jpg' }), 5000),
         '拒绝 NotFoundError');
  if (application.checkSelfPermission('android.permission.CAMERA') === 'denied') {
    assert('CAMERA 未授权时 takePicture 拒绝 NotAllowedError',
           await outcome(activity.takePicture(), 5000), '拒绝 NotAllowedError');
  }
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepTakePicture(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 拍照 ---');
  if (!activity) {
    assert('takePicture 有页面', false, true);
    return;
  }
  assert('拍照前 CAMERA 权限已授予', application.checkSelfPermission('android.permission.CAMERA'), 'granted');

  const cacheBefore = await application.fileSystem.readDirectory(application.fileSystem.cache);
  const capture1 = activity.takePicture();
  assert('相机打开期间再调 takePicture 抛 InvalidStateError', thrown(() => activity.takePicture()), 'InvalidStateError');
  await sleep(1500);
  request('key back');
  const res1 = await outcome(capture1, 8000);
  if (res1 === '拒绝 NotSupportedError') {
    return;
  }
  assert('默认路径调起系统相机按 Back 返回 null', res1, 'null');
  const cacheAfter = await application.fileSystem.readDirectory(application.fileSystem.cache);
  const leftoverDefault = cacheAfter.filter((n) => n.startsWith('nacre-camera-') && !cacheBefore.includes(n));
  assert('取消默认拍照后清理占位文件', leftoverDefault.length, 0);

  const customPath = application.fileSystem.cache + '/acceptance-custom-photo.jpg';
  try { await application.fileSystem.remove(customPath); } catch {}
  const capture2 = activity.takePicture({ path: customPath });
  await sleep(1500);
  request('key back');
  const res2 = await outcome(capture2, 8000);
  assert('指定 path 调起系统相机按 Back 返回 null', res2, 'null');
}
