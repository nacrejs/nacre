# React

React draws the native views directly. There is no DOM and no web view. `src/reconciler.js` is a
small renderer built on [`react-reconciler`](https://www.npmjs.com/package/react-reconciler), about
200 lines. React works out what changed. The renderer turns those changes into calls on native
objects: `new UILabel()` or `new TextView()`, property setters, adding and removing child views,
`addEventListener`. The demo in `src/App.jsx` is plain React: `useState`, `useEffect`, keys and a
controlled text field.

The same demo runs on both platforms:

- a counter;
- a list where you can add rows at the top or bottom and remove any row;
- a controlled text field, mirrored in a label below it;
- a component that starts a timer when it mounts and clears it when it unmounts, with a button
  that mounts and unmounts it. Both events are logged.

## Run it

```bash
cd ios        # or: cd android
npm install
npm start     # npm run build, then nacre run
```

`npm run build` bundles `src/` into `dist/main.js`. `nacre.config.json` points the app at that file
(`"entry": "dist/main.js"`). `npm run check` type-checks the JSX against the native classes.

## The files

| File | What it is |
| --- | --- |
| `src/main.jsx` | The entry. When a window (iOS) or an activity (Android) appears, it builds a scrolling page, renders `<App />` into it, and unmounts when the window or activity goes away |
| `src/reconciler.js` | The renderer: the host components and how React's changes become native calls |
| `src/App.jsx` | The demo |
| `src/host-components.d.ts` | The JSX types of the host components, made from the native classes' own types |

## Host components

A lowercase tag is a native class, and its props are that class's properties:

| iOS | Android |
| --- | --- |
| `<ui-view>`, `<ui-stack-view>`, `<ui-label>`, `<ui-button>`, `<ui-text-field>` | `<linear-layout>`, `<text-view>`, `<edit-text>` |

- **The tag is the class name in kebab-case (matching Web Components in React)**: `<ui-label>` is a `UILabel`. Shorter
  names such as `view`, `text`, `label`, `button` and `input` are already HTML and SVG elements in
  React's JSX types, so their props would mix with HTML's.
- **A prop is the native property of the same name**: `numberOfLines`, `backgroundColor`,
  `textSize`. When a prop goes away, the property goes back to the value it had before the
  renderer first set it.
- **`onXxx` listens for the event `xxx`** with `addEventListener`: `onClick` listens for `click`
  and `onInput` for `input`. `event.target` is the native view.
- **`ref` is the native view itself**, so a property that is not a prop is one line away:
  `ref={(v) => { if (v) v.layer.cornerRadius = 12; }}`.
- **Raw text only goes inside `<ui-label>` or `<text-view>`.** Text anywhere else, or a view inside
  one of them, throws an `Error` that names the tags.
- On iOS, `<ui-button title="…">` sets the button's title for the normal state. A `<ui-stack-view>`
  lays out its children as arranged subviews. Any other view adds them as plain subviews, which
  you position with Auto Layout.
- On Android, `layout={{ width, height, weight, margin }}` says how a view sits in its parent
  `LinearLayout`, in dp. Android's `Button` widget is not part of Nacre, so the demo's buttons are
  `<text-view>`s with a click listener and a ripple background.
- `<ui-text-field text={…}>` and `<edit-text text={…}>` are controlled. The renderer writes `text`
  only when it differs from what the field shows, so typing never moves the caret.

To add a host component, add a line to `HOST` in `reconciler.js` and its props to
`host-components.d.ts`.

## Bundling

Nacre runs one JavaScript file. React and this example are ES modules and JSX spread over several
files, so they are bundled into one. The `build` script uses esbuild:

```bash
esbuild src/main.jsx --bundle --format=iife --platform=neutral --charset=utf8 --jsx=automatic \
  --define:process.env.NODE_ENV=\"development\" --outfile=dist/main.js
```

| Flag | Why |
| --- | --- |
| `--bundle` | Nacre has no module loader. React, `react-reconciler`, `scheduler` and the app all go into one file |
| `--format=iife` | Nacre runs the file as a classic script. An `import` or `export` left in the output is a syntax error |
| `--platform=neutral` | Nacre is neither a browser nor Node.js. The bundler must not inject Node shims such as `process` and `Buffer`, which the runtime does not have |
| `--charset=utf8` | Keeps non-ASCII text as it is instead of `\u` escapes. Error line numbers point into the bundle, so the bundle has to stay readable |
| `--jsx=automatic` | JSX compiles to calls into `react/jsx-runtime`, so files do not need `import React`. It matches `"jsx": "react-jsx"` in `tsconfig.json` |
| `--define:process.env.NODE_ENV=…` | React picks its development or production build by reading `process.env.NODE_ENV`. Nacre has no `process`, so the bundler must replace it. `"development"` keeps React's warnings. Use `"production"` for a release |
| No `--minify` | Error line numbers point into the bundle, and minified code makes them impossible to follow |

The bundle is about 860 KB in development and about 510 KB in production, without minifying.

Another bundler works too, as long as its output meets the same conditions.

- **Vite**: use library mode with `build.lib: { entry: 'src/main.jsx', formats: ['iife'], name: 'app', fileName: () => 'main.js' }`
  and `build.minify: false`. Add `define: { 'process.env.NODE_ENV': JSON.stringify('development') }`:
  in library mode Vite does not replace `process.env` on its own.
- **Rollup**: use `output.format: 'iife'`, with four plugins:
  - `@rollup/plugin-replace` for `process.env.NODE_ENV`;
  - `@rollup/plugin-node-resolve` to find packages in `node_modules`;
  - `@rollup/plugin-commonjs`, because React's packages are CommonJS;
  - `@rollup/plugin-babel` with `@babel/preset-react` and `runtime: 'automatic'`, for the JSX.

Without the `process.env.NODE_ENV` replacement, the bundle builds but stops at start-up with
`ReferenceError: process is not defined`.

An error thrown while rendering that no error boundary catches is printed with `console.error`, so it
shows in the app's log.
