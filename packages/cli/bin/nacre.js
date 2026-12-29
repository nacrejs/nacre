#!/usr/bin/env node
// @nacrejs/cli: the nacre command.
//
//   nacre create <dir> --platform ios|android|macos   a new project, ready to run
//   nacre generate [dir]                               generate ios/, android/, or macos/ from nacre.config.json
//   nacre run [dir]                                    build, run the app, show the log
//   nacre doctor [dir]                                 check this computer has what building needs
//
// **One platform per project**: platform in nacre.config.json, "ios", "android", or "macos", decides what is
// generated and where it runs.
//
// **This package contains only the command and the starter files of nacre create, nothing that goes
// into the native project.** The runtime, the host shell and the manifest are in the platform
// package the project installs itself (found the Node way, walking up from the project directory to
// node_modules/@nacrejs/<platform>), and the command looks there. That way the command belongs to no
// platform, and each platform's files travel with the platform package, at the same version as the
// runtime. Each platform's generation lives in its own file under lib/.
//
// This file only reads the command line and hands off; errors anywhere are thrown as CliError and
// printed here, as "nacre: <message>", exit code 1.
'use strict';

const path = require('path');
const { CLI_VERSION, CliError, fail, readConfig } = require('../lib/common.js');

const RUNTIME_OPTIONS = [
  ['--runtime=framework|source', 'framework: use the prebuilt runtime in @nacrejs/<platform> (the default);'],
  ['', 'source: reference the runtime source in the Nacre repository, for working on Nacre'],
  ['--runtime-path=<dir>', 'where the runtime source is with --runtime=source'],
];

const COMMANDS = {
  create: {
    usage: 'nacre create <dir> [options]',
    about: 'Creates a Nacre project in <dir> (. for the current directory, which must be empty), then runs npm install in it.',
    options: [
      ['--platform <ios|android|macos>', 'the platform of the app; asked when left out in a terminal'],
      ['--name <name>', 'the app name (default: from the directory name)'],
      ['--id <id>', 'the bundle ID (iOS/macOS) or application ID (Android) (default: com.example.<name>)'],
      ['--no-install', 'only write the files, don\'t run npm install'],
    ],
    values: ['--platform', '--name', '--id'],
    flags: ['--no-install'],
    positional: 'dir',
  },
  generate: {
    usage: 'nacre generate [dir] [options]',
    about: 'Generates ios/, android/, or macos/ in the project (default: the current directory) from nacre.config.json, ' +
           'and copies the JS entry and assets/ into it. The directory can be deleted and generated again any time.',
    options: [['--no-xcodegen', 'iOS/macOS: only write project.yml, don\'t run XcodeGen'], ...RUNTIME_OPTIONS],
    values: ['--runtime', '--runtime-path'],
    flags: ['--no-xcodegen'],
    positional: 'dir',
  },
  run: {
    usage: 'nacre run [dir] [options]',
    about: 'Builds the app (Debug) and runs it in the iOS simulator, or on an Android emulator or phone, with ' +
           'its log in this terminal (Ctrl+C to stop). Generates the native project first when it is missing ' +
           'or out of date; otherwise only copies the JS entry.',
    options: [['--target <id>', 'iOS: a simulator name or UDID; Android: an adb serial or an AVD name']],
    values: ['--target'],
    flags: [],
    positional: 'dir',
  },
  doctor: {
    usage: 'nacre doctor [dir] [options]',
    about: 'Checks that this computer has what building and running the project needs, and says how to get ' +
           'what is missing. With no project in the directory, checks for both platforms.',
    options: [['--runtime=framework|source', 'also check what --runtime=source needs (the NDK on Android)']],
    values: ['--runtime'],
    flags: [],
    positional: 'dir',
  },
};

function table(rows) {
  const width = Math.max(...rows.map(([left]) => left.length)) + 2;
  return rows.map(([left, right]) => '  ' + left.padEnd(width) + right).join('\n');
}

