// System capabilities for cryptography: the random source for crypto.getRandomValues, and the
// operations crypto.subtle hands down (core/builtin/parts/29-subtle-crypto.js).
//
// Only the system's crypto is used: CommonCrypto for digests, HMAC, AES-CBC, AES-CTR, AES-KW and
// PBKDF2; CryptoKit for AES-GCM and HKDF (NacreCryptoKit.swift: CommonCrypto has no public AES-GCM
// or HKDF, and CryptoKit is only callable from Swift). No crypto library is compiled in.
//
// Everything the Web Crypto standard specifies (parameter checks, padding, which error comes when)
// is done in the built-in script. These functions only run one operation on the bytes they are
// given and keep nothing: the key bytes arrive with every request.

#import "NacreBridge.h"

#import <CommonCrypto/CommonCrypto.h>
#import <Security/Security.h>

#include <algorithm>

// Declaration of the Swift class (it has internal visibility and is not in the generated header).
// The name and selectors must match the @objc ones in NacreCryptoKit.swift
NS_ASSUME_NONNULL_BEGIN
@interface NacreCryptoKit : NSObject
+ (nullable NSData*)gcmSeal:(NSData*)key iv:(NSData*)iv aad:(NSData*)aad plaintext:(NSData*)plaintext;
+ (nullable NSData*)gcmOpen:(NSData*)key iv:(NSData*)iv aad:(NSData*)aad sealed:(NSData*)sealed;
+ (nullable NSData*)hkdf:(NSString*)hash
                     ikm:(NSData*)ikm
                    salt:(NSData*)salt
                    info:(NSData*)info
                  length:(NSInteger)length;
+ (nullable NSData*)ecGenerate:(NSString*)curve;
+ (nullable NSData*)ecSign:(NSString*)spec priv:(NSData*)priv data:(NSData*)data;
+ (nullable NSData*)ecVerify:(NSString*)spec pub:(NSData*)pub sig:(NSData*)sig data:(NSData*)data;
+ (nullable NSData*)ecEcdh:(NSString*)curve priv:(NSData*)priv peerPub:(NSData*)peerPub;
+ (nullable NSData*)okpEd25519Generate;
+ (nullable NSData*)okpEd25519Sign:(NSData*)seed data:(NSData*)data;
+ (nullable NSData*)okpEd25519Verify:(NSData*)pub sig:(NSData*)sig data:(NSData*)data;
+ (nullable NSData*)okpX25519Generate;
+ (nullable NSData*)okpX25519Derive:(NSData*)priv peerPub:(NSData*)peerPub;
@end
NS_ASSUME_NONNULL_END

