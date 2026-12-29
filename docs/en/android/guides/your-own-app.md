# Building an Android app

Build an Android app that uses Nacre from scratch: one command creates the project, and one command runs it on a phone or an emulator. The commands used here are all in the [CLI reference](../api/cli.md).

## What you need

| | |
| --- | --- |
| Computer | macOS or Linux |
| Node | 20 or later |
| JDK | 17 or later. Gradle, which does the compiling, runs on it |
| Android SDK | Install platform-tools and Android SDK Platform 37 (you can install them in the SDK Manager of Android Studio, or on the command line with `sdkmanager "platform-tools" "platforms;android-37.0"`), and set the environment variable `ANDROID_HOME` to the SDK directory |
| Phone or emulator | An arm64 phone running Android 11 or later, with "USB debugging" turned on in developer options, connected to the computer with a cable; or an arm64 emulator (it runs on a Mac with Apple silicon), created in the Device Manager of Android Studio |

If anything is missing, `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor` lists it and says how to install it.

## 1. Create the project

Because packages are published on GitHub Releases rather than npm, pass `--no-install` to scaffold the project first and then install the three `.tgz` packages from the release:

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create shop --platform android --no-install
cd shop
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-android-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

**Effect**: the `shop/` directory is created and its dependencies are installed. After writing the files, `nacre create` prints the next step:

```
Next:
  cd shop && npm start

npm start runs nacre run: it builds the app, runs it in an Android emulator or phone and shows its log here.
Edit main.js and run it again.
```

`main.js` in `shop/` is all of the app's code:

```js
/// <reference types="@nacrejs/types/android" />

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  const screen = new LinearLayout(activity);
  screen.orientation = 'vertical';
  // …
  activity.setContentView(screen);
  // …
  console.log('Hello from Nacre');
});
```

