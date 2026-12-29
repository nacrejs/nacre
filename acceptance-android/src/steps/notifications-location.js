// Acceptance tests for Notifications (application.notificationManager) and
// Location (application.locationManager, ALocation).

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

/** @param {() => boolean} fn @param {number} ms */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/** @param {Promise<unknown>} p @param {number} ms */
function outcome(p, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('超时'), ms);
    p.then(
      (value) => { clearTimeout(timer); resolve(value instanceof ALocation ? 'ALocation' : JSON.stringify(value)); },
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

const POST = 'android.permission.POST_NOTIFICATIONS';
const CHANNEL = 'nacre-acceptance';
const FINE = 'android.permission.ACCESS_FINE_LOCATION';
const COARSE = 'android.permission.ACCESS_COARSE_LOCATION';

const SHANGHAI = { latitude: 31.2304, longitude: 121.4737 };
const BEIJING = { latitude: 39.9042, longitude: 116.4074 };

/** @param {ALocation | null | undefined} location @param {{ latitude: number, longitude: number }} place */
const near = (location, place) => location != null &&
  Math.abs(location.latitude - place.latitude) < 1e-4 && Math.abs(location.longitude - place.longitude) < 1e-4;

/** @param {import('../main.js').StepContext} ctx */
export async function stepNotificationsLocation(ctx) {
  const { assert } = ctx;
  console.log('--- 通知与定位 ---');
  const sdk = Build.VERSION.SDK_INT;

  // ==================== Notifications ====================
  const nMgr = application.notificationManager;
  assert('notificationManager 是 NotificationManager', nMgr instanceof NotificationManager, true);
  assert('notificationManager 单例读回同一对象', application.notificationManager === nMgr, true);
  assert('NotificationManager 不能 new', thrown(() => new /** @type {any} */ (NotificationManager)()), 'TypeError');

  const channel = new NotificationChannel({ id: CHANNEL, name: '验收', importance: 'high' });
  assert('NotificationChannel 冻结', Object.isFrozen(channel), true);
  assert('channel.id 读回', channel.id, CHANNEL);
  assert('channel.name 读回', channel.name, '验收');
  assert('channel.importance 读回', channel.importance, 'high');
  assert('channel.description 默认 null', channel.description, null);
  assert('channel.showBadge 默认 true', channel.showBadge, true);
  assert('channel.lightColor 默认 null', channel.lightColor, null);
  assert('channel.vibrationPattern 默认 null', channel.vibrationPattern, null);
  assert('channel.sound 默认系统声音', channel.sound, 'content://settings/system/notification_sound');

  const customChannel = new NotificationChannel({
    id: 'nacre-custom',
    name: '自定义',
    importance: 'low',
    description: '说明',
    showBadge: false,
    lightColor: Color.RED,
    vibrationPattern: [0, 100, 50, 100],
    sound: null,
  });
  assert('customChannel.lightColor === Color.RED', customChannel.lightColor, Color.RED);
  assert('customChannel.vibrationPattern 冻结', Object.isFrozen(customChannel.vibrationPattern), true);
  assert('customChannel.sound === null', customChannel.sound, null);
  assert('channel vibrationPattern 负数抛 RangeError',
         thrown(() => new NotificationChannel({ id: 'x', name: 'n', importance: 'low', vibrationPattern: [-1] })), 'RangeError');
  assert('channel lightColor 非数字抛 TypeError',
         thrown(() => new NotificationChannel({ id: 'x', name: 'n', importance: 'low', lightColor: /** @type {any} */ ('#ff0000') })),
         'TypeError');

  nMgr.createNotificationChannel(channel);
  nMgr.createNotificationChannel(customChannel);
  const readBack = nMgr.getNotificationChannel(CHANNEL);
  assert('createNotificationChannel 后读得到', readBack instanceof NotificationChannel, true);
  assert('readBack.name === 验收', readBack?.name, '验收');
  assert('custom readBack.lightColor === Color.RED', nMgr.getNotificationChannel('nacre-custom')?.lightColor, Color.RED);
  assert('notificationChannels 冻结并包含新建渠道',
         Object.isFrozen(nMgr.notificationChannels) && nMgr.notificationChannels.some((c) => c.id === CHANNEL), true);
  nMgr.createNotificationChannel(new NotificationChannel({ id: CHANNEL, name: '验收 2', importance: 'high' }));
  assert('同 id 重建更新 name', nMgr.getNotificationChannel(CHANNEL)?.name, '验收 2');
  assert('未知渠道返回 null', nMgr.getNotificationChannel('nacre-no-such-channel'), null);

  const icon = Bitmap.createBitmap(24, 24, 'argb8888');
  const richNotification = new ANotification({
    channelId: CHANNEL,
    contentTitle: '富文本通知',
    contentText: '点我',
    smallIcon: icon,
    color: Color.BLUE,
    autoCancel: true,
    visibility: 'private',
    publicVersion: new ANotification({ channelId: CHANNEL, contentTitle: '锁屏标题' }),
    style: { type: 'bigText', bigText: '详细正文', bigContentTitle: '展开标题' },
    actions: [{ id: 'reply', title: '回复按钮' }],
    data: { k: 1, nested: ['a'] },
  });
  assert('ANotification 冻结', Object.isFrozen(richNotification), true);
  assert('notification.color === Color.BLUE', richNotification.color, Color.BLUE);
  assert('notification.actions 冻结且长度 1',
         Object.isFrozen(richNotification.actions) && richNotification.actions.length === 1, true);
  const copy1 = /** @type {{ k: number }} */ (richNotification.data);
  copy1.k = 999;
  assert('notification.data 每次读是新拷贝', /** @type {{ k: number }} */ (richNotification.data).k, 1);

  const notification = new ANotification({
    channelId: CHANNEL,
    contentTitle: '验收通知',
    contentText: '点我',
    data: { k: 1 },
  });
  assert('actions 超过 3 个抛 RangeError',
         thrown(() => new ANotification({
           channelId: CHANNEL,
           actions: [{ id: '1', title: '1' }, { id: '2', title: '2' }, { id: '3', title: '3' }, { id: '4', title: '4' }],
         })),
         'RangeError');

  assert('notify 未知渠道抛 NotFoundError',
         thrown(() => nMgr.notify(1, new ANotification({ channelId: 'missing-ch', contentTitle: 'x' }))),
         'NotFoundError');

  if (sdk >= 33) {
    assert('授予前 areNotificationsEnabled 为 false 或待授', typeof nMgr.areNotificationsEnabled, 'boolean');
    request('grant-permission ' + POST);
    assert('授予 POST_NOTIFICATIONS 后 areNotificationsEnabled 为 true',
           await waitFor(() => nMgr.areNotificationsEnabled === true, 10000), true);
  }

  /** @type {NotificationEvent[]} */
  const clicks = [];
  /** @param {NotificationEvent} e */
  const onClick = (e) => { clicks.push(e); };
  application.addEventListener('notificationclick', onClick);

  nMgr.notify(101, notification, { tag: 't1' });
  assert('notify 后 activeNotifications 包含 id=101',
         await waitFor(() => nMgr.activeNotifications.some((n) => n.id === 101 && n.tag === 't1'), 5000), true);

  await sleep(600);
  request('shade open');
  await sleep(2500);
  request('tap 验收通知');
  assert('点击通知触发 notificationclick',
         await waitFor(() => clicks.some((e) => e.id === 101 && e.tag === 't1' && e.action === ''), 10000), true);
  const tapEvt = clicks.find((e) => e.id === 101);
  if (tapEvt) {
    assert('notificationclick activity 为 Activity', tapEvt.activity instanceof Activity, true);
    assert('notificationclick data.k === 1', /** @type {{ k?: number }} */ (tapEvt.data)?.k, 1);
  }
  nMgr.cancel(101, { tag: 't1' });

  nMgr.notify(102, new ANotification({
    channelId: CHANNEL,
    contentTitle: '动作测试',
    autoCancel: true,
    actions: [{ id: 'reply', title: '验收动作' }],
    data: { btn: true },
  }));
  await sleep(600);
  request('shade open');
  await sleep(2500);
  request('tap 验收动作');
  assert('点击动作按钮触发 notificationclick action=reply',
         await waitFor(() => clicks.some((e) => e.id === 102 && e.action === 'reply'), 10000), true);
  await sleep(600);
  nMgr.cancel(102);

  /** @type {NotificationEvent[]} */
  const closes = [];
  /** @param {NotificationEvent} e */
  const onClose = (e) => { closes.push(e); };
  application.addEventListener('notificationclose', onClose);
  nMgr.notify(103, new ANotification({ channelId: CHANNEL, contentTitle: '划掉测试', data: 'bye' }));
  await sleep(600);
  request('shade open');
  await sleep(2500);
  request('swipe 800 0 划掉测试');
  assert('划掉触发 notificationclose', await waitFor(() => closes.some((e) => e.id === 103), 10000), true);
  const closeEvt = closes.find((e) => e.id === 103);
  if (closeEvt) {
    assert('notificationclose.activity === null', closeEvt.activity, null);
    assert('notificationclose.data === bye', closeEvt.data, 'bye');
  }
  request('shade close');
  await sleep(800);

  nMgr.notify(104, richNotification);
  await waitFor(() => nMgr.activeNotifications.some((n) => n.id === 104), 3000);
  nMgr.cancel(104);
  assert('cancel 后不在 activeNotifications',
         await waitFor(() => !nMgr.activeNotifications.some((n) => n.id === 104), 3000), true);
  const closesBeforeCancelAll = closes.length;
  nMgr.cancelAll();
  assert('cancelAll 清空 activeNotifications',
         await waitFor(() => nMgr.activeNotifications.length === 0, 3000), true);
  await sleep(400);
  assert('cancelAll 不触发 notificationclose', closes.length, closesBeforeCancelAll);

  application.removeEventListener('notificationclick', onClick);
  application.removeEventListener('notificationclose', onClose);
  nMgr.deleteNotificationChannel('nacre-custom');
  nMgr.deleteNotificationChannel(CHANNEL);
  assert('deleteNotificationChannel 后读回 null', nMgr.getNotificationChannel(CHANNEL), null);

  const madeEvt = new NotificationEvent('notificationclick', { id: 7, action: 'ok' });
  assert('NotificationEvent ctor 字段', madeEvt.id === 7 && madeEvt.action === 'ok' && madeEvt.tag === null, true);
  const blkEvt = new ChannelBlockChangeEvent('channelblockchange', { channelId: CHANNEL, isBlocked: true });
  assert('ChannelBlockChangeEvent ctor 字段', blkEvt.channelId === CHANNEL && blkEvt.isBlocked === true, true);

  // ==================== Location ====================
  const shanghai = new ALocation({ provider: 'test', ...SHANGHAI });
  assert('ALocation 冻结', Object.isFrozen(shanghai), true);
  assert('ALocation latitude/longitude', shanghai.latitude === SHANGHAI.latitude && shanghai.longitude === SHANGHAI.longitude, true);
  assert('ALocation 非有限数抛 TypeError', thrown(() => new ALocation({ latitude: NaN })), 'TypeError');
  const dist = shanghai.distanceTo(BEIJING);
  assert('上海到北京距离约 1067km', dist > 1060000 && dist < 1075000, true);
  const bearing = shanghai.bearingTo(BEIJING);
  assert('北京在上海西北方向', bearing < -20 && bearing > -40, true);
  const between = ALocation.distanceBetween(SHANGHAI, BEIJING);
  assert('distanceBetween 与 distanceTo 一致', between.distance === dist && between.initialBearing === bearing, true);

  const lMgr = application.locationManager;
  assert('locationManager 是 LocationManager', lMgr instanceof LocationManager, true);
  assert('locationManager 单例读回同一对象', application.locationManager === lMgr, true);
  assert('LocationManager 不能 new', thrown(() => new /** @type {any} */ (LocationManager)()), 'TypeError');
  assert('LocationManager.GPS_PROVIDER', LocationManager.GPS_PROVIDER, 'gps');
  assert('LocationManager.NETWORK_PROVIDER', LocationManager.NETWORK_PROVIDER, 'network');
  assert('LocationManager.PASSIVE_PROVIDER', LocationManager.PASSIVE_PROVIDER, 'passive');
  if (sdk >= 31) assert('LocationManager.FUSED_PROVIDER', LocationManager.FUSED_PROVIDER, 'fused');
  assert('isLocationEnabled 是布尔', typeof lMgr.isLocationEnabled, 'boolean');

  const providers = lMgr.getProviders();
  assert('getProviders 冻结且含 passive', Object.isFrozen(providers) && providers.includes('passive'), true);
  assert('isProviderEnabled 空串抛 TypeError', thrown(() => lMgr.isProviderEnabled('')), 'TypeError');
  assert('isProviderEnabled 未知 provider 抛 TypeError', thrown(() => lMgr.isProviderEnabled('nacre-missing')), 'TypeError');
  if (sdk >= 31) {
    const m31 = /** @type {Required<LocationManager>} */ (lMgr);
    assert('hasProvider 认 passive', m31.hasProvider('passive'), true);
    assert('hasProvider 未知 false', m31.hasProvider('nacre-missing'), false);
  }

  assert('未授权时 checkSelfPermission(FINE) === denied', application.checkSelfPermission(FINE), 'denied');
  assert('未授权 getLastKnownLocation 抛 NotAllowedError', thrown(() => lMgr.getLastKnownLocation('gps')), 'NotAllowedError');
  assert('未授权 getCurrentLocation 拒绝成 NotAllowedError', await outcome(lMgr.getCurrentLocation('gps'), 5000), '拒绝 NotAllowedError');
  assert('未授权 requestLocationUpdates 抛 NotAllowedError',
         thrown(() => lMgr.requestLocationUpdates('gps', { interval: 1000 })), 'NotAllowedError');

  request('grant-permission ' + COARSE);
  request('grant-permission ' + FINE);
  assert('授予定位权限后生效', await waitFor(() => application.checkSelfPermission(FINE) === 'granted', 10000), true);

  assert('getLastKnownLocation 未知 provider 抛 TypeError', thrown(() => lMgr.getLastKnownLocation('nacre-missing')), 'TypeError');
  assert('getCurrentLocation 未知 provider 抛 TypeError', thrown(() => lMgr.getCurrentLocation('nacre-missing')), 'TypeError');
  assert('requestLocationUpdates 缺 interval 抛 TypeError',
         thrown(() => lMgr.requestLocationUpdates('gps', /** @type {any} */ ({}))), 'TypeError');
  assert('requestLocationUpdates 负 interval 抛 RangeError',
         thrown(() => lMgr.requestLocationUpdates('gps', { interval: -1 })), 'RangeError');

  const aborted = new AbortController();
  aborted.abort('custom-abort');
  const abortedOutcome = await lMgr.getCurrentLocation('gps', { signal: aborted.signal }).then(() => 'ok', (err) => err);
  assert('已中止 signal 拒绝为 signal.reason', abortedOutcome, 'custom-abort');

  request('location set ' + SHANGHAI.latitude + ' ' + SHANGHAI.longitude);
  await sleep(1500);
  const current = await valueOf(lMgr.getCurrentLocation('gps'), 20000);
  assert('getCurrentLocation 兑现成 ALocation', current instanceof ALocation, true);
  assert('getCurrentLocation 命中上海坐标', near(current, SHANGHAI), true);
  if (current) {
    assert('current.isMock === true', current.isMock, true);
    assert('current.elapsedRealtime 在 performance.now 钟域',
           current.elapsedRealtime !== null && Math.abs(current.elapsedRealtime - performance.now()) < 60000, true);
  }
  assert('getLastKnownLocation 命中上海坐标', near(lMgr.getLastKnownLocation('gps'), SHANGHAI), true);

  /** @type {LocationChangeEvent[]} */
  const seen = [];
  /** @param {LocationChangeEvent} e */
  const onLocation = (e) => { seen.push(e); };
  lMgr.addEventListener('locationchange', onLocation);
  lMgr.requestLocationUpdates('gps', { interval: 500 });
  request('location set ' + BEIJING.latitude + ' ' + BEIJING.longitude);
  assert('locationchange 收到北京坐标',
         await waitFor(() => seen.some((ev) => ev.locations.some((loc) => near(loc, BEIJING))), 10000), true);
  lMgr.removeUpdates('gps');
  await sleep(500);
  const beforeCount = seen.length;
  request('location set ' + SHANGHAI.latitude + ' ' + SHANGHAI.longitude);
  await sleep(2000);
  assert('removeUpdates 后不再收到位置更新', seen.length, beforeCount);
  lMgr.removeEventListener('locationchange', onLocation);

  let enabledChanges = 0;
  let providerChanges = 0;
  const onEnabled = () => { enabledChanges++; };
  const onProviders = () => { providerChanges++; };
  lMgr.addEventListener('locationenabledchange', onEnabled);
  lMgr.addEventListener('providerschange', onProviders);
  request('location enabled off');
  assert('关闭定位触发 locationenabledchange', await waitFor(() => enabledChanges > 0, 10000), true);
  assert('关闭定位后 isLocationEnabled === false', lMgr.isLocationEnabled, false);
  assert('关闭定位触发 providerschange', await waitFor(() => providerChanges > 0, 10000), true);
  const prevEnabledChanges = enabledChanges;
  request('location enabled on');
  assert('打开定位再次触发 locationenabledchange', await waitFor(() => enabledChanges > prevEnabledChanges, 10000), true);
  assert('打开定位后 isLocationEnabled === true', lMgr.isLocationEnabled, true);
  lMgr.removeEventListener('locationenabledchange', onEnabled);
  lMgr.removeEventListener('providerschange', onProviders);
  request('location reset');
}
