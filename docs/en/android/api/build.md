---
type: reference
native: android.os.Build
status: partial
---

# `Build`

**`Build`** represents information about this phone and the system build on it: the brand, model, main chip and supported processor architectures; the system version, security patch, and the build's ID and time.

A system build is the version of the system that a maker builds and installs on the phone. For the same Android version, each maker and each model has its own build.

`Build` only has static properties and one static method, all read-only. They belong to the system installed on the phone; they don't change while the app runs, and there is no change notification.

**Inheritance**: no parent class.

## Constructor

It can't be created with `new`. `new Build()` throws:

```
TypeError: Illegal constructor: Build only has static fields
```

Read static properties such as `Build.MODEL` directly.

## Static properties

All read-only; assigning to them throws `TypeError`. Arrays and objects are frozen.

About the phone:

| Property | Description |
| --- | --- |
| [`Build.BRAND`](build/brand.md) <small>read-only</small> | The brand of the product |
| [`Build.MANUFACTURER`](build/manufacturer.md) <small>read-only</small> | The manufacturer |
| [`Build.MODEL`](build/model.md) <small>read-only</small> | The model shown to the user |
| [`Build.DEVICE`](build/device.md) <small>read-only</small> | The design code name |
| [`Build.PRODUCT`](build/product.md) <small>read-only</small> | The product name |
| [`Build.BOARD`](build/board.md) <small>read-only</small> | The name of the board |
| [`Build.HARDWARE`](build/hardware.md) <small>read-only</small> | The name of the hardware |
| [`Build.BOOTLOADER`](build/bootloader.md) <small>read-only</small> | The version of the bootloader |
| [`Build.SOC_MANUFACTURER`](build/soc_manufacturer.md) <small>read-only</small> | The manufacturer of the main chip. From Android 12 |
| [`Build.SOC_MODEL`](build/soc_model.md) <small>read-only</small> | The model of the main chip. From Android 12 |
| [`Build.SKU`](build/sku.md) <small>read-only</small> | The SKU of the hardware. From Android 12 |
| [`Build.ODM_SKU`](build/odm_sku.md) <small>read-only</small> | The SKU set by the ODM. From Android 12 |
| [`Build.STRONGBOX_MANUFACTURER`](build/strongbox_manufacturer.md) <small>read-only</small> | The manufacturer of the StrongBox secure hardware. From Android 17 |
| [`Build.STRONGBOX_MODEL`](build/strongbox_model.md) <small>read-only</small> | The model of the StrongBox secure hardware. From Android 17 |
| [`Build.SUPPORTED_ABIS`](build/supported_abis.md) <small>read-only</small> | The supported ABIs, the preferred one first |
| [`Build.SUPPORTED_64_BIT_ABIS`](build/supported_64_bit_abis.md) <small>read-only</small> | The supported 64-bit ABIs |
| [`Build.SUPPORTED_32_BIT_ABIS`](build/supported_32_bit_abis.md) <small>read-only</small> | The supported 32-bit ABIs |
| [`Build.radioVersion`](build/radioversion.md) <small>read-only</small> | The version of the radio firmware, asked on every read |

About the system:

| Property | Description |
| --- | --- |
| [`Build.VERSION`](build/version.md) <small>read-only</small> | The system version: API level, version number, security patch |
| [`Build.DISPLAY`](build/display.md) <small>read-only</small> | The build ID shown to the user |
| [`Build.ID`](build/id.md) <small>read-only</small> | The build ID or label |
| [`Build.FINGERPRINT`](build/fingerprint.md) <small>read-only</small> | A string that uniquely identifies this build |
| [`Build.TYPE`](build/type.md) <small>read-only</small> | The build type: `'user'`, `'userdebug'`, `'eng'` |
| [`Build.TAGS`](build/tags.md) <small>read-only</small> | The build tags |
| [`Build.TIME`](build/time.md) <small>read-only</small> | When it was built, in milliseconds since 1970 |
| [`Build.HOST`](build/host.md) <small>read-only</small> | The machine that built the system |
| [`Build.USER`](build/user.md) <small>read-only</small> | The user that built the system |
| [`Build.fingerprintedPartitions`](build/fingerprintedpartitions.md) <small>read-only</small> | The partitions with their own fingerprint |
| [`Build.UNKNOWN`](build/unknown.md) <small>read-only</small> | `'unknown'`, used when a value is not known |

## Static methods

| Method | Description |
| --- | --- |
| [`Build.getBackportedFixStatus()`](build/getbackportedfixstatus.md) | Whether a known issue is fixed on this phone. From Android 16 QPR2 |

## Members added later

On older systems, `Build` doesn't have the members marked "From Android 12" and the like: `'SOC_MODEL' in Build` is `false`, and reading it gives `undefined`. Check before reading, or give a default with `??`. The same goes for the fields of [`Build.VERSION`](build/version.md) added later.

## Examples

### Show device information

Starting from a blank app, print the phone's brand, model and system version to the console.

```js
const chip = Build.SOC_MODEL ?? 'unknown';
console.log(Build.MANUFACTURER + ' ' + Build.MODEL);
console.log('Android ' + Build.VERSION.RELEASE + ' (API ' + Build.VERSION.SDK_INT + '), main chip ' + chip);
console.log('Supported ABIs: ' + Build.SUPPORTED_ABIS.join(', '));
```

**Effect**

- The first line is the manufacturer and model, such as `Google Pixel 6`.
- The second line is the system version, the API level and the model of the main chip. On Android 11 the main chip is `unknown`.
- The third line is the supported ABIs, such as `arm64-v8a`.

## Corresponding Android API

The static fields of `android.os.Build` and `android.os.Build.VERSION`, with the same names. Where the writing differs:

| Java | JS |
| --- | --- |
| `Build.getRadioVersion()` | `Build.radioVersion` |
| `Build.getFingerprintedPartitions()` | `Build.fingerprintedPartitions` |
| `Build.VERSION.SDK_INT >= Build.VERSION_CODES.S` | `Build.VERSION.SDK_INT >= 31` |
| Fields that are `String[]` (`SUPPORTED_ABIS`) | Frozen arrays |

## See also

- [`Build.VERSION`](build/version.md): the system version
- [`Activity`](activity.md): the activity's `configuration` property for current orientation, size, and language, which can change
