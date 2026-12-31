# Configuring the app: name, icon, launch screen, languages

The app's name, package name, version, the languages it supports, which links can open it, and which permissions it needs are all written in `nacre.config.json` in the project root. The icon and the image on the launch screen are a few images with fixed names in the project root. When `nacre generate` generates `android/`, it writes all of this into the Android project, and there are no files in `android/` that you need to edit by hand.

After you change `nacre.config.json` or replace an image, generate `android/` again and then build for the change to take effect. When running with `npm start` ([`nacre run`](../api/cli.md#nacre-run)), it notices these changes and generates again on its own.

## All configuration options

```json
{
  "platform": "android",
  "name": "Shop",
  "applicationId": "com.example.shop",
  "displayName": { "en": "Shop", "zh-Hans": "Little Shop" },
  "languages": ["en", "zh-Hans"],
  "versionName": "1.2.0",
  "versionCode": 34,
  "minSdk": 30,
  "iconBackground": "#0A84FF",
  "launchScreen": { "light": "#FFFFFF", "dark": "#101826" },
  "urlSchemes": ["shop"],
  "screenOrientation": "portrait",
  "permissions": ["android.permission.VIBRATE"],
  "cleartextDomains": ["192.168.1.10"]
}
```

**Effect**: the generated app is called Shop on an English phone and "Little Shop" on a Simplified Chinese phone; the icon's background is blue; the launch screen is white in light mode and dark blue in dark mode; links starting with `shop://` can open it; it can only be used in portrait; and it can reach `192.168.1.10` over plain-text HTTP.

| Option | Required | Type | Meaning |
| --- | --- | --- | --- |
| `platform` | Yes | string | Which platform this project's app is for; write `"android"`. What is generated is `android/` |
| `name` | Yes | string | The name of the Gradle project. Not shown to users |
| `applicationId` | Yes | string | The package name, which Android uses to tell apps apart |
| `displayName` | No | string, or an object written per language | The name shown under the icon. If omitted, `name` is used |
| `languages` | No | array of language codes | Which languages the app supports. The first is the default language |
| `versionName` | No | string | The version number shown to users. Default `"0.1.0"` |
| `versionCode` | No | integer | The internal version number; each release must be larger than the previous one. Default `1` |
| `minSdk` | No | integer | The lowest Android version supported, written as an API level. Default `30` (Android 11) |
| `entry` | No | string | The [JS entry](../api/cli.md#js-entry): the JS file copied into the app, relative to the project directory. Default `"main.js"`; with a bundler, the file it writes |
| `iconBackground` | No | color string | The background color of the [app icon](#app-icon) |
| `launchScreen` | No | color string, or `{ light, dark }` | The background color of the [launch screen](#launch-screen) |
| `urlSchemes` | No | array of scheme names | Which custom schemes (`shop://…`) have links that can open this app |
| `screenOrientation` | No | string | The [orientation of the activity](#lock-the-orientation-of-the-activity). If omitted, it follows the phone's rotation |
| `permissions` | No | array of full permission names | The permissions the app uses |
| `cleartextDomains` | No | array of host names | Hosts that may be reached over plain-text HTTP (`http://`) |
| `gradlePlugins` | No | array of `{ id, version? }` | Extra Gradle plugins added to `build.gradle.kts` and `app/build.gradle.kts` |
| `appFiles` | No | object `{ dest: src }` | Project files copied into `android/app/` (such as `google-services.json`) |

An API level is the number of an Android version: Android 11 is 30, Android 12 is 31, and so on.

Writing a key of the other platform (`bundleId`, `version`, `buildNumber`, `deploymentTarget`, `orientations`, `infoPlist`, `entitlements`) makes generation report an error that says what it is called on Android; see [Errors for invalid configuration](#errors-for-invalid-configuration). Other keys that are not recognized raise no error and have no effect.

## Package name and version

`applicationId` has at least two segments separated by `.`, each starting with a letter and using only letters, digits and `_`, such as `com.example.shop`.

`versionName` is the version number shown to users and can be any non-empty string. `versionCode` is an integer between 1 and 2100000000, which the system and app stores use to decide which version is newer. In JS you read these two values from [`application.versionName`](../api/application.md) and [`application.versionCode`](../api/application.md).

`minSdk` is an integer between 30 and 37. A phone whose system API level is lower than it cannot install this app.

## Declaring the languages the app supports

```json
{
  "platform": "android",
  "name": "Shop",
  "applicationId": "com.example.shop",
  "languages": ["en", "zh-Hans"]
}
```

**Effect**:

- From Android 13, "App languages" in the system settings can pick a language for this app on its own, and what is listed are the languages in `languages`. It also appears there when only one language is written.
- Of the translations that come with the libraries the app depends on, only these languages are kept. The system goes through the user's language list and picks the first one that matches among these: when the user's list is "Japanese, Simplified Chinese", Simplified Chinese is picked.
- The language picked is the first in `locales` of the activity's [`configuration`](../api/activity.md).

Rules:

- Language codes use the BCP 47 form: `en`, `zh-Hans` (Simplified Chinese), `zh-Hant` (Traditional Chinese), `ja`, `pt-BR`. For Hebrew and Indonesian, write the new codes `he` and `id`; they also match when the user's phone uses the old codes `iw` and `in`.
- The first is the default language.
- **If `languages` is not written**, none of the three things above is added: all the translations that come with the libraries are kept, and follow the phone's language.

The text in your own UI is not governed by this entry. Which translation approach to use is up to you.

> **Note**: write `zh-Hans` for Simplified Chinese, not `zh-CN`. Generation only checks the format of the code, and `zh-CN` has no problem in format, so it raises no error.

## Writing the app name per language

```json
{
  "displayName": { "en": "Shop", "zh-Hans": "Little Shop" },
  "languages": ["en", "zh-Hans"]
}
```

**Effect**: the name under the icon on the home screen is Shop on an English phone and "Little Shop" on a Simplified Chinese phone. When the phone's language list is "Japanese, Simplified Chinese", "Little Shop" is shown. After you change the phone's language, the name on the home screen takes a few minutes to change.

- Every key of the object must be in `languages`, and the text for the default language (the first in `languages`) must be written.
- For a language that is not written, the default language's text is used, and generation prints a note: `Note: displayName has no text for ja; these languages show the default (en) text`.
- When `displayName` is written as a string, every language uses the same name.

## App icon

An Android app icon is two layers stacked: a foreground and a background. The home screen cuts off the outer ring in a shape the phone maker decides (a circle, a rounded square, …), so the icon looks different on different phones. From Android 13 there can also be a third layer, a single-color image: when the user turns on "themed icons", the system uses it to draw the icon in colors taken from the wallpaper.

All three images go in the project root with fixed file names, and each is a PNG of **exactly 432×432 pixels**:

| File | Description |
| --- | --- |
| `icon-foreground.png` | The foreground. Required if you want an icon |
| `icon-background.png` | The background; may be omitted. You can also use no image and write a color with `iconBackground` |
| `icon-monochrome.png` | The single-color image; may be omitted |

**Draw the artwork inside the center circle 264 pixels across.** Of a 432-pixel image, every launcher shows only a middle part, and the center circle 264 pixels across is there whatever shape it is cut to.

**Effect**: on the home screen of a Pixel 6 (Android 17):

- In the default circular icon, a ring of background shows around the foreground. Changing the icon shape to another one in the system settings changes the background's outline, and the foreground stays in the center.
- When themed icons are on, the home screen uses `icon-monochrome.png`, drawn in the system's colors; the icon in the app drawer does not change.

### Using a color for the background

```json
{
  "iconBackground": "#0A84FF"
}
```

Written as `#RRGGBB` or `#RGB`. Only one of `icon-background.png` and `iconBackground` can be used; giving both is an error. When neither is given, the background is white.

### No icon

Without `icon-foreground.png` there is no icon, the home screen shows the system's default icon, the app still runs, and generation raises no error.

Giving only a background, a single-color image, or only `iconBackground`, without a foreground, is an error: they only go with the foreground, and have no effect on their own.

### These files are not Android icons

`icon.png` and `icon.icon` are iOS icon files. Putting them in an Android project makes generation report an error that says what to put on Android.

## Launch screen

The launch screen is what is shown when the app opens, before the UI appears: a background color, with a circular image in the center. From Android 12 the system shows it every time the app is opened; on Android 11, the generated app shows the same launch screen too.

### Writing the background color

```json
{
  "launchScreen": "#FFFFFF"
}
```

Or write one each for light and dark mode:

```json
{
  "launchScreen": { "light": "#FFFFFF", "dark": "#101826" }
}
```

**Effect**: the launch screen's background is the color written. In dark mode `dark` is used: with dark mode on on a Pixel 6 (Android 17), the launch screen is `#101826`.

- Written as `#RRGGBB` or `#RGB`. When written as an object, both `light` and `dark` must be written.
- A wrong value (not one of these two forms) **raises no error** and is treated as not written.
- When not written, the background follows the system's light or dark mode: light in light mode, dark in dark mode.

### Adding an image

Put a `launch.png` in the project root, a PNG of **exactly 1152×1152 pixels**.

**Effect**: the image is shown in the center of the launch screen, with only the center circle 768 pixels across showing and the part outside the circle cut off. Draw the artwork inside this circle.

Without `launch.png`, the center of the launch screen is the app's icon. When there is no icon either, it is the system's default icon.

`launch.storyboard` is an iOS launch screen file; putting it in an Android project makes generation report an error.

## Declaring a custom scheme

```json
{
  "urlSchemes": ["shop"]
}
```

**Effect**: the generated app registers the `shop` scheme, and links of the form `shop://…` can open it. When the app is opened by a link, `application` dispatches [`openurl`](../api/application.md), and `url` is the whole link.

- A scheme name has no `://`, starts with a letter, and uses only letters, digits, `+`, `-` and `.`.
- **It must be lowercase**: Android matches scheme names case-sensitively.
- `http`, `https`, `file`, `content`, `intent` and `android-app` are not custom schemes, and writing them is an error.

## Lock the orientation of the activity

```json
{
  "screenOrientation": "portrait"
}
```

**Effect**: the activity is shown in portrait only, and does not rotate when the phone is turned sideways.

The value is one of these Android names: `unspecified`, `behind`, `landscape`, `portrait`, `reverseLandscape`, `reversePortrait`, `sensorLandscape`, `sensorPortrait`, `userLandscape`, `userPortrait`, `sensor`, `fullSensor`, `nosensor`, `user`, `fullUser`, `locked`. When not written, there is no restriction and it follows the phone's rotation.

## Declaring permissions

```json
{
  "permissions": ["android.permission.VIBRATE"]
}
```

**Effect**: the generated app declares these permissions.

- Write the full name of a permission, such as `android.permission.CAMERA`, not `CAMERA`.
- The network permission `android.permission.INTERNET` is already included by the runtime itself, so you do not need to write it.
- For permissions the user has to agree to (camera, microphone, location and the like), declaring them is not enough: you also ask the user when you need them, see [Requesting runtime permissions](permissions.md).

## Allowing plain-text HTTP

```json
{
  "cleartextDomains": ["127.0.0.1", "localhost"]
}
```

**Effect**: `fetch()`, `WebSocket` and web pages can reach these hosts over plain-text `http://` and `ws://`.

- Write only the host name: no scheme, port or path.
- It applies only to the host written, not its subdomains.
- For a host not written here, plain-text HTTP is rejected by the system.

## Adding Gradle plugins and app files

```json
{
  "gradlePlugins": [
    { "id": "com.google.gms.google-services", "version": "4.4.2" }
  ],
  "appFiles": {
    "google-services.json": "google-services.json"
  }
}
```

**Effect**: during `nacre generate`, plugins with `version` are added to the root `android/build.gradle.kts` (`apply false`), all plugins are applied in `android/app/build.gradle.kts`, and entries in `appFiles` are copied into `android/app/`.

- Native module packages can also declare `gradlePlugins` in `nacre-android.json`.
- `appFiles` destinations cannot overwrite CLI-managed files (`build.gradle.kts`, `proguard-rules.pro`, `src/main/AndroidManifest.xml`, `src/main/kotlin/`, or `src/main/res/`).

## Errors for invalid configuration

When the configuration has an error, generation stops before touching any file, and the error starts with `nacre:` and is in English:

| Situation | Error |
| --- | --- |
| `nacre.config.json` cannot be found | `cannot find <project directory>/nacre.config.json` |
| `platform` is not written | `nacre.config.json needs "platform": "ios" or "android"; a project targets one platform` |
| `platform` is written wrong | `"platform" in nacre.config.json must be "ios" or "android"; got "web"` |
| `@nacrejs/android` is not installed | `@nacrejs/android is not installed in <project directory>. It holds the runtime and the app shell this command puts into android/. Run: npm install @nacrejs/android` |
| An iOS key is written | `"bundleId" is an iOS key; on Android the package name is "applicationId"` |
| An iOS icon file is present | `icon.png is an iOS file; on Android the app icon has layers: icon-foreground.png (432×432) and optionally icon-background.png or "iconBackground"` |
| An iOS launch screen file is present | `launch.storyboard is an iOS file; on Android the launch screen is "launchScreen" for the background and launch.png (1152×1152) for the image` |
| `name` or `applicationId` is not written | `nacre.config.json must have "name" and "applicationId"` |
| `name` is not a string or is empty | `"name" in nacre.config.json must be a non-empty string: it names the Gradle project. For the name shown under the icon, use "displayName"` |
| `name` contains characters Gradle does not accept | `"name" in nacre.config.json names the Gradle project and cannot contain / \ : < > " ? * \| or control characters; got "My/App". For the name shown under the icon, use "displayName"` |
| `applicationId` is not a string | `applicationId must be a string with at least two segments separated by dots, each starting with a letter and using only letters, digits and _, e.g. "com.example.shop"; got 42` |
| The format of `applicationId` is wrong | `applicationId "shop" is not a valid package name: it needs at least two segments separated by dots, each starting with a letter and using only letters, digits and _, e.g. "com.example.shop"` |
| `displayName` is an empty string | `displayName must be a non-empty string; got ""` |
| `languages` is written, but `displayName` is neither a string nor an object written per language | `displayName must be a string, or an object written per language` |
| It is written per language, but `languages` is not written | `displayName is written per language, but the app does not declare its languages. Add languages, e.g. ["en","zh-Hans"]` |
| A language that is not in `languages` appears | `displayName: zh-CN is not in languages (en, zh-Hans). Is the language code misspelled, or missing from languages?` |
| The text for the default language is not written | `displayName has no text for the default language en` |
| `languages` is not an array, or is empty | `languages must be a list of language codes, the first one being the default, e.g. ["en", "zh-Hans"]` |
| A language code does not look like a language code | `languages: "english!" does not look like a language code (e.g. en, zh-Hans, pt-BR)` |
| A language is written twice | `languages: en is listed twice` |
| `versionName` is not a non-empty string | `versionName must be a non-empty string such as "1.2.0"; got 1.2` |
| `versionCode` is not an integer from 1 to 2100000000 | `versionCode must be an integer from 1 to 2100000000; got "34"` |
| `minSdk` is out of range | `minSdk must be an integer from 30 (the lowest the runtime supports) to 37 (the SDK it compiles against); got 29` |
| A layer of the icon is not 432×432 pixels | `icon-foreground.png is 512×512. Each icon layer must be a 432×432 PNG (108dp at 4x); keep the artwork inside the center circle 264 pixels across, the part every launcher shows` |
| A layer of the icon is not a PNG (for example a JPEG with its extension changed) | `icon-foreground.png is not a PNG file (bad file signature). Each icon layer must be …`, the second half the same as above |
| A layer of the icon is a directory | `icon-foreground.png is a directory. Each icon layer must be …`, the second half the same as above |
| There is a background or single-color image but no foreground | `icon-background.png needs icon-foreground.png: the foreground layer is the icon, the other layers only go with it. Add icon-foreground.png, or remove icon-background.png` |
| Both `icon-background.png` and `iconBackground` are given | `Use icon-background.png or "iconBackground" for the icon background, not both` |
| `iconBackground` is written wrong | `"iconBackground" must be one color written as #RRGGBB or #RGB, e.g. "#0A84FF"; got "blue"` |
| `launch.png` is not 1152×1152 pixels | `launch.png is 1024×1024. The launch screen image on Android must be a 1152×1152 PNG (288dp at 4x); only the center circle 768 pixels across shows` |
| `urlSchemes` is not an array | `urlSchemes must be a list of scheme names (without ://), e.g. ["myapp"]` |
| A scheme name is written wrong | `urlSchemes: "myapp://" is not a scheme name. It must start with a letter, followed only by letters, digits, +, - and . (no ://)` |
| A scheme name has uppercase letters | `urlSchemes: "MyApp" must be lowercase: Android matches schemes case-sensitively and expects them in lowercase` |
| A scheme that is not custom is written | `urlSchemes: https is not a custom scheme; an app that declares it is not opened by it. To open the app from https links, set up App Links, not this` |
| A scheme name is written twice | `urlSchemes: myapp is listed twice` |
| `screenOrientation` is written wrong | `screenOrientation has no value "sideways"; expected one of: unspecified, behind, landscape, portrait, reverseLandscape, reversePortrait, sensorLandscape, sensorPortrait, userLandscape, userPortrait, sensor, fullSensor, nosensor, user, fullUser, locked` |
| `permissions` is not an array | `permissions must be a list of full permission names, e.g. ["android.permission.CAMERA"]` |
| A permission is written with only the short name | `permissions: "CAMERA" is not a full permission name; did you mean "android.permission.CAMERA"? Write it like "android.permission.CAMERA"` |
| A permission is written twice | `permissions: android.permission.CAMERA is listed twice` |
| `cleartextDomains` is not an array | `cleartextDomains must be a list of host names (no scheme, port or path), e.g. ["127.0.0.1", "localhost"]` |
| A host name carries a scheme, port or path | `cleartextDomains: "http://localhost" is not a host name; write only the host, without scheme, port or path, e.g. "localhost"` |
| A host name is written twice (case-insensitively) | `cleartextDomains: localhost is listed twice` |
| `entry` is not a non-empty string | `"entry" in nacre.config.json must be a non-empty string, the path of your JS file in the project, such as "dist/main.js"; got 42` |
| `entry` points outside the project | `"entry" in nacre.config.json must be inside the project, relative to nacre.config.json; got "../main.js"` |
| `entry` points into `android/` | `"entry" in nacre.config.json points into android/, which nacre generates and may delete; have your bundler write somewhere else in the project, such as dist/main.js; got "android/main.js"` |
| The file `entry` names doesn't exist | `cannot find JS entry dist/main.js in <project directory>. Run your bundler first, or fix "entry" in nacre.config.json` |
| No `entry`, and no `main.js` in the project | `cannot find JS entry main.js in <project directory>. Write your app in main.js, or set "entry" in nacre.config.json to the file your bundler writes` |

When a package that brings a native module is installed, that package is checked too; for its errors, see [Write your own native module](native-modules.md#errors-at-generation).

## See also

- [Building an Android app](your-own-app.md): create a project from scratch, generate, build, and install on the phone
- [Write your own native module](native-modules.md): bring native code in