function help(all) {
  const lines = [
    'Usage: nacre <command> [options]',
    '',
    'Commands:',
    table([
      ['create <dir>', 'Create a new project'],
      ['generate [dir]', 'Generate the native project (ios/ or android/) from nacre.config.json'],
      ['run [dir]', 'Build and run the app in a simulator or emulator, with its log here'],
      ['doctor [dir]', 'Check that this computer has what building and running needs'],
    ]),
    '',
    'Get started:',
    '  nacre create my-app --platform ios',
    '  cd my-app && npm start',
    '',
    'nacre <command> --help shows the options of a command. nacre --version shows the version.',
  ];
  if (all) {
    lines.push('', 'Options for working on Nacre itself (nacre generate):', table(RUNTIME_OPTIONS));
  }
  return lines.join('\n');
}

function commandHelp(name) {
  const command = COMMANDS[name];
  return ['Usage: ' + command.usage, '', command.about, '', 'Options:', table(command.options)].join('\n');
}

// Options of one command: --name value, --name=value, and flags. Returns { positionals, values, flags }
function parse(name, args) {
  const command = COMMANDS[name];
  const values = {};
  const flags = new Set();
  const positionals = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('-') || arg === '-') {
      positionals.push(arg);
      continue;
    }
    const at = arg.indexOf('=');
    const key = at === -1 ? arg : arg.slice(0, at);
    if (command.values.includes(key)) {
      if (at !== -1) {
        values[key] = arg.slice(at + 1);
      } else if (i + 1 < args.length && !args[i + 1].startsWith('--')) {
        values[key] = args[++i];
      } else {
        fail(key + ' needs a value');
      }
    } else if (command.flags.includes(arg)) {
      flags.add(arg);
    } else {
      fail('unknown option ' + arg + '. nacre ' + name + ' --help lists the options');
    }
  }
  if (positionals.length > 1) {
    fail('nacre ' + name + ' takes one ' + command.positional + '; got ' + positionals.map((p) => JSON.stringify(p)).join(' '));
  }
  return { positional: positionals[0], values, flags };
}

function readRuntimeOption(values) {
  const runtime = values['--runtime'] === undefined ? 'framework' : values['--runtime'];
  if (runtime !== 'framework' && runtime !== 'source') fail('--runtime must be "framework" or "source"');
  return { runtime, runtimePath: values['--runtime-path'] || null };
}

async function main(argv) {
  const [name, ...rest] = argv;
  if (name === undefined) {
    console.error(help(false));
    return 1;
  }
  if (name === '--help' || name === '-h') {
    console.log(help(rest.includes('--all')));
    return 0;
  }
  if (name === '--version' || name === '-v') {
    console.log(CLI_VERSION);
    return 0;
  }
  if (!Object.hasOwn(COMMANDS, name)) {
    fail('unknown command ' + JSON.stringify(name) + '. nacre --help lists the commands');
  }
  if (rest.includes('--help') || rest.includes('-h')) {
    console.log(commandHelp(name));
    return 0;
  }
  const { positional, values, flags } = parse(name, rest);

  if (name === 'create') {
    if (positional === undefined) fail('create needs a directory: ' + COMMANDS.create.usage);
    return require('../lib/create.js').create(positional, {
      platform: values['--platform'], name: values['--name'], id: values['--id'], install: !flags.has('--no-install'),
    });
  }
  const projectDir = path.resolve(positional || '.');
  if (name === 'doctor') {
    return require('../lib/doctor.js').doctor(projectDir, readRuntimeOption(values));
  }
  const config = readConfig(projectDir);
  if (name === 'generate') {
    const options = { ...readRuntimeOption(values), xcodegen: !flags.has('--no-xcodegen'), next: true };
    require('../lib/' + config.platform + '.js').generate(projectDir, config, options);
    return 0;
  }
  const runner = config.platform === 'ios'
    ? '../lib/ios-run.js'
    : config.platform === 'macos'
      ? '../lib/macos-run.js'
      : '../lib/android-run.js';
  return require(runner).run(projectDir, config, { target: values['--target'] });
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code || 0;
  },
  (err) => {
    if (!(err instanceof CliError)) throw err;
    console.error('nacre: ' + err.message);
    process.exitCode = 1;
  },
);
