---
type: reference
native: uname
---

# `uname()` global function

The **`uname()`** global function reads identifiers for the operating system kernel and for the device's hardware. Its `machine` field is the specific model, for example `'iPhone14,7'` on an iPhone 14.

## Syntax

```
uname()
```

### Parameters

None. Extra arguments are ignored.

### Return value

A plain object with five fields, all strings. The fields are in the order of the table below.

| Field | Meaning | Value read on an iPhone 14 with iOS 27.2 |
| --- | --- | --- |
| `sysname` | The name of the kernel. The iOS kernel is called Darwin; it is the lowest layer of iOS, which manages processes, memory, and hardware | `'Darwin'` |
| `nodename` | The host name | `'localhost'` |
| `release` | The kernel version number, as numbers separated by dots | `'27.2.0'` |
| `version` | The full kernel version description, with the kernel's build time and build number | `'Darwin Kernel Version 27.2.0: Tue Oct 13 21:26:30 PDT 2026; root:xnu-13432.42.3~28/RELEASE_ARM64_T8110'` |
| `machine` | The hardware model identifier | `'iPhone14,7'` |

- `machine` is the identifier Apple assigns to each hardware model, written as `iPhone` followed by two numbers separated by a comma. It isn't the marketing name: `'iPhone14,7'` is the iPhone 14.
- `nodename` isn't the name the user gave the phone.
- To check the iOS version, read [`systemVersion`](ui-device/systemversion.md), not `release`: `release` is the kernel's version number.
- Each call returns a new object. Changing it doesn't affect what the next call returns.
- These values don't change while the app is running, so there is no change notification.
- In the simulator, `machine` is the processor architecture of the Mac running the simulator, `'arm64'`, not the iPhone being simulated.

### Exceptions

**`TypeError`**

Called with `new`: `uname is not a constructor`.

## Examples

### Read the specific model

```js
const { machine } = uname();
console.log(machine);
```

**Result**: Prints `iPhone14,7` on an iPhone 14.

### Put it in a User-Agent

```js
const device = UIDevice.currentDevice;
const userAgent = `MyApp/1.0 (${uname().machine}; iOS ${device.systemVersion})`;
console.log(userAgent);
```

**Result**: On an iPhone 14, prints a line like `MyApp/1.0 (iPhone14,7; iOS 27.2)`, with the device's actual system version.

## Corresponding iOS API

The C function `uname()`, declared in `<sys/utsname.h>`. In C you prepare a `struct utsname` and pass its address, and the function fills it in; in JS it returns the result directly.

| C | JS |
| --- | --- |
| `struct utsname info; uname(&info);` | `const info = uname();` |
| `info.machine` (a fixed-length character array) | `info.machine` (a string) |

## See also

- [`UIDevice`](ui-device.md): the kind of device, and the system's name and version
- [Reading device and system information](../guides/device-info.md): comparing system versions, reading the specific model
