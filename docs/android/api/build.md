---
type: reference
native: android.os.Build
status: partial
---

# `Build`

**`Build`** 表示这台手机和手机上这一版系统的信息：品牌、型号、主芯片、支持的处理器架构，系统的版本、安全补丁、构建的编号和时间。

系统构建是厂商编出来、装在手机上的那一版系统。同一个 Android 版本，不同厂商、不同机型各有各的构建。

`Build` 只有静态属性和一个静态方法，全部只读。它们属于手机上装的这一版系统，App 运行期间不变，没有变化通知。

**继承关系**：没有父类。

## 构造函数

不能用 `new` 创建。`new Build()` 抛：

```
TypeError: Illegal constructor: Build only has static fields
```

直接读 `Build.MODEL` 这样的静态属性。

## 静态属性

全部只读，给它们赋值抛 `TypeError`。数组和对象是冻结的。

关于手机：

| 属性 | 说明 |
| --- | --- |
| [`Build.BRAND`](build/brand.md) <small>只读</small> | 产品的品牌 |
| [`Build.MANUFACTURER`](build/manufacturer.md) <small>只读</small> | 制造商 |
| [`Build.MODEL`](build/model.md) <small>只读</small> | 给用户看的型号 |
| [`Build.DEVICE`](build/device.md) <small>只读</small> | 设计代号 |
| [`Build.PRODUCT`](build/product.md) <small>只读</small> | 产品名 |
| [`Build.BOARD`](build/board.md) <small>只读</small> | 主板的名字 |
| [`Build.HARDWARE`](build/hardware.md) <small>只读</small> | 硬件的名字 |
| [`Build.BOOTLOADER`](build/bootloader.md) <small>只读</small> | 引导程序的版本 |
| [`Build.SOC_MANUFACTURER`](build/soc_manufacturer.md) <small>只读</small> | 主芯片的制造商。Android 12 起 |
| [`Build.SOC_MODEL`](build/soc_model.md) <small>只读</small> | 主芯片的型号。Android 12 起 |
| [`Build.SKU`](build/sku.md) <small>只读</small> | 硬件的 SKU。Android 12 起 |
| [`Build.ODM_SKU`](build/odm_sku.md) <small>只读</small> | ODM 给的 SKU。Android 12 起 |
| [`Build.STRONGBOX_MANUFACTURER`](build/strongbox_manufacturer.md) <small>只读</small> | StrongBox 安全硬件的制造商。Android 17 起 |
| [`Build.STRONGBOX_MODEL`](build/strongbox_model.md) <small>只读</small> | StrongBox 安全硬件的型号。Android 17 起 |
| [`Build.SUPPORTED_ABIS`](build/supported_abis.md) <small>只读</small> | 支持的 ABI，最优先的排第一 |
| [`Build.SUPPORTED_64_BIT_ABIS`](build/supported_64_bit_abis.md) <small>只读</small> | 支持的 64 位 ABI |
| [`Build.SUPPORTED_32_BIT_ABIS`](build/supported_32_bit_abis.md) <small>只读</small> | 支持的 32 位 ABI |
| [`Build.radioVersion`](build/radioversion.md) <small>只读</small> | 基带固件的版本，每次读都问系统 |

关于系统：

| 属性 | 说明 |
| --- | --- |
| [`Build.VERSION`](build/version.md) <small>只读</small> | 系统版本：API 级别、版本号、安全补丁 |
| [`Build.DISPLAY`](build/display.md) <small>只读</small> | 给用户看的构建编号 |
| [`Build.ID`](build/id.md) <small>只读</small> | 构建的编号或标签 |
| [`Build.FINGERPRINT`](build/fingerprint.md) <small>只读</small> | 唯一标识这一版构建的字符串 |
| [`Build.TYPE`](build/type.md) <small>只读</small> | 构建的类型：`'user'`、`'userdebug'`、`'eng'` |
| [`Build.TAGS`](build/tags.md) <small>只读</small> | 构建的标签 |
| [`Build.TIME`](build/time.md) <small>只读</small> | 编出来的时刻，1970 年起的毫秒 |
| [`Build.HOST`](build/host.md) <small>只读</small> | 编系统的机器 |
| [`Build.USER`](build/user.md) <small>只读</small> | 编系统的用户名 |
| [`Build.fingerprintedPartitions`](build/fingerprintedpartitions.md) <small>只读</small> | 有自己指纹的分区 |
| [`Build.UNKNOWN`](build/unknown.md) <small>只读</small> | 值不知道时用的 `'unknown'` |

## 静态方法

| 方法 | 说明 |
| --- | --- |
| [`Build.getBackportedFixStatus()`](build/getbackportedfixstatus.md) | 一个已知问题在这台手机上修了没有。Android 16 QPR2 起 |

## 后来才有的成员

标着「Android 12 起」这类的成员，在更老的系统上 `Build` 没有它：`'SOC_MODEL' in Build` 是 `false`，读到 `undefined`。读之前先判断，或者用 `??` 给一个默认值。[`Build.VERSION`](build/version.md) 里后来才有的字段也一样。

## 示例

### 显示设备信息

从空白 App 开始，在控制台输出手机的品牌、型号和系统版本。

```js
const chip = Build.SOC_MODEL ?? '不知道';
console.log(Build.MANUFACTURER + ' ' + Build.MODEL);
console.log('Android ' + Build.VERSION.RELEASE + '（API ' + Build.VERSION.SDK_INT + '），主芯片 ' + chip);
console.log('支持的 ABI：' + Build.SUPPORTED_ABIS.join(', '));
```

**效果**

- 第一行是制造商和型号，比如 `Google Pixel 6`。
- 第二行是系统版本、API 级别和主芯片的型号。Android 11 上主芯片是 `不知道`。
- 第三行是支持的 ABI，比如 `arm64-v8a`。

## 对应的 Android API

`android.os.Build` 和 `android.os.Build.VERSION` 的静态字段，名字一样。写法不同的几处：

| Java | JS |
| --- | --- |
| `Build.getRadioVersion()` | `Build.radioVersion` |
| `Build.getFingerprintedPartitions()` | `Build.fingerprintedPartitions` |
| `Build.VERSION.SDK_INT >= Build.VERSION_CODES.S` | `Build.VERSION.SDK_INT >= 31` |
| `String[]` 的字段（`SUPPORTED_ABIS`） | 冻结的数组 |

## 参见

- [`Build.VERSION`](build/version.md)：系统版本
- [`Activity`](activity.md)：页面的 `configuration` 属性，反映屏幕朝向、尺寸与语言（会随页面变化）
