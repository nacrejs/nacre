// UIDevice: static information about this device.

/** @param {import("../main.js").StepContext} ctx */
export function stepDevice(ctx) {
  const { assert } = ctx;
  // ===== UIDevice =====
  //
  // Before this, JS couldn't read the system version, so it couldn't even write a fallback like
  // "use this capability only above a certain version".
  console.log('--- UIDevice ---');

  const device = UIDevice.currentDevice;
  assert('currentDevice 是 UIDevice', device instanceof UIDevice, true);
  assert('每次读是同一个包装', UIDevice.currentDevice === device, true);
  try {
    // @ts-expect-error the constructor is private
    new UIDevice();
    console.log('  ✗ UIDevice 居然能 new');
  } catch (err) {
    console.log('  ✓ UIDevice 不能 new:', err.message);
  }

  assert('systemName', device.systemName, 'iOS');
  assert('systemVersion 是字符串', typeof device.systemVersion, 'string');
  assert('systemVersion 形如 26.1 或 26.1.2', /^\d+\.\d+(\.\d+)?$/.test(device.systemVersion), true);
  const major = Number(device.systemVersion.split('.')[0]);
  // The project's minimum version is iOS 18; if it runs at all, it shouldn't be lower
  assert('主版本号不小于 18（工程的最低版本）', major >= 18, true);
  assert('model', device.model, 'iPhone');
  assert('localizedModel 是非空字符串',
         typeof device.localizedModel === 'string' && device.localizedModel.length > 0, true);
  // The header says that since iOS 16 name is a synonym for model. Measured on the simulator, it
  // isn't: name is the simulator's name (iPhone Air), model is iPhone. So this only checks that
  // it's a non-empty string; the actual value is printed in the log line below
  assert('name 是非空字符串',
         typeof device.name === 'string' && device.name.length > 0, true);
  assert('userInterfaceIdiom', device.userInterfaceIdiom, 'phone');
  const vendor = device.identifierForVendor;
  assert('identifierForVendor 是 UUID',
         vendor !== null && /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/.test(vendor),
         true);
  assert('两次读到的 identifierForVendor 相同', device.identifierForVendor, vendor);
  try {
    // @ts-expect-error read-only
    device.systemVersion = '99.0';
    console.log('  ✗ systemVersion 居然能写');
  } catch (err) {
    console.log('  ✓ systemVersion 只读:', err instanceof TypeError);
  }
  console.log('  实测：' + device.systemName + ' ' + device.systemVersion + '，model = ' +
              device.model + '，localizedModel = ' + device.localizedModel +
              '，name = ' + device.name);
}
