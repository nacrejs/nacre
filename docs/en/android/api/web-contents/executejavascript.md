---
type: reference
native: "android.webkit.WebView#evaluateJavascript"
---

# `WebContents`: `executeJavaScript()` method

The **`executeJavaScript()`** method runs a piece of code in the web page and brings the result back.

## Syntax

```
executeJavaScript(code)
```

### Parameters

**`code`**

The code to run, a string. It is converted with `String()`. The code runs in the web page, so it can use the page's `document` and `window`, but none of the app's variables.

### Return value

`Promise<any>`, which fulfills with the result of the code.

The code can be written in two forms, and the result differs:

| Form | Example | Result |
| --- | --- | --- |
| A single expression | `'document.title'`, `'fetch("/api").then((r) => r.status)'`, `'await Promise.resolve(5)'` | The value of the expression. When the value is a `Promise`, it waits for it to fulfill. `await` can be written in the expression. A trailing semicolon and line comments make no difference |
| Multiple statements | `'var a = 1; a + 1'` | The value of the last statement. It **doesn't wait** for a `Promise` |

The result is brought back as JSON; see [How values are passed](../web-contents.md#how-values-are-passed) for the rules: numbers, strings, booleans, `null`, arrays, and plain objects arrive as they are, `undefined` stays `undefined`, a date becomes a string, `NaN` becomes `null`, and a `Map` becomes `{}`.

| Case | Result |
| --- | --- |
| The web page throws an exception, or the expression's `Promise` is rejected | Rejects with an `Error` whose `message` is the web page's error converted to a string, for example `throw new Error("boom")` gives `Error: boom` |
| The code has a syntax error | Rejects with an `Error` whose `message` begins with `SyntaxError` |
| The result is a function | Rejects with a `TypeError`: `executeJavaScript: the result is a function and cannot be sent back` |
| The result is a DOM node | Rejects with a `TypeError`: `executeJavaScript: the result is a DOM node and cannot be sent back` |
| The result of multiple statements is a `Promise` | Rejects with a `TypeError`: `executeJavaScript: the result of multiple statements is a Promise and is not awaited; write a single expression to wait for it` |
| The web page switched to another document before the result came out (navigation, loading another address) | Rejects with a `DOMException` whose `name` is `'AbortError'`: `executeJavaScript: the page navigated before the script finished` |
| [`close()`](close.md) was called before the result came out | Rejects with a `DOMException` whose `name` is `'AbortError'` |
| The web page's process went away before the result came out | Rejects with a `DOMException` whose `name` is `'AbortError'` |

### Exceptions

**`DOMException`**

`name` is `InvalidStateError`, thrown immediately without returning a `Promise`:

- The `WebView` hasn't been put in an activity yet: `Failed to execute 'executeJavaScript': the view is not attached to an activity`.
- The web page is already destroyed: `Failed to execute 'executeJavaScript' on 'WebContents': the web contents is destroyed`.
- The web page's process is gone: `Failed to execute 'executeJavaScript' on 'WebContents': the web page's process is gone; create a new WebView`.

## Description

- **Functions and `var` variables declared in multiple statements enter the web page's global scope.** After running `'function f() { return 9; }'`, running `'f()'` gives `9`.
- **The web page's content security policy doesn't block it.** When the web page forbids all scripts with `script-src 'none'`, an expression still runs and the `Promise` is still awaited. When the web page's policy doesn't allow `eval`, multiple statements can still run, but exceptions thrown in the web page can't be caught on this side.
- **To wait for a `Promise` in multiple statements, wrap it in an immediately invoked async function**: `'(async () => { const r = await fetch("/api"); return r.status; })()'` is one expression, so it is awaited.
- The result comes from the web page and is untrusted input; check its type and range before using it.

## Examples

### Reading content from the web page

```js
/** @param {WebContents} contents */
async function inspect(contents) {
  const title = await contents.executeJavaScript('document.title');
  const links = await contents.executeJavaScript('document.querySelectorAll("a").length');
  const sum = await contents.executeJavaScript('var a = 1; a + 1');
  console.log(title, links, sum);
}
```

**Result**: The console prints the web page's title, the number of links, and `2`.

### Waiting for a Promise in the web page

```js
/** @param {WebContents} contents */
async function waitInPage(contents) {
  const late = await contents.executeJavaScript('new Promise((r) => setTimeout(() => r("late"), 300))');
  console.log(late);
}
```

**Result**: After about 300 milliseconds, the console prints `late`.

### The web page throws an exception

```js
/** @param {WebContents} contents */
async function failInPage(contents) {
  try {
    await contents.executeJavaScript('throw new Error("boom")');
  } catch (err) {
    console.log(err.name, err.message);
  }
}
```

**Result**: The console prints `Error Error: boom`.

## Corresponding Android API

`WebView.evaluateJavascript(String, ValueCallback<String>)`. Java's callback receives a JSON string, doesn't wait for a `Promise`, and doesn't report exceptions thrown in the web page; in JS it returns a `Promise` that fulfills with the parsed value, an expression's `Promise` is awaited, and an exception in the web page becomes a rejection. The shape follows Electron's `contents.executeJavaScript(code)`.

## See also

- [How values are passed](../web-contents.md#how-values-are-passed)
- [Reading content from the web page](../../guides/web-pages.md#reading-the-content-of-a-page)
- [`send()`](send.md): send a message to the preload script
