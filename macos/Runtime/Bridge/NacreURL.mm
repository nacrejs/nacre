// URL parsing. NSURLComponents + standardizedURL.

#import "NacreBridge.h"

namespace nacre_bridge {

std::string ParseURL(const std::string& text, const std::string& base) {
  NSString* input = @(text.c_str());
  NSURL* url = nil;
  if (base.empty()) {
    url = [NSURL URLWithString:input];
    if (url.scheme.length == 0) return "";
  } else {
    NSURL* baseURL = [NSURL URLWithString:@(base.c_str())];
    if (baseURL == nil || baseURL.scheme.length == 0) return "";
    url = [NSURL URLWithString:input relativeToURL:baseURL];
  }
  if (url == nil) return "";

  NSURL* absolute = url.absoluteURL ?: url;
  NSURL* standardized = absolute.standardizedURL ?: absolute;
  NSURLComponents* c = [NSURLComponents componentsWithURL:standardized
                                  resolvingAgainstBaseURL:YES];
  if (c == nil || c.scheme.length == 0) return "";

  NSString* scheme = c.scheme.lowercaseString;
  NSString* host = (c.percentEncodedHost ?: @"").lowercaseString;
  NSString* port = c.port != nil ? c.port.stringValue : @"";
  static NSDictionary<NSString*, NSString*>* defaultPorts = nil;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    defaultPorts = @{@"http" : @"80", @"https" : @"443", @"ws" : @"80",
                     @"wss" : @"443", @"ftp" : @"21"};
  });
  if (port.length > 0 && [defaultPorts[scheme] isEqualToString:port]) port = @"";

  NSString* path = c.percentEncodedPath ?: @"";
  if (path.length == 0 && host.length > 0) path = @"/";

  NSMutableString* hostPort = [host mutableCopy];
  if (port.length > 0) [hostPort appendFormat:@":%@", port];

  NSString* origin = @"null";
  if (([scheme isEqualToString:@"http"] || [scheme isEqualToString:@"https"]) &&
      host.length > 0) {
    origin = [NSString stringWithFormat:@"%@://%@", scheme, hostPort];
  }

  NSDictionary* parts = @{
    @"protocol" : [scheme stringByAppendingString:@":"],
    @"username" : c.percentEncodedUser ?: @"",
    @"password" : c.percentEncodedPassword ?: @"",
    @"hostname" : host,
    @"host" : hostPort,
    @"port" : port,
    @"pathname" : path,
    @"search" : c.percentEncodedQuery.length > 0
                    ? [@"?" stringByAppendingString:c.percentEncodedQuery]
                    : @"",
    @"hash" : c.percentEncodedFragment.length > 0
                  ? [@"#" stringByAppendingString:c.percentEncodedFragment]
                  : @"",
    @"origin" : origin,
  };
  return EncodeJSON(parts);
}

}  // namespace nacre_bridge
