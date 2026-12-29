# 配置 App：图标、语言与权限

App 的名字、Bundle ID、支持语言、自定义 URL 协议、`Info.plist` 字段以及 entitlements 都写在项目根目录的 `nacre.config.json` 里。生成 `macos/` 时由 CLI 写入原生工程，不需要手改生成的工程文件。

## 全部配置项

```json
{
  "platform": "macos",
  "name": "MyMacApp",
  "bundleId": "com.example.mymacapp",
  "displayName": { "en": "MyApp", "zh-Hans": "我的应用" },
  "version": "1.2.0",
  "buildNumber": "34",
  "deploymentTarget": "14.0",
  "entry": "dist/main.js",
  "languages": ["en", "zh-Hans"],
  "urlSchemes": ["myapp"],
  "infoPlist": {
    "NSHumanReadableCopyright": "Copyright © 2026 Example"
  },
  "entitlements": {
    "com.apple.security.network.client": true
  }
}
```

| 配置项 | 必填 | 类型 | 说明 |
| --- | --- | --- | --- |
| `platform` | 是 | 字符串 | 固定写 `"macos"`，生成 `macos/` 目录 |
| `name` | 是 | 字符串 | Xcode 工程与产物 `.app` 名称 |
| `bundleId` | 是 | 字符串 | App 的唯一包名标识 |
| `displayName` | 否 | 字符串或按语言对象 | Finder / Dock 中展示的名字，默认取 `name` |
| `version` | 否 | 字符串 | 用户可见版本号（默认 `"0.1.0"`） |
| `buildNumber` | 否 | 字符串 | 构建号（默认 `"1"`） |
| `deploymentTarget` | 否 | 字符串 | 最低 macOS 版本（默认 `"14.0"`） |
| `entry` | 否 | 字符串 | 相对项目根目录的 JS 入口路径（默认 `"main.js"`） |
| `languages` | 否 | 字符串数组 | 支持语言列表，首项为默认开发语言 |
| `urlSchemes` | 否 | 字符串数组 | 支持拉起此 App 的自定义协议名（不含 `://`） |
| `infoPlist` | 否 | 对象 | 写入 `Info.plist` 的额外键值 |
| `entitlements` | 否 | 对象 | 写入 `App.entitlements` 的权限配置 |

> 生成 `macos/App/App.entitlements` 时，CLI 会自动附带 V8 运行所需的可选 JIT entitlement（`com.apple.security.cs.allow-jit: true`），再合并你在 `entitlements` 中添加的键。

## App 图标

macOS 图标放在项目根目录（与 `nacre.config.json` 同级），按文件名自动识别：

- **`icon.icon`**：Xcode Icon Composer 保存的目录（需包含 `icon.json`），拷贝为 `macos/App/AppIcon.icon`。两者同时存在时优先使用 `icon.icon`。
- **`icon.png`**：尺寸必须严格为 `1024×1024` 的 PNG 文件，CLI 会生成 `macos/App/Assets.xcassets/AppIcon.appiconset`（`idiom: "mac"`, `size: "512x512"`, `scale: "2x"`）。
- **都不提供**：使用系统默认占位图标。

## 资源目录与增量更新

项目根目录下的 `assets/` 会在每次生成 `macos/` 时整体拷入 `macos/JS/assets/`，运行期通过 `application.fileSystem.assets` 读取。修改 `nacre.config.json`、图标或 `assets/` 内容后，下次 `nacre run` 会自动重新生成 `macos/`。