`main.js` runs when the app's process starts, and there is no activity yet at that point. `activitycreate` is dispatched when the system has created an activity (an Activity, the unit of one screen of UI in Android), and the UI is built here and attached via the activity's [`setContentView()`](../api/activity.md). For details, see [`application`](../api/application.md) and [Handle activities and their lifecycle](activities.md). The other files in the project are described in [What each thing in the project is](#what-each-thing-in-the-project-is).

## 2. Run it

```bash
npm start
```

**Effect**: the first run generates `android/` and builds, which takes a few minutes: Gradle itself, Android's build plugin and the build tools are downloaded; the runtime and the libraries it depends on are in the `@nacrejs/android` package and aren't downloaded. The phone shows the launch screen, then "Hello, Nacre" and a blue button in the middle of the screen, and the terminal goes on with the app's output:

```
Running com.example.shop on 19151FDF600DRW (Pixel 6, arm64-v8a, armeabi-v7a, armeabi, API 37) (Ctrl+C to stop)
--------- beginning of main
Hello from Nacre
```

Tapping the button changes the title to "Tapped once" and adds a line `tapped 1` in the terminal. Press Ctrl+C to stop.

`npm start` runs [`nacre run`](../api/cli.md#nacre-run): it picks a device, generates `android/`, builds, and installs and launches the app. A connected phone is used; when no device is connected, it starts an emulator you have created. To choose one, see [Which device in the CLI reference](../api/cli.md#which-device).

What the terminal shows is the log the app writes under the tag `Nacre`: the output of `console.log()`, `console.warn()` and `console.error()` is all there.

## 3. Change a line and run again

Change `'Hello, Nacre'` in `main.js` to something else, press Ctrl+C, and run again:

```bash
npm start
```

**Effect**: the title on the phone changes. The first line in the terminal is `android/ is up to date`: when only the JS changed, nothing is generated; the JS is copied in, and the app is built, installed and launched again.

The JS is packed into the install package, so **every change means building and installing again**, which `npm start` does. When `nacre.config.json`, the icon or launch screen images or `assets/` changed, or a package with a native module was installed or removed, `npm start` notices and generates `android/` again.

## 4. Check the types

```bash
npm run check
```

**Effect**: no output means no problems. Change `'vertical'` to `'verticall'` and run it again, and it tells you:

```
main.js(17,24): error TS2820: Type '"verticall"' is not assignable to type 'LinearLayoutOrientation'. Did you mean '"vertical"'?
```

Type checking is the first line of defense, and many mistakes **only it can catch**: a misspelled property name isn't reported at runtime (see [Native classes](../api/native-classes.md)), so don't skip this step. Completion and errors in the editor come from the same types, which the first line of `main.js`, `/// <reference types="@nacrejs/types/android" />`, brings in. A project uses the types of one platform only: `@nacrejs/types` and `@nacrejs/types/android` can't be referenced together.

## Using Android Studio

You can also open the `android/` directory with Android Studio, pick the connected phone at the top, and click Run. Android Studio builds the same Gradle project. After changing the JS, first run `npx nacre generate` to copy the new JS into `android/`, then run it in Android Studio.

## What each thing in the project is

```
shop/
├─ package.json            dependencies and two scripts: npm start, npm run check
├─ nacre.config.json       the platform, the app's name and package name, and other configuration
├─ tsconfig.json           type-checking settings
├─ main.js                 the app's JS
├─ icon-foreground.png     foreground of the app icon
├─ icon-background.png     background of the app icon (optional)
├─ icon-monochrome.png     single-color image for the themed icon (optional)
├─ launch.png              image in the center of the launch screen (optional)
├─ assets/                 images, fonts, web pages and other resources (optional)
└─ android/                ← generated; don't edit it by hand or commit it
```

`nacre.config.json` holds the platform (`platform`), the app's name (`name`), the package name (`applicationId`, which Android uses to tell apps apart), the icon's background color and the launch screen's background color. The display name, languages and permissions go here too; see [Configuring the app](project-config.md).

In `package.json`, `@nacrejs/cli`, `@nacrejs/android` and `@nacrejs/types` have the same version number; when upgrading, replace all three Release `.tgz` packages together.

The images all go in the project root, with fixed file names and size requirements; see [Configuring the app](project-config.md). `nacre create` puts a default `icon-foreground.png` there; replace it with your own image. Without it the app still runs, and the home screen shows the system's default icon.

Files under `assets/` are packed into the install package at generation. For how to read them in JS, see [Read and write files](files.md#use-the-files-the-project-ships); fonts, images and web pages each have their own API for reading `assets/`, described on their own pages.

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

## `android/` is generated and can be deleted at any time

The whole `android/` directory is generated by `nacre` from the template in `@nacrejs/android`. **Editing it by hand is pointless**: the next generation overwrites it.

```bash
rm -rf android && npm start
```

**Effect**: the terminal shows `Generating android/ (not generated yet)`, `android/` reappears, and it builds and runs as usual.

It shouldn't go into version control. The `.gitignore` that `nacre create` writes already has the line `android/`; `android/` also has its own `.gitignore` containing `*`, so git ignores the directory in projects not created with `nacre create` too.

## Building a Release package

`nacre run` only builds the Debug version. A Release package is built with Gradle in `android/`; generate once first, so that `android/` has the latest JS:

```bash
npx nacre generate && cd android && ./gradlew assembleRelease
```

**Effect**: `android/app/build/outputs/apk/release/app-release-unsigned.apk` is built, an unsigned package. To install it on a phone or publish it, sign it first.

A Release package removes Java code that isn't used, but doesn't change class names (no obfuscation), so the stack in a crash can be read directly.

To sign, give Gradle four properties: the path of the signing certificate file (keystore), its password, the alias of the key, and the key's password. Write them in `~/.gradle/gradle.properties`, and regenerating `android/` doesn't affect them:

```
nacre.signing.storeFile=/Users/me/keys/shop.keystore
nacre.signing.storePassword=password of the keystore
nacre.signing.keyAlias=shop
nacre.signing.keyPassword=password of the key
```

You can also pass them with `-P` when building: `./gradlew assembleRelease -Pnacre.signing.storeFile=…`. When all four are given, what is built is a signed package, under `app/build/outputs/apk/release/`; when only some are given, the build stops with this error:

```
nacre: release signing needs all of nacre.signing.storeFile, nacre.signing.storePassword, nacre.signing.keyAlias, nacre.signing.keyPassword; missing nacre.signing.keyPassword
```

**Include the third-party notices.** Third-party libraries are compiled into the runtime, and the libraries it depends on are packed into your app too, so your app is also distributing this code. Their licenses require that a notice accompany distribution, and the full text is in `node_modules/@nacrejs/android/THIRD-PARTY-NOTICES.md`. The usual practice is to put an "Open source licenses" page in the app and show it there.

## Using a native module

The app's own native code and third-party native SDKs are handed to JS through native modules. Install the package that provides the native module, then run again:

```bash
npm install -D <the module's package name> && npm start
```

**Effect**: `android/` is generated again, generation prints an extra line, `Native modules: <the module's package name>`, and the module's library is added to the app's dependencies. In JS you get it from [`application.nativeModules`](../api/native-modules.md).

Only packages you write into your own `package.json` count: a library that depends on a module package doesn't quietly make your app gain a native library; if you want it, install it yourself. For how to write a module, see [Write your own native module](native-modules.md).

## Next steps

- [CLI reference](../api/cli.md): every `nacre` command and option
- [Configuring the app](project-config.md): display name, icon, launch screen, languages, permissions
- [Write your own native module](native-modules.md): bring in your own or third-party native SDKs for JS to call
- [API documentation](../api/README.md): every capability the runtime provides
- [How the runtime works](../api/how-it-works.md): JS and the UI are on the same thread
- [Handle activities and their lifecycle](activities.md): an activity comes, goes, or goes to the background
