// Acceptance step for BiometricManager (canAuthenticate, getStrings, getLastAuthenticationTime,
// option validation, AbortSignal pre-abort, and BiometricAuthHelpEvent).

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return null;
  } catch (err) {
    return err;
  }
}

/**
 * @param {{ assert: (name: string, actual: unknown, expected: unknown) => void, activity?: Activity }} ctx
 */
export async function stepBiometric(ctx) {
  const { assert, activity } = ctx;
  const bm = application.biometricManager;

  assert('biometric: application.biometricManager instanceof BiometricManager', bm instanceof BiometricManager, true);
  assert('biometric: BiometricManager instanceof EventTarget', bm instanceof EventTarget, true);
  assert('biometric: new BiometricManager() 不可构造抛 TypeError', thrown(() => new /** @type {any} */ (BiometricManager)()) instanceof TypeError, true);

  const validStatuses = new Set([
    'success',
    'errorHwUnavailable',
    'errorNoneEnrolled',
    'errorNoHardware',
    'errorSecurityUpdateRequired',
    'errorIdentityCheckNotActive',
    'errorNotEnabledForApps',
    'errorUnknown',
  ]);
  const status = bm.canAuthenticate(['biometricWeak']);
  assert('biometric: canAuthenticate(["biometricWeak"]) 返回合法枚举', validStatuses.has(status), true);

  const credStatus = bm.canAuthenticate(['deviceCredential']);
  assert('biometric: canAuthenticate(["deviceCredential"]) 返回合法枚举', validStatuses.has(credStatus), true);

  assert(
    'biometric: canAuthenticate 非法认证类型抛 TypeError',
    thrown(() => bm.canAuthenticate([/** @type {any} */ ('irisScan')])) instanceof TypeError,
    true,
  );

  const strings = bm.getStrings(['biometricWeak']);
  assert(
    'biometric: getStrings 返回包含 buttonLabel/promptMessage/settingName 的对象',
    strings !== null && typeof strings === 'object' && 'buttonLabel' in strings && 'promptMessage' in strings && 'settingName' in strings,
    true,
  );

  const lastAuth = bm.getLastAuthenticationTime(['biometricStrong']);
  assert(
    'biometric: getLastAuthenticationTime 返回 null 或有限数字',
    lastAuth === null || (typeof lastAuth === 'number' && Number.isFinite(lastAuth)),
    true,
  );

  // authhelp event class & listener subscription
  const helpEvt = new BiometricAuthHelpEvent('authhelp', { helpCode: 'acquiredGood', helpString: 'OK' });
  assert('biometric: BiometricAuthHelpEvent.helpCode === acquiredGood', helpEvt.helpCode, 'acquiredGood');
  const onHelp = () => {};
  bm.addEventListener('authhelp', onHelp);
  bm.removeEventListener('authhelp', onHelp);

  // Pre-aborted AbortSignal rejects immediately with AbortError without launching system prompt
  let abortErr = null;
  try {
    await bm.authenticate(
      { title: 'Verify', negativeButtonText: 'Cancel', activity },
      AbortSignal.abort(),
    );
  } catch (err) {
    abortErr = err;
  }
  assert('biometric: 已中止的 AbortSignal 立即以 AbortError 拒绝', abortErr instanceof DOMException && abortErr.name === 'AbortError', true);

  // Abort triggered while reading options getter must still reject with AbortError before native start
  const getterController = new AbortController();
  let getterAbortErr = null;
  try {
    await bm.authenticate(
      {
        get title() {
          getterController.abort();
          return 'Verify';
        },
        negativeButtonText: 'Cancel',
        activity,
      },
      getterController.signal,
    );
  } catch (err) {
    getterAbortErr = err;
  }
  assert('biometric: 读取 options.title getter 期间触发取消仍以 AbortError 拒绝', getterAbortErr instanceof DOMException && getterAbortErr.name === 'AbortError', true);

  // Option validation errors reject cleanly
  let emptyTitleErr = null;
  try {
    await bm.authenticate({ title: '', negativeButtonText: 'Cancel', activity });
  } catch (err) {
    emptyTitleErr = err;
  }
  assert('biometric: 空 title 拒绝并抛 TypeError', emptyTitleErr instanceof TypeError, true);

  let missingNegErr = null;
  try {
    await bm.authenticate({ title: 'Sign in', allowedAuthenticators: ['biometricWeak'], activity });
  } catch (err) {
    missingNegErr = err;
  }
  assert('biometric: 缺 negativeButtonText 拒绝并抛 TypeError', missingNegErr instanceof TypeError, true);

  let conflictNegErr = null;
  try {
    await bm.authenticate({
      title: 'Sign in',
      negativeButtonText: 'Cancel',
      allowedAuthenticators: ['deviceCredential'],
      activity,
    });
  } catch (err) {
    conflictNegErr = err;
  }
  assert('biometric: deviceCredential 与 negativeButtonText 互斥抛 TypeError', conflictNegErr instanceof TypeError, true);

  // If device has no enrolled credentials (common on test phone), authenticate rejects immediately without blocking UI
  if (status === 'errorNoneEnrolled' || status === 'errorNoHardware') {
    let noBioErr = null;
    try {
      await bm.authenticate({
        title: 'Sign in',
        negativeButtonText: 'Cancel',
        allowedAuthenticators: ['biometricWeak'],
        activity,
      });
    } catch (err) {
      noBioErr = err;
    }
    assert('biometric: 未录入/无硬件直接以 DOMException 拒绝', noBioErr instanceof DOMException, true);
  }
}
