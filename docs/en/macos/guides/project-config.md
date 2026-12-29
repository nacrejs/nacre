# Configuring the App: Icon, Languages, and Entitlements

Your app's name, bundle ID, supported languages, custom URL schemes, `Info.plist` entries, and entitlements all live in `nacre.config.json` at the project root. The CLI writes them into `macos/` during project generation so generated Xcode files never need manual edits.

## All Configuration Keys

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

| Key | Required | Type | Description |
| --- | --- | --- | --- |
| `platform` | Yes | String | Must be `"macos"`; generates `macos/` |
| `name` | Yes | String | Project and `.app` bundle name |
| `bundleId` | Yes | String | Unique bundle identifier |
| `displayName` | No | String or localized map | Name shown in Finder and the Dock; defaults to `name` |
| `version` | No | String | User-facing version string (default `"0.1.0"`) |
| `buildNumber` | No | String | Build number string (default `"1"`) |
| `deploymentTarget` | No | String | Minimum macOS version (default `"14.0"`) |
| `entry` | No | String | Relative path to the JS bundle or `main.js` (default `"main.js"`) |
| `languages` | No | String array | Declared languages; the first is the development language |
| `urlSchemes` | No | String array | Custom URL schemes handled by the app (without `://`) |
| `infoPlist` | No | Object | Additional `Info.plist` key-value pairs |
| `entitlements` | No | Object | Additional keys written to `App.entitlements` |

> When generating `macos/App/App.entitlements`, the CLI automatically includes `com.apple.security.cs.allow-jit: true` for V8 and merges any extra keys from `entitlements`.

## App Icon

Place the macOS icon next to `nacre.config.json`:

- **`icon.icon`**: An Icon Composer directory containing `icon.json`, copied as `macos/App/AppIcon.icon`. Takes precedence over `icon.png` when both are present.
- **`icon.png`**: A `1024×1024` PNG image, wrapped into `macos/App/Assets.xcassets/AppIcon.appiconset` (`idiom: "mac"`, `size: "512x512"`, `scale: "2x"`).
- **Neither present**: Uses the system placeholder icon.

## Assets and Incremental Regeneration

Any files in `assets/` are copied into `macos/JS/assets/` and readable via `application.fileSystem.assets`. When `nacre.config.json`, icon files, or `assets/` change, `nacre run` automatically regenerates `macos/`.