namespace nacre_bridge {

// Random source for crypto.getRandomValues. SecRandomCopyBytes is the one Apple designates for
// cryptographic use (the header: generates cryptographically secure random bytes).
// Returns NO on failure, and the engine makes JS throw; no other random source is substituted,
// since then nobody would know something went wrong
bool FillRandom(void* bytes, size_t length) {
  if (length == 0) return true;
  if (bytes == nullptr) return false;
  return SecRandomCopyBytes(kSecRandomDefault, length, bytes) == errSecSuccess;
}

namespace {

using Bytes = std::vector<uint8_t>;

// CommonCrypto wants a non-null pointer even for zero bytes
const uint8_t* Ptr(const Bytes& bytes) {
  static const uint8_t kNothing = 0;
  return bytes.empty() ? &kNothing : bytes.data();
}

NSData* AsData(const Bytes& bytes) {
  return [NSData dataWithBytes:Ptr(bytes) length:bytes.size()];
}

bool FromData(NSData* data, Bytes* out) {
  if (data == nil) return false;
  out->assign(static_cast<const uint8_t*>(data.bytes),
              static_cast<const uint8_t*>(data.bytes) + data.length);
  return true;
}

// The digest is fed in pieces: the one-shot functions take a 32-bit length
template <typename Ctx>
bool Digest(int (*init)(Ctx*), int (*update)(Ctx*, const void*, CC_LONG),
            int (*final)(unsigned char*, Ctx*), size_t size, const Bytes& data, Bytes* out) {
  Ctx ctx;
  init(&ctx);
  const size_t kPiece = 1 << 30;
  for (size_t at = 0; at < data.size(); at += kPiece) {
    update(&ctx, data.data() + at, static_cast<CC_LONG>(std::min(kPiece, data.size() - at)));
  }
  out->resize(size);
  final(out->data(), &ctx);
  return true;
}

bool RunDigest(const std::string& hash, const Bytes& data, Bytes* out) {
  if (hash == "SHA-1") {
    return Digest<CC_SHA1_CTX>(CC_SHA1_Init, CC_SHA1_Update, CC_SHA1_Final, CC_SHA1_DIGEST_LENGTH,
                               data, out);
  }
  if (hash == "SHA-256") {
    return Digest<CC_SHA256_CTX>(CC_SHA256_Init, CC_SHA256_Update, CC_SHA256_Final,
                                 CC_SHA256_DIGEST_LENGTH, data, out);
  }
  if (hash == "SHA-384") {
    return Digest<CC_SHA512_CTX>(CC_SHA384_Init, CC_SHA384_Update, CC_SHA384_Final,
                                 CC_SHA384_DIGEST_LENGTH, data, out);
  }
  if (hash == "SHA-512") {
    return Digest<CC_SHA512_CTX>(CC_SHA512_Init, CC_SHA512_Update, CC_SHA512_Final,
                                 CC_SHA512_DIGEST_LENGTH, data, out);
  }
  return false;
}

bool HmacAlgorithm(const std::string& hash, CCHmacAlgorithm* alg, size_t* size) {
  if (hash == "SHA-1") { *alg = kCCHmacAlgSHA1; *size = CC_SHA1_DIGEST_LENGTH; return true; }
  if (hash == "SHA-256") { *alg = kCCHmacAlgSHA256; *size = CC_SHA256_DIGEST_LENGTH; return true; }
  if (hash == "SHA-384") { *alg = kCCHmacAlgSHA384; *size = CC_SHA384_DIGEST_LENGTH; return true; }
  if (hash == "SHA-512") { *alg = kCCHmacAlgSHA512; *size = CC_SHA512_DIGEST_LENGTH; return true; }
  return false;
}

bool RunHmac(const std::string& hash, const Bytes& key, const Bytes& data, Bytes* out) {
  CCHmacAlgorithm alg;
  size_t size;
  if (!HmacAlgorithm(hash, &alg, &size)) return false;
  out->resize(size);
  CCHmac(alg, Ptr(key), key.size(), Ptr(data), data.size(), out->data());
  return true;
}

// AES-CBC without padding: the built-in script adds and checks PKCS#7 itself, because
// CommonCrypto's PKCS#7 removal does not reject every malformed padding
bool RunCbc(CCOperation operation, const Bytes& key, const Bytes& iv, const Bytes& data, Bytes* out) {
  if (iv.size() != kCCBlockSizeAES128 || data.size() % kCCBlockSizeAES128 != 0) return false;
  out->resize(data.size());
  size_t moved = 0;
  const CCCryptorStatus status =
      CCCrypt(operation, kCCAlgorithmAES, 0, Ptr(key), key.size(), iv.data(), Ptr(data),
              data.size(), out->empty() ? nullptr : out->data(), out->size(), &moved);
  if (status != kCCSuccess) return false;
  out->resize(moved);
  return true;
}

// AES-CTR with a big-endian 128-bit counter block. CommonCrypto counts with the low 64 bits only;
// the built-in script cuts the data so that they never wrap within one call
bool RunCtr(const Bytes& key, const Bytes& counter, const Bytes& data, Bytes* out) {
  if (counter.size() != kCCBlockSizeAES128) return false;
  CCCryptorRef cryptor = nullptr;
  if (CCCryptorCreateWithMode(kCCEncrypt, kCCModeCTR, kCCAlgorithmAES, ccNoPadding,
                              counter.data(), Ptr(key), key.size(), nullptr, 0, 0,
                              kCCModeOptionCTR_BE, &cryptor) != kCCSuccess) {
    return false;
  }
  out->resize(data.size());
  size_t moved = 0;
  CCCryptorStatus status = CCCryptorUpdate(cryptor, Ptr(data), data.size(),
                                           out->empty() ? nullptr : out->data(), out->size(),
                                           &moved);
  size_t total = moved;
  if (status == kCCSuccess) {
    status = CCCryptorFinal(cryptor, out->empty() ? nullptr : out->data() + total,
                            out->size() - total, &moved);
    total += moved;
  }
  CCCryptorRelease(cryptor);
  if (status != kCCSuccess || total != data.size()) return false;
  return true;
}

// AES-KW (RFC 3394) with its default IV. Unwrapping fails when the integrity check fails
bool RunKeyWrap(bool wrap, const Bytes& kek, const Bytes& data, Bytes* out) {
  if (wrap) {
    size_t size = CCSymmetricWrappedSize(kCCWRAPAES, data.size());
    out->resize(size);
    if (CCSymmetricKeyWrap(kCCWRAPAES, CCrfc3394_iv, CCrfc3394_ivLen, Ptr(kek), kek.size(),
                           Ptr(data), data.size(), out->data(), &size) != kCCSuccess) {
      return false;
    }
    if (size != data.size() + 8) return false;
    out->resize(size);
    return true;
  }
  if (data.size() < 24 || data.size() % 8 != 0) return false;
  size_t size = CCSymmetricUnwrappedSize(kCCWRAPAES, data.size());
  out->resize(size);
  if (CCSymmetricKeyUnwrap(kCCWRAPAES, CCrfc3394_iv, CCrfc3394_ivLen, Ptr(kek), kek.size(),
                           Ptr(data), data.size(), out->data(), &size) != kCCSuccess) {
    return false;
  }
  if (size != data.size() - 8) return false;
  out->resize(size);
  return true;
}

bool RunPbkdf2(const std::string& hash, uint32_t iterations, uint32_t length,
               const Bytes& password, const Bytes& salt, Bytes* out) {
  CCPseudoRandomAlgorithm prf;
  if (hash == "SHA-1") prf = kCCPRFHmacAlgSHA1;
  else if (hash == "SHA-256") prf = kCCPRFHmacAlgSHA256;
  else if (hash == "SHA-384") prf = kCCPRFHmacAlgSHA384;
  else if (hash == "SHA-512") prf = kCCPRFHmacAlgSHA512;
  else return false;
  if (iterations == 0 || length == 0) return false;
  out->resize(length);
  return CCKeyDerivationPBKDF(kCCPBKDF2, reinterpret_cast<const char*>(Ptr(password)),
                              password.size(), Ptr(salt), salt.size(), prf, iterations,
                              out->data(), out->size()) == kCCSuccess;
}

// RSA AlgorithmIdentifier: rsaEncryption (1.2.840.113549.1.1.1) + NULL
const uint8_t kRsaAlgId[] = {
  0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
};

void AppendDerTlv(uint8_t tag, const uint8_t* data, size_t len, bool leadingZero, Bytes* out) {
  out->push_back(tag);
  const size_t total = len + (leadingZero ? 1 : 0);
  if (total < 128) {
    out->push_back(static_cast<uint8_t>(total));
  } else {
    uint8_t buf[4];
    size_t n = 0;
    size_t t = total;
    while (t > 0) { buf[n++] = static_cast<uint8_t>(t & 0xff); t >>= 8; }
    out->push_back(static_cast<uint8_t>(0x80 | n));
    while (n > 0) out->push_back(buf[--n]);
  }
  if (leadingZero) out->push_back(0x00);
  out->insert(out->end(), data, data + len);
}

bool ReadDerTlv(const uint8_t* src, size_t end, size_t* pos, uint8_t tag,
                const uint8_t** val, size_t* len) {
  if (*pos >= end || src[*pos] != tag) return false;
  (*pos)++;
  if (*pos >= end) return false;
  uint8_t first = src[(*pos)++];
  size_t l = 0;
  if ((first & 0x80) == 0) {
    l = first;
  } else {
    size_t n = first & 0x7f;
    if (n == 0 || n > 4 || *pos + n > end) return false;
    for (size_t i = 0; i < n; i++) l = (l << 8) | src[(*pos)++];
  }
  if (*pos + l > end) return false;
  *val = src + *pos;
  *len = l;
  *pos += l;
  return true;
}

Bytes WrapRsaSpki(const Bytes& pkcs1) {
  Bytes inner(std::begin(kRsaAlgId), std::end(kRsaAlgId));
  AppendDerTlv(0x03, pkcs1.data(), pkcs1.size(), true, &inner);
  Bytes spki;
  AppendDerTlv(0x30, inner.data(), inner.size(), false, &spki);
  return spki;
}

Bytes WrapRsaPkcs8(const Bytes& pkcs1) {
  static const uint8_t kVer[] = {0x02, 0x01, 0x00};
  Bytes inner(std::begin(kVer), std::end(kVer));
  inner.insert(inner.end(), std::begin(kRsaAlgId), std::end(kRsaAlgId));
  AppendDerTlv(0x04, pkcs1.data(), pkcs1.size(), false, &inner);
  Bytes pkcs8;
  AppendDerTlv(0x30, inner.data(), inner.size(), false, &pkcs8);
  return pkcs8;
}

bool UnwrapRsaDer(const Bytes& der, bool isPublic, Bytes* pkcs1) {
  size_t pos = 0;
  const uint8_t* seq = nullptr;
  size_t seqLen = 0;
  if (!ReadDerTlv(der.data(), der.size(), &pos, 0x30, &seq, &seqLen) || pos != der.size()) {
    return false;
  }
  size_t innerPos = 0;
  if (!isPublic) {
    const uint8_t* ver = nullptr;
    size_t verLen = 0;
    if (!ReadDerTlv(seq, seqLen, &innerPos, 0x02, &ver, &verLen) || verLen != 1 || ver[0] != 0) {
      return false;
    }
  }
  const uint8_t* alg = nullptr;
  size_t algLen = 0;
  if (!ReadDerTlv(seq, seqLen, &innerPos, 0x30, &alg, &algLen)) return false;
  const uint8_t* body = nullptr;
  size_t bodyLen = 0;
  if (!ReadDerTlv(seq, seqLen, &innerPos, isPublic ? 0x03 : 0x04, &body, &bodyLen) ||
      innerPos != seqLen) {
    return false;
  }
  if (isPublic) {
    if (bodyLen < 2 || body[0] != 0x00) return false;
    pkcs1->assign(body + 1, body + bodyLen);
  } else {
    pkcs1->assign(body, body + bodyLen);
  }
  return true;
}

bool RunRsaGenerate(uint32_t bits, Bytes* out) {
  if (bits < 512) return false;
  NSDictionary* attrs = @{
    (__bridge id)kSecAttrKeyType: (__bridge id)kSecAttrKeyTypeRSA,
    (__bridge id)kSecAttrKeySizeInBits: @(bits),
  };
  CFErrorRef err = nullptr;
  SecKeyRef priv = SecKeyCreateRandomKey((__bridge CFDictionaryRef)attrs, &err);
  if (err != nullptr) CFRelease(err);
  if (priv == nullptr) return false;
  SecKeyRef pub = SecKeyCopyPublicKey(priv);
  if (pub == nullptr) { CFRelease(priv); return false; }
  NSData* pubData = CFBridgingRelease(SecKeyCopyExternalRepresentation(pub, &err));
  if (err != nullptr) { CFRelease(err); err = nullptr; }
  NSData* privData = CFBridgingRelease(SecKeyCopyExternalRepresentation(priv, &err));
  if (err != nullptr) CFRelease(err);
  CFRelease(pub);
  CFRelease(priv);
  if (pubData == nil || privData == nil) return false;
  Bytes pubPkcs1(static_cast<const uint8_t*>(pubData.bytes),
                 static_cast<const uint8_t*>(pubData.bytes) + pubData.length);
  Bytes privPkcs1(static_cast<const uint8_t*>(privData.bytes),
                  static_cast<const uint8_t*>(privData.bytes) + privData.length);
  Bytes spki = WrapRsaSpki(pubPkcs1);
  Bytes pkcs8 = WrapRsaPkcs8(privPkcs1);
  uint32_t spkiLen = static_cast<uint32_t>(spki.size());
  out->resize(4);
  (*out)[0] = (spkiLen >> 24) & 0xff;
  (*out)[1] = (spkiLen >> 16) & 0xff;
  (*out)[2] = (spkiLen >> 8) & 0xff;
  (*out)[3] = spkiLen & 0xff;
  out->insert(out->end(), spki.begin(), spki.end());
  out->insert(out->end(), pkcs8.begin(), pkcs8.end());
  return true;
}

bool RunRsaRaw(bool isPublic, const Bytes& derKey, const Bytes& input, Bytes* out) {
  Bytes pkcs1;
  if (!UnwrapRsaDer(derKey, isPublic, &pkcs1)) return false;
  NSDictionary* attrs = @{
    (__bridge id)kSecAttrKeyType: (__bridge id)kSecAttrKeyTypeRSA,
    (__bridge id)kSecAttrKeyClass: (__bridge id)(isPublic ? kSecAttrKeyClassPublic
                                                         : kSecAttrKeyClassPrivate),
  };
  CFErrorRef err = nullptr;
  SecKeyRef key = SecKeyCreateWithData((__bridge CFDataRef)AsData(pkcs1),
                                       (__bridge CFDictionaryRef)attrs, &err);
  if (err != nullptr) { CFRelease(err); err = nullptr; }
  if (key == nullptr) return false;
  const size_t blockSize = SecKeyGetBlockSize(key);
  NSData* rawOut = isPublic
      ? CFBridgingRelease(SecKeyCreateEncryptedData(key, kSecKeyAlgorithmRSAEncryptionRaw,
                                                    (__bridge CFDataRef)AsData(input), &err))
      : CFBridgingRelease(SecKeyCreateSignature(key, kSecKeyAlgorithmRSASignatureRaw,
                                                (__bridge CFDataRef)AsData(input), &err));
  if (err != nullptr) CFRelease(err);
  CFRelease(key);
  if (rawOut == nil || rawOut.length > blockSize) return false;
  out->assign(blockSize - rawOut.length, 0);
  const auto* p = static_cast<const uint8_t*>(rawOut.bytes);
  out->insert(out->end(), p, p + rawOut.length);
  return true;
}

}  // namespace

bool CryptoOperation(const nacre::CryptoRequest& request, std::vector<uint8_t>* out) {
  @autoreleasepool {
    const std::string& op = request.op;
    const auto& in = request.inputs;
    auto has = [&](size_t n) { return in.size() == n; };
    if (op == "digest" && has(1)) return RunDigest(request.hash, in[0], out);
    if (op == "hmac" && has(2)) return RunHmac(request.hash, in[0], in[1], out);
    if (op == "aes-cbc-encrypt" && has(3)) return RunCbc(kCCEncrypt, in[0], in[1], in[2], out);
    if (op == "aes-cbc-decrypt" && has(3)) return RunCbc(kCCDecrypt, in[0], in[1], in[2], out);
    if (op == "aes-ctr" && has(3)) return RunCtr(in[0], in[1], in[2], out);
    if (op == "aes-kw-wrap" && has(2)) return RunKeyWrap(true, in[0], in[1], out);
    if (op == "aes-kw-unwrap" && has(2)) return RunKeyWrap(false, in[0], in[1], out);
    if (op == "pbkdf2" && has(2)) {
      return RunPbkdf2(request.hash, request.iterations, request.length, in[0], in[1], out);
    }
    if (op == "aes-gcm-encrypt" && has(4)) {
      return FromData([NacreCryptoKit gcmSeal:AsData(in[0]) iv:AsData(in[1]) aad:AsData(in[2])
                                    plaintext:AsData(in[3])],
                      out);
    }
    if (op == "aes-gcm-decrypt" && has(4)) {
      return FromData([NacreCryptoKit gcmOpen:AsData(in[0]) iv:AsData(in[1]) aad:AsData(in[2])
                                       sealed:AsData(in[3])],
                      out);
    }
    if (op == "hkdf" && has(3)) {
      return FromData([NacreCryptoKit hkdf:@(request.hash.c_str())
                                       ikm:AsData(in[0])
                                      salt:AsData(in[1])
                                      info:AsData(in[2])
                                    length:request.length],
                      out);
    }
    if (op == "rsa-generate" && has(0)) return RunRsaGenerate(request.iterations, out);
    if (op == "rsa-public" && has(2)) return RunRsaRaw(true, in[0], in[1], out);
    if (op == "rsa-private" && has(2)) return RunRsaRaw(false, in[0], in[1], out);
    if (op == "ec-generate" && has(0)) {
      return FromData([NacreCryptoKit ecGenerate:@(request.hash.c_str())], out);
    }
    if (op == "ec-sign" && has(2)) {
      return FromData([NacreCryptoKit ecSign:@(request.hash.c_str()) priv:AsData(in[0])
                                        data:AsData(in[1])],
                      out);
    }
    if (op == "ec-verify" && has(3)) {
      return FromData([NacreCryptoKit ecVerify:@(request.hash.c_str()) pub:AsData(in[0])
                                          sig:AsData(in[1]) data:AsData(in[2])],
                      out);
    }
    if (op == "ec-ecdh" && has(2)) {
      return FromData([NacreCryptoKit ecEcdh:@(request.hash.c_str()) priv:AsData(in[0])
                                      peerPub:AsData(in[1])],
                      out);
    }
    if (op == "okp-ed25519-generate" && has(0)) {
      return FromData([NacreCryptoKit okpEd25519Generate], out);
    }
    if (op == "okp-ed25519-sign" && has(2)) {
      return FromData([NacreCryptoKit okpEd25519Sign:AsData(in[0]) data:AsData(in[1])], out);
    }
    if (op == "okp-ed25519-verify" && has(3)) {
      return FromData([NacreCryptoKit okpEd25519Verify:AsData(in[0]) sig:AsData(in[1])
                                                  data:AsData(in[2])],
                      out);
    }
    if (op == "okp-x25519-generate" && has(0)) {
      return FromData([NacreCryptoKit okpX25519Generate], out);
    }
    if (op == "okp-x25519-derive" && has(2)) {
      return FromData([NacreCryptoKit okpX25519Derive:AsData(in[0]) peerPub:AsData(in[1])], out);
    }
    return false;
  }
}

}  // namespace nacre_bridge
