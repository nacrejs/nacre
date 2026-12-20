// The script half of WebView: running code in the web page, reading a preload script's source.
//
// Split out of NacreWebView.mm (that file passed 800 lines). That file handles the view, loading,
// navigation and the message channel; this one has two functions that do not depend on page state.
#import "NacreBridge.h"
#import <WebKit/WebKit.h>

namespace nacre_bridge {

// Turn an execution result handed back by the system into something JSON can hold.
//   NSDate      the form JSON.stringify(new Date()) gives (ISO 8601, with milliseconds)
//   NaN, ±inf   null. JSON has neither; left alone, NSJSONSerialization throws
static id JSONSafeResult(id value) {
  if (value == nil || value == NSNull.null || [value isKindOfClass:NSString.class]) {
    return value;
  }
  if ([value isKindOfClass:NSNumber.class]) {
    // This number is an execution result the system brought back from the web page, not an argument
    // JS passed to native
    NSNumber* number = (NSNumber*)value;
    return isfinite(number.doubleValue) ? number : NSNull.null;
  }
  if ([value isKindOfClass:NSDate.class]) {
    static NSISO8601DateFormatter* formatter;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
      formatter = [NSISO8601DateFormatter new];
      formatter.formatOptions =
          NSISO8601DateFormatWithInternetDateTime | NSISO8601DateFormatWithFractionalSeconds;
    });
    return [formatter stringFromDate:value];
  }
  if ([value isKindOfClass:NSArray.class]) {
    NSMutableArray* out = [NSMutableArray arrayWithCapacity:[value count]];
    for (id item in (NSArray*)value) [out addObject:JSONSafeResult(item) ?: NSNull.null];
    return out;
  }
  if ([value isKindOfClass:NSDictionary.class]) {
    NSMutableDictionary* out = [NSMutableDictionary dictionaryWithCapacity:[value count]];
    for (id key in (NSDictionary*)value) {
      out[[key description]] = JSONSafeResult(((NSDictionary*)value)[key]) ?: NSNull.null;
    }
    return out;
  }
  return [value description];
}

// executeJavaScript(code, isExpression)
//
// Electron's semantics have two parts: the result is the value of the last expression in the code;
// if the result is a Promise, wait for it. Each of the system's two APIs covers one part, and
// neither covers both:
//
//   evaluateJavaScript:     gives the last expression's value, but reports
//                           "unsupported type" when the result is a Promise
//   callAsyncJavaScript:    waits for Promises, but the code is a function body and
//                           needs its own return
//
// Getting both would require eval in the page, and pages with a Content Security Policy block eval
// (measured). So there are two modes: when the whole code is one expression, it is wrapped as
// return (…) and goes through the latter API, waiting for Promises; when it is several statements,
// it goes through the former, taking the last value without waiting for Promises.
// Whether it is an expression is decided on the JS side by the runtime's own engine; the page takes
// no part
//
// How the result comes back also differs between the two:
//
//   expression   the page JSON.stringify's it first, and what comes back is a piece of
//                text handed to JS as is for parsing. **No dictionary in between**,
//                so the order of object members is preserved
//   statements   the system can only convert the value to ObjC objects and hand those
//                back. Objects become NSDictionary and member order is lost at that
//                step (measured on a real device: the order changed; on the simulator
//                it happened not to)
//
// Electron preserves order (V8 on both ends, using V8's own serialization format). The expression
// mode matches that; the statement mode does not.

// In expression mode, when the result cannot be brought back, the page throws an error carrying
// this marker
static NSString* const kUnsupportedResultMark = @"__nacre_unsupported_result__";
static NSString* const kUnsupportedResultMessage =
    @"executeJavaScript: the result cannot be passed back; it is a function, a DOM node, "
    @"or a Promise produced by multi-statement code";

void WebExecuteJavaScript(WKWebView* webView, NSString* code, BOOL isExpression,
                          NacreAsyncDone done) {
  void (^finish)(id, NSError*) = ^(id result, NSError* error) {
    NacreAsyncResult* r = [NacreAsyncResult new];
    if (error == nil) {
      // Wrap it, one key per mode:
      //   json    the JSON text brought back in expression mode; the JS side JSON.parse's it itself
      //   value   the value already converted by the system in statement mode
      // With no value (undefined) neither key is present, so the JS side reads undefined,
      // distinguishable from null
      if (isExpression) {
        r.json = [result isKindOfClass:NSString.class] ? @{@"json" : result} : @{};
      } else {
        id safe = JSONSafeResult(result);
        r.json = safe == nil ? @{} : @{@"value" : safe};
      }
      done(r);
      return;
    }
    r.isError = YES;
    r.errorCode = error.code;
    r.errorDomain = error.domain;
    id thrown = error.userInfo[@"WKJavaScriptExceptionMessage"];
    BOOL unsupported =
        ([error.domain isEqualToString:WKErrorDomain] &&
         error.code == WKErrorJavaScriptResultTypeIsUnsupported) ||
        ([thrown isKindOfClass:NSString.class] &&
         [thrown rangeOfString:kUnsupportedResultMark].location != NSNotFound);
    if (unsupported) {
      r.errorName = @"TypeError";
      r.errorMessage = kUnsupportedResultMessage;
    } else if ([thrown isKindOfClass:NSString.class]) {
      // Thrown inside the page. The original text looks like "Error: boom", with the class name
      // already in it
      r.errorName = @"Error";
      r.errorMessage = thrown;
    } else {
      r.errorName = @"Error";
      r.errorMessage = error.localizedDescription ?: @"executeJavaScript failed";
    }
    done(r);
  };
  if (isExpression) {
    // The newline after the code keeps the closing parenthesis from being commented out when the
    // code ends with a line comment (// …).
    // JSON.stringify quietly gives undefined for functions and "{}" for DOM nodes, so those two are
    // detected and thrown here rather than handing the caller a wrong value that looks normal
    NSString* body = [NSString stringWithFormat:
        @"const __nacreResult = await (%@\n);"
        @"if (__nacreResult === undefined) return undefined;"
        @"if (typeof __nacreResult === 'function' || typeof __nacreResult === 'symbol' ||"
        @"    (typeof Node === 'function' && __nacreResult instanceof Node)) {"
        @"  throw new Error('%@');"
        @"}"
        @"return JSON.stringify(__nacreResult);",
        code, kUnsupportedResultMark];
    [webView callAsyncJavaScript:body
                       arguments:nil
                         inFrame:nil
                  inContentWorld:WKContentWorld.pageWorld
               completionHandler:finish];
  } else {
    [webView evaluateJavaScript:code completionHandler:finish];
  }
}

}  // namespace nacre_bridge
