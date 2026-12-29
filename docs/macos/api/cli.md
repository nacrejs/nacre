# CLI 参考

`nacre`（由 `@nacrejs/cli` 提供）用于创建 macOS 项目、从 `nacre.config.json` 生成 `macos/` 原生工程、编译并启动 `.app`，以及检查本机开发环境。

| 命令 | 做什么 |
| --- | --- |
| [`nacre create <目录>`](#nacre-create) | 建一个新项目并装好依赖 |
| [`nacre run [目录]`](#nacre-run) | 编译 Debug 应用并直接运行，实时打印 JS 日志 |
| [`nacre generate [目录]`](#nacre-generate) | 从 `nacre.config.json` 生成 `macos/` |
| [`nacre doctor [目录]`](#nacre-doctor) | 检查当前电脑缺少哪些 macOS 构建工具 |

出错时所有提示均以 `nacre:` 开头，退出码为 `1`。

## `nacre create`

```
nacre create <目录> [--platform macos] [--name <名字>] [--id <包名>] [--no-install]
```

| 选项 | 含义 |
| --- | --- |
| `--platform macos` | 生成 macOS 项目 |
| `--name` | 工程和产物名称，默认由目录名推导 |
| `--id` | `bundleId`，默认 `com.example.<小写名字>` |
| `--no-install` | 仅写文件，不执行 `npm install` |

因为包发布在 GitHub Releases 而非 npm，建项目时传 `--no-install`，再从 Release 安装三个 `.tgz` 包：

```bash
npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre create my-app --platform macos --no-install
cd my-app
npm install -D \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-macos-0.2.0.tgz \
  https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-types-0.2.0.tgz
```

## `nacre run`

```
nacre run [目录]
```

运行前检查 `macos/.nacre-stamp.json`：配置、依赖或图标未变动时只更新 JS 入口；有变动时自动重新生成 `macos/`，再调用 `xcodebuild`（`platform=macOS,arch=arm64`）编译并在终端直接流式输出应用日志。

## `nacre generate`

```
nacre generate [目录] [--no-xcodegen] [--runtime=framework|source] [--runtime-path=<目录>]
```

| 选项 | 含义 |
| --- | --- |
| `--no-xcodegen` | 只写 `macos/project.yml` 和模板文件，不调用 `xcodegen` |
| `--runtime=framework\|source` | 默认 `framework`（嵌入 `@nacrejs/macos` 预编译框架）；`source` 引用源码仓 `macos/` 工程 |
| `--runtime-path=<目录>` | 指定 `--runtime=source` 时的源码目录 |

## `nacre doctor`

```
nacre doctor [目录]
```

检查 Node.js（20+）、Apple Silicon（arm64）、Xcode（26+）和 XcodeGen，以及当前项目的 `nacre.config.json`、JS 入口与 `@nacrejs/macos` 包是否齐备。在项目目录外可以直接运行 `npx -y --package=https://github.com/nacrejs/nacre/releases/download/v0.2.0/nacrejs-cli-0.2.0.tgz nacre doctor`。
