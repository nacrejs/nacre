// URL parsing and component mutation per WHATWG URL, backed by ada.
//
// Shared across iOS, macOS, and Android; ada itself is downloaded by scripts/fetch-ada.sh into
// core/Vendor/ada/.
#pragma once

#include <string>

namespace nacre {

// Parses url against an optional base. An empty base means no base: we have no location, so a
// relative URL has nothing to resolve against, and this case returns a parse failure.
//
// On success returns JSON containing:
//   href, protocol, username, password, hostname, host, port, pathname, search, hash, origin.
// Returns an empty string on failure.
std::string ParseUrlParts(const std::string& url, const std::string& base);

// Applies a WHATWG URL component setter (`href`, `protocol`, `username`, `password`, `host`,
// `hostname`, `port`, `pathname`, `search`, `hash`) to an existing canonical href.
// Returns the updated JSON parts on success, or an empty string if the mutation is invalid.
std::string SetUrlPart(const std::string& href, const std::string& part,
                       const std::string& value);

}  // namespace nacre
