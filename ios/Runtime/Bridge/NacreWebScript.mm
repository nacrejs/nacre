// JavaScript evaluation helper for native WKWebView.
#import "NacreBridge.h"
#import <WebKit/WebKit.h>

#include <cmath>

namespace nacre_bridge {

// Turn a native WebKit evaluation result into JSON-safe values.
static id JSONSafeResult(id value) {
  if (value == nil || value == NSNull.null || [value isKindOfClass:NSString.class]) {
    return value;
  }
  if ([value isKindOfClass:NSNumber.class]) {
    NSNumber* number = (NSNumber*)value;
    return std::isfinite(number.doubleValue) ? number : NSNull.null;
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

void WebEvaluateJavaScript(WKWebView* webView, NSString* code, NacreAsyncDone done) {
  [webView evaluateJavaScript:code
            completionHandler:^(id result, NSError* error) {
              NacreAsyncResult* r = [NacreAsyncResult new];
              if (error == nil) {
                id safe = JSONSafeResult(result);
                r.json = safe == nil ? @{} : @{@"value" : safe};
              } else {
                r.isError = YES;
                BOOL isJSException =
                    [error.domain isEqualToString:WKErrorDomain] &&
                    (error.code == WKErrorJavaScriptExceptionOccurred ||
                     error.code == WKErrorJavaScriptResultTypeIsUnsupported);
                r.errorName = isJSException ? @"Error" : @"OperationError";
                NSString* exc = error.userInfo[@"WKJavaScriptExceptionMessage"];
                r.errorMessage = [exc isKindOfClass:NSString.class]
                                     ? exc
                                     : (error.localizedDescription ?: @"evaluateJavaScript failed");
                r.errorCode = error.code;
                r.errorDomain = error.domain;
              }
              done(r);
            }];
}

}  // namespace nacre_bridge
