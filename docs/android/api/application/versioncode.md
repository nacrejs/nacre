---
type: reference
native: "android.content.pm.PackageInfo#getLongVersionCode"
---

# `Application`：`versionCode` 属性

**`versionCode`** 只读属性是 App 的版本号：一个正整数，每发一个新版本加大。系统和应用商店用它判断哪个版本更新，用户一般看不到它。

## 值

整数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 来自项目 `nacre.config.json` 里的 `versionCode`，范围是 1 到 2100000000。没写时 CLI 生成的工程用 `1`。
- App 运行期间不变，所以没有变化事件。
- 一个页面都没有时也读得到。

## 示例

```js
const seen = application.storage.get('lastVersionCode');
if (typeof seen === 'number' && seen < application.versionCode) {
  console.log('刚升级过');
}
application.storage.set('lastVersionCode', application.versionCode);
```

**结果**：App 升级后第一次启动时，控制台输出 `刚升级过`；之后不再输出。

## 对应的 Android API

`PackageManager.getPackageInfo(packageName, 0).getLongVersionCode()`。

## 参见

- [`versionName`](versionname.md)：给用户看的版本名
- [`storage`](storage.md)：本地存储
- [配置 App](../../guides/project-config.md)
