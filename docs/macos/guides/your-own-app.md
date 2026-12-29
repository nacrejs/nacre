# 建一个自己的 App

从零建一个用 Nacre 的 macOS App：一条命令建项目，一条命令在 Mac 上编译并打开窗口。命令选项见 [CLI 参考](../api/cli.md)。

## 需要什么

| | |
| --- | --- |
| Mac | Apple Silicon（arm64），macOS 14 或更新 |
| Xcode | 26 或更新 |
| [XcodeGen](https://github.com/yonaskolb/XcodeGen) | `brew install xcodegen`。Nacre 生成工程描述，再由它转成 Xcode 工程 |
| Node | 20 或更新 |

缺了哪样，`npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor` 会逐项列出来。

## 1. 建项目

因为包发布在 GitHub Releases 而非 npm，这里传 `--no-install` 先生成项目骨架，再从 Release 安装三个 `.tgz` 包：

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform macos --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-macos-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

**效果**：建出 `my-app/` 目录并装好依赖，`nacre create` 写好文件后会提示下一步：

```
Next:
  cd my-app && npm start

npm start runs nacre run: it builds the app, runs it in a macOS app window and shows its log here.
Edit main.js and run it again.
```

`my-app/main.js` 是 App 的入口代码：

```js
/// <reference types="@nacrejs/types/macos" />

application.addEventListener('applicationdidfinishlaunching', () => {
  const window = new NSWindow(
    new CGRect(0, 0, 640, 420),
    { styleMask: ['titled', 'closable', 'miniaturizable', 'resizable'], backing: 'buffered', defer: false }
  );
  window.title = application.info.name || 'Nacre';
  window.backgroundColor = NSColor.windowBackgroundColor;
  // …
  window.center();
  window.makeKeyAndOrderFront(null);
});
```

`applicationdidfinishlaunching` 是 AppKit 完成启动时的入口事件，窗口和界面在这里构建。详见 [`application`](../api/application.md)。

## 2. 跑起来

```bash
npm start
```

**效果**：首次运行会生成 `macos/` 并编译打包成 `.app`，随后直接拉起窗口并在终端实时输出 JS 日志。之后只要改了 `main.js`，再跑一次 `npm start` 会跳过工程生成，仅更新 JS 并重新编译启动。

## 3. 使用打包工具和 TypeScript

如果项目包含多个文件、TypeScript 或 React，把 `nacre.config.json` 的 `entry` 指向打包产物（例如 `"dist/main.js"`），再用 esbuild 打成一个脚本：

```bash
esbuild src/main.ts --bundle --format=iife --platform=neutral --charset=utf8 --outfile=dist/main.js
npm run check
npx nacre run
```

运行 [示例](https://github.com/nacrejs/nacre/tree/main/examples) 里的 `typescript/macos` 或 `react/macos` 可以看到完整工程配置。
