#include "UrlParts.h"

#include <string_view>

#include "ada.h"

namespace nacre {
namespace {

// A JSON string literal. The parts ada returns are already percent-encoded ASCII or valid UTF-8
// (host names converted to punycode); only quotes, backslashes and control characters need
// escaping
void AppendJsonString(std::string_view s, std::string* out) {
  static const char kHex[] = "0123456789abcdef";
  out->push_back('"');
  for (unsigned char c : s) {
    switch (c) {
      case '"': out->append("\\\""); break;
      case '\\': out->append("\\\\"); break;
      case '\n': out->append("\\n"); break;
      case '\r': out->append("\\r"); break;
      case '\t': out->append("\\t"); break;
      default:
        if (c < 0x20) {
          out->append("\\u00");
          out->push_back(kHex[c >> 4]);
          out->push_back(kHex[c & 0xF]);
        } else {
          out->push_back(static_cast<char>(c));
        }
    }
  }
  out->push_back('"');
}

void AppendField(const char* name, std::string_view value, std::string* out) {
  if (out->size() > 1) out->push_back(',');
  AppendJsonString(name, out);
  out->push_back(':');
  AppendJsonString(value, out);
}

std::string SerializeUrlParts(const ada::url_aggregator& u) {
  std::string out = "{";
  AppendField("href", u.get_href(), &out);
  AppendField("protocol", u.get_protocol(), &out);
  AppendField("username", u.get_username(), &out);
  AppendField("password", u.get_password(), &out);
  AppendField("hostname", u.get_hostname(), &out);
  AppendField("host", u.get_host(), &out);
  AppendField("port", u.get_port(), &out);
  AppendField("pathname", u.get_pathname(), &out);
  AppendField("search", u.get_search(), &out);
  AppendField("hash", u.get_hash(), &out);
  AppendField("origin", u.get_origin(), &out);
  out.push_back('}');
  return out;
}

}  // namespace

std::string ParseUrlParts(const std::string& url, const std::string& base) {
  ada::result<ada::url_aggregator> parsed = base.empty()
      ? ada::parse<ada::url_aggregator>(url)
      : [&] {
          ada::result<ada::url_aggregator> base_url = ada::parse<ada::url_aggregator>(base);
          if (!base_url) return base_url;
          const ada::url_aggregator& b = *base_url;
          return ada::parse<ada::url_aggregator>(url, &b);
        }();
  if (!parsed) return std::string();
  return SerializeUrlParts(*parsed);
}

std::string SetUrlPart(const std::string& href, const std::string& part,
                       const std::string& value) {
  ada::result<ada::url_aggregator> parsed = ada::parse<ada::url_aggregator>(href);
  if (!parsed) return std::string();
  ada::url_aggregator& u = *parsed;
  if (part == "href") {
    if (!u.set_href(value)) return std::string();
  } else if (part == "protocol") {
    if (!u.set_protocol(value)) return std::string();
  } else if (part == "username") {
    if (!u.set_username(value)) return std::string();
  } else if (part == "password") {
    if (!u.set_password(value)) return std::string();
  } else if (part == "host") {
    if (!u.set_host(value)) return std::string();
  } else if (part == "hostname") {
    if (!u.set_hostname(value)) return std::string();
  } else if (part == "port") {
    if (!u.set_port(value)) return std::string();
  } else if (part == "pathname") {
    if (!u.set_pathname(value)) return std::string();
  } else if (part == "search") {
    u.set_search(value);
  } else if (part == "hash") {
    u.set_hash(value);
  } else {
    return std::string();
  }
  return SerializeUrlParts(u);
}

}  // namespace nacre
