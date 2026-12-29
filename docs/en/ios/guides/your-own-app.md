# Building your own app

Build an iOS app with Nacre from scratch: one command creates the project, and one command runs it in the simulator. The commands are all in the [CLI reference](../api/cli.md).

## What you need

| | |
| --- | --- |
| macOS | Apple Silicon |
| Xcode | 26 or later, with an iOS 18 or later simulator installed (Xcode → Settings → Components) and an iPhone added in Window → Devices and Simulators |
| [XcodeGen](https://github.com/yonaskolb/XcodeGen) | `brew install xcodegen`. Nacre generates a project description, and XcodeGen turns it into an Xcode project |
| Node | 20 or later |

If any of these is missing, `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor` lists it and says how to install it.

## 1. Create the project

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  nacre create my-app --platform ios --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-ios-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

Because `@nacrejs/*` packages are distributed on GitHub Releases rather than npm, pass `--no-install` and install the `.tgz` packages from the release (`npm install -D ...` also resolves `typescript` from npm via `package.json`).

**Effect**: the `my-app/` directory is created with its dependencies installed; when `nacre create` finishes, its last lines are:

```
Next:
  cd my-app && npm install && npm start

npm start runs nacre run: it builds the app, runs it in the iOS simulator and shows its log here.
Edit main.js and run it again.
```

`main.js` in `my-app/` is all of the app's code:

```js
/// <reference types="@nacrejs/types" />

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = UIColor.systemBackgroundColor;
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const title = new UILabel();
  title.text = 'Hello, Nacre';
  // …
});
```

`sceneconnect` is the app's entry point: it is dispatched when the system connects a scene, and JS creates the window and the pages. See [`application`](../api/application.md). The other files in the project are described in [What each thing in the project is](#what-each-thing-in-the-project-is).

## 2. Run it

```bash
cd my-app
npm start
```

**Effect**: the first run generates `ios/` and builds, which takes a minute or two; if the simulator was just created and is booting for the first time, add more than ten minutes. The simulator starts and shows "Hello, Nacre" and a button in the middle of the screen, and the terminal goes on with the app's output:

```
Running com.example.myapp on iPhone 17 (iOS 26.0) (Ctrl+C to stop)
[nacre] Nacre 0.2.0, V8 14.9.207.39 initialized in …
[nacre] builtin script ready in … (61 parts)
[nacre] main.js finished in …
Hello from Nacre
```

Tapping the button changes the title to "Tapped once" and adds a line `tapped 1` in the terminal. Press Ctrl+C to stop.

`npm start` runs [`nacre run`](../api/cli.md#nacre-run): it picks a simulator, generates `ios/`, builds, and installs and launches the app. A simulator that is already running is used as it is; to choose one, see [Which simulator in the CLI reference](../api/cli.md#which-simulator).

## 3. Change a line and run again

Change `'Hello, Nacre'` in `main.js` to something else, press Ctrl+C, and run again:

```bash
npm start
```

**Effect**: the title in the simulator changes. The first line in the terminal is `ios/ is up to date`: when only the JS changed, nothing is generated; the app is only built, installed and launched again.

The JS is built into the app bundle, so **every change means building and installing again**, which `npm start` does. When `nacre.config.json`, the icon or `assets/` changed, or a capability package was installed or removed, `npm start` notices and generates `ios/` again.

## 4. Check the types

```bash
npm run check
```

**Effect**: no output means no problems. Change `weight: 'semibold'` to `'semibld'` and run it again, and it tells you:

```
main.js(20,46): error TS2820: Type '"semibld"' is not assignable to type 'UIFontWeight | undefined'. Did you mean '"semibold"'?
```

Type checking is the first line of defense, and many mistakes **only it can catch**: a misspelled property name isn't reported at runtime (see [Native classes](../api/native-classes.md)), so don't skip this step. Completion and errors in the editor come from the same types, which the first line of `main.js`, `/// <reference types="@nacrejs/types" />`, brings in.

## What each thing in the project is

```
my-app/
├─ package.json           dependencies and two scripts: npm start, npm run check
├─ nacre.config.json      the app's name, bundle ID and other settings
├─ tsconfig.json          type-checking settings
├─ main.js                the app's JS
├─ icon.png               app icon
├─ launch.png             image on the launch screen (optional)
├─ assets/                images and other resources (optional)
└─ ios/                   ← generated; don't edit it by hand or commit it
```

`nacre.config.json` holds the app's name (`name`), bundle ID (`bundleId`) and the launch screen's background color. The display name, supported languages and usage descriptions go here too; see [Configuring the app](project-config.md).

In `package.json`, `@nacrejs/cli`, `@nacrejs/ios` and `@nacrejs/types` have the same version number; upgrade them together by reinstalling with the matching release `.tgz` URLs.

`icon.png` is the app icon on the Home Screen: a 1024×1024-pixel PNG with a fixed file name, in the project's root directory. `nacre create` puts a default one there; replace it with your own image. For the other icon file format and the details, see [App icon in Configuring the app](project-config.md#app-icon).

`launch.png` is the image in the center of the launch screen. The launch screen is what the system shows before the app's UI appears; its background color is set in `launchScreen` in `nacre.config.json`. See [Launch screen in Configuring the app](project-config.md#launch-screen).

Files under `assets/` are placed in `JS/assets/` in the app bundle. Use them in JS like this:

```js
const icon = UIImage.imageNamed('JS/assets/icon');
```

**Effect**: `assets/icon.png` (and `icon@2x.png`, `icon@3x.png`) is loaded, and the system picks one by screen scale. See [`UIImage`](../api/ui-image.md) for details.

## Using npm packages, or splitting the code into several files

The runtime runs one JS file and loads no other files. To split the code into several files, use packages from npm or write TypeScript, combine them into one file with a bundler, then name that file in `entry` in `nacre.config.json`. The example below uses esbuild:

```bash
npm install -D esbuild
```

Move `main.js` to `src/main.js`, and change the scripts in `package.json` to bundle before running:

```json
{
  "scripts": {
    "build": "esbuild src/main.js --bundle --format=iife --platform=neutral --charset=utf8 --outfile=dist/main.js",
    "start": "npm run build && nacre run",
    "check": "tsc --noEmit"
  }
}
```

Add the line `"entry": "dist/main.js"` to `nacre.config.json`, change `include` in `tsconfig.json` to `["src/**/*.js"]`, and add a line `dist/` to `.gitignore`.

**Effect**: `npm start` first bundles the code under `src/` into `dist/main.js`, then builds and runs the app. The four requirements for the bundler's options are in [Using a bundler in the CLI reference](../api/cli.md#using-a-bundler).

## Using a capability not in the core

Some capabilities aren't in the core; each is a separate package that you install to use. For all packages, see [Core and capability packages](../api/capabilities.md). The example below uses Keychain (`@nacrejs/keychain`). It doesn't need a usage description; packages that do also need a line in `nacre.config.json`; see [Configuring the app](project-config.md).

Install the same version as `@nacrejs/ios` (replace `0.2.0` with the version of `@nacrejs/ios` in `package.json`). When the versions don't match, generating stops and says which version is needed:

```bash
npm install -D https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-keychain-0.2.0.tgz
```

Add a line at the top of `main.js` to bring in its types:

```js
/// <reference types="@nacrejs/types" />
/// <reference types="@nacrejs/keychain" />
```

Run `npm start` again.

**Effect**: the terminal shows `Generating ios/ (@nacrejs/keychain added)` and `Capability packages: @nacrejs/keychain`, the `builtin script ready` line in the launch log gains `+ 1 from NacreKeychain`, and [`application.keychain`](../api/keychain.md) can be used in JS.

For a package that needs a usage description (such as `@nacrejs/local-authentication` for Face ID), if it's installed but that line isn't in `nacre.config.json`, generation stops and tells you what's missing, without touching any files:

```
nacre: @nacrejs/local-authentication needs NSFaceIDUsageDescription in Info.plist: a sentence shown to the user explaining why the app needs this permission. Put it in infoPlist in nacre.config.json
```

**Whichever packages are installed, the generated project embeds their frameworks; packages that aren't installed aren't in the output.** When it isn't installed, the `application.keychain` property doesn't exist, and type checking reports it too, so you never end up with "fine while writing, unusable at runtime".

Only packages you write into your own `package.json` count. A library that depends on a capability package doesn't quietly make your app embed another framework; if you want it, install it yourself.

## `ios/` is generated and can be deleted at any time

The whole `ios/` directory is generated by `nacre` from the host shell in `@nacrejs/ios`. **Editing it by hand is pointless**: the next generation overwrites it.

```bash
rm -rf ios && npm start
```

**Effect**: the terminal shows `Generating ios/ (not generated yet)`, `ios/` reappears, and it builds and runs as usual.

So it doesn't go into version control. The `.gitignore` that `nacre create` writes already has the line `ios/`.

## Installing on a real device

`nacre run` runs only in the simulator. Installing on a real device needs signing, so use Xcode:

1. After one `npm start`, or after `npx nacre generate`, `ios/MyApp.xcodeproj` is there
2. Open it in Xcode and choose your developer account under Signing & Capabilities
3. Choose the device and run

After changing the JS, run `npx nacre generate` first to copy the new JS into `ios/`, then run from Xcode.

> **Note:** `ENABLE_DEBUG_DYLIB` is turned off in the generated project. Don't turn it on; linking fails if you do.

To publish on the App Store, there are two more things.

**Include the third-party notices.** `Nacre.framework` has third-party libraries compiled in, and by embedding it your app distributes that code too. Their licenses require including notices when distributing; the full text is in `node_modules/@nacrejs/ios/THIRD-PARTY-NOTICES.md`. The usual approach is to put an "Acknowledgements" or "Open source licenses" screen in the app that displays it.

**Privacy manifest.** The App Store requires you to declare what data your app collects (`NSPrivacyTracking` and `NSPrivacyCollectedDataTypes` in `PrivacyInfo.xcprivacy`). You have to write this yourself; it would be wrong for us to fill it in for you. **The runtime's part is taken care of**: `Nacre.framework` ships with its own, declaring the system APIs it uses.

## Building your own Xcode project without the CLI

You can also drag `Nacre.xcframework` (under `node_modules/@nacrejs/ios/`) into an existing project. Each capability not in the core is a separate xcframework in its own package (such as `node_modules/@nacrejs/keychain/NacreKeychain.xcframework`); drag in and embed the ones you want. **For a capability that isn't embedded, the corresponding property doesn't exist**; for example, `'keychain' in application` is `false`.

There are also three things you **must configure yourself**; missing any of them causes problems:

| What to configure | What happens if you miss it |
| --- | --- |
| Add `-Wl,-stack_size,0x800000` to `Other Linker Flags` | On a device, the main thread runs out of stack |
| Set `ENABLE_DEBUG_DYLIB` to `NO` | The linker flag above fails outright |
| Add the JS directory (containing `main.js`) to the app bundle as a **folder reference** | The runtime can't find `main.js`, and the app is blank after launch |

In addition, the host shell must start the runtime in `AppDelegate`:

```swift
import Nacre

let runtime = NacreRuntime()
if let scripts = Bundle.main.url(forResource: "JS", withExtension: nil) {
    runtime.start(withScriptsDirectory: scripts)
}
```

The complete list is in `node_modules/@nacrejs/ios/`: `nacre-ios.json` is the machine-readable version, and the original host shell is next to it in `template/`.

## Next steps

- [CLI reference](../api/cli.md): every `nacre` command and option
- [Configuring the app](project-config.md): display name, languages, usage descriptions, icon, launch screen
- [Native modules](native-modules.md): bringing in your own or third-party native SDKs for JS to call
- [API documentation](../api/README.md): every capability the runtime provides
- [How the runtime works](../api/how-it-works.md): JS and the UI share one thread, and this holds for every API
- [`application`](../api/application.md): the app instance, scenes, and the global error outlet
