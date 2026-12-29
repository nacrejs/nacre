// The two crypto.subtle operations CommonCrypto has no public API for: AES-GCM and HKDF. CryptoKit
// has both, and only Swift can call it, so they are in this file (called from NacreCrypto.mm).
//
// Every method returns nil when the operation fails (a wrong tag, parameters CryptoKit does not
// take); the runtime turns that into an OperationError. The built-in script has already checked
// the parameters: an AES-GCM IV of at least 12 bytes and a 128-bit tag, which is all CryptoKit's
// AES-GCM accepts.
import CryptoKit
import Foundation

@objc(NacreCryptoKit)
final class NacreCryptoKit: NSObject {
  /// AES-GCM encryption. Returns the ciphertext followed by the 16-byte tag, as Web Crypto does
  @objc static func gcmSeal(_ key: Data, iv: Data, aad: Data, plaintext: Data) -> Data? {
    do {
      let nonce = try AES.GCM.Nonce(data: iv)
      let box = try AES.GCM.seal(plaintext, using: SymmetricKey(data: key), nonce: nonce,
                                 authenticating: aad)
      return box.ciphertext + box.tag
    } catch {
      return nil
    }
  }

  /// AES-GCM decryption of the ciphertext followed by its 16-byte tag. nil when the tag is wrong
  @objc static func gcmOpen(_ key: Data, iv: Data, aad: Data, sealed: Data) -> Data? {
    guard sealed.count >= 16 else { return nil }
    do {
      let nonce = try AES.GCM.Nonce(data: iv)
      let split = sealed.count - 16
      let box = try AES.GCM.SealedBox(nonce: nonce, ciphertext: Data(sealed.prefix(split)),
                                      tag: Data(sealed.suffix(16)))
      return try AES.GCM.open(box, using: SymmetricKey(data: key), authenticating: aad)
    } catch {
      return nil
    }
  }

  /// HKDF (RFC 5869): extract with the salt, then expand with the info to length bytes
  @objc static func hkdf(_ hash: String, ikm: Data, salt: Data, info: Data, length: Int) -> Data? {
    let key = SymmetricKey(data: ikm)
    func derive<H: HashFunction>(_: H.Type) -> Data {
      HKDF<H>.deriveKey(inputKeyMaterial: key, salt: salt, info: info, outputByteCount: length)
        .withUnsafeBytes { Data($0) }
    }
    switch hash {
    case "SHA-1": return derive(Insecure.SHA1.self)
    case "SHA-256": return derive(SHA256.self)
    case "SHA-384": return derive(SHA384.self)
    case "SHA-512": return derive(SHA512.self)
    default: return nil
    }
  }

  /// Generates an EC key pair: 4-byte BE pubLen || x963Public || rawPrivateScalar
  @objc static func ecGenerate(_ curve: String) -> Data? {
    let pub: Data
    let priv: Data
    switch curve {
    case "P-256":
      let k = P256.Signing.PrivateKey()
      pub = k.publicKey.x963Representation
      priv = k.rawRepresentation
    case "P-384":
      let k = P384.Signing.PrivateKey()
      pub = k.publicKey.x963Representation
      priv = k.rawRepresentation
    case "P-521":
      let k = P521.Signing.PrivateKey()
      pub = k.publicKey.x963Representation
      priv = k.rawRepresentation
    default:
      return nil
    }
    var len = UInt32(pub.count).bigEndian
    var out = Data(bytes: &len, count: 4)
    out.append(pub)
    out.append(priv)
    return out
  }

  /// ECDSA signing returning IEEE P1363 (r || s). spec is "<curve>|<hash>"
  @objc static func ecSign(_ spec: String, priv: Data, data: Data) -> Data? {
    let parts = spec.split(separator: "|", maxSplits: 1).map(String.init)
    guard parts.count == 2 else { return nil }
    func withCurve<D: Digest>(_ digest: D) -> Data? {
      do {
        switch parts[0] {
        case "P-256": return try P256.Signing.PrivateKey(rawRepresentation: priv).signature(for: digest).rawRepresentation
        case "P-384": return try P384.Signing.PrivateKey(rawRepresentation: priv).signature(for: digest).rawRepresentation
        case "P-521": return try P521.Signing.PrivateKey(rawRepresentation: priv).signature(for: digest).rawRepresentation
        default: return nil
        }
      } catch {
        return nil
      }
    }
    switch parts[1] {
    case "SHA-1": return withCurve(Insecure.SHA1.hash(data: data))
    case "SHA-256": return withCurve(SHA256.hash(data: data))
    case "SHA-384": return withCurve(SHA384.hash(data: data))
    case "SHA-512": return withCurve(SHA512.hash(data: data))
    default: return nil
    }
  }

  /// ECDSA verification of IEEE P1363 (r || s). Returns [1] or [0]
  @objc static func ecVerify(_ spec: String, pub: Data, sig: Data, data: Data) -> Data? {
    let parts = spec.split(separator: "|", maxSplits: 1).map(String.init)
    guard parts.count == 2 else { return nil }
    func withCurve<D: Digest>(_ digest: D) -> Data? {
      switch parts[0] {
      case "P-256":
        guard let k = try? P256.Signing.PublicKey(x963Representation: pub) else { return nil }
        guard let s = try? P256.Signing.ECDSASignature(rawRepresentation: sig) else { return Data([0]) }
        return Data([k.isValidSignature(s, for: digest) ? 1 : 0])
      case "P-384":
        guard let k = try? P384.Signing.PublicKey(x963Representation: pub) else { return nil }
        guard let s = try? P384.Signing.ECDSASignature(rawRepresentation: sig) else { return Data([0]) }
        return Data([k.isValidSignature(s, for: digest) ? 1 : 0])
      case "P-521":
        guard let k = try? P521.Signing.PublicKey(x963Representation: pub) else { return nil }
        guard let s = try? P521.Signing.ECDSASignature(rawRepresentation: sig) else { return Data([0]) }
        return Data([k.isValidSignature(s, for: digest) ? 1 : 0])
      default:
        return nil
      }
    }
    switch parts[1] {
    case "SHA-1": return withCurve(Insecure.SHA1.hash(data: data))
    case "SHA-256": return withCurve(SHA256.hash(data: data))
    case "SHA-384": return withCurve(SHA384.hash(data: data))
    case "SHA-512": return withCurve(SHA512.hash(data: data))
    default: return nil
    }
  }

  /// ECDH key agreement returning the raw shared x-coordinate bytes
  @objc static func ecEcdh(_ curve: String, priv: Data, peerPub: Data) -> Data? {
    do {
      switch curve {
      case "P-256":
        let a = try P256.KeyAgreement.PrivateKey(rawRepresentation: priv)
        let b = try P256.KeyAgreement.PublicKey(x963Representation: peerPub)
        return try a.sharedSecretFromKeyAgreement(with: b).withUnsafeBytes { Data($0) }
      case "P-384":
        let a = try P384.KeyAgreement.PrivateKey(rawRepresentation: priv)
        let b = try P384.KeyAgreement.PublicKey(x963Representation: peerPub)
        return try a.sharedSecretFromKeyAgreement(with: b).withUnsafeBytes { Data($0) }
      case "P-521":
        let a = try P521.KeyAgreement.PrivateKey(rawRepresentation: priv)
        let b = try P521.KeyAgreement.PublicKey(x963Representation: peerPub)
        return try a.sharedSecretFromKeyAgreement(with: b).withUnsafeBytes { Data($0) }
      default:
        return nil
      }
    } catch {
      return nil
    }
  }

  /// Generates an Ed25519 key pair: 4-byte BE pubLen || rawPublic (32B) || rawSeed (32B)
  @objc static func okpEd25519Generate() -> Data? {
    let k = Curve25519.Signing.PrivateKey()
    let pub = k.publicKey.rawRepresentation
    let priv = k.rawRepresentation
    var len = UInt32(pub.count).bigEndian
    var out = Data(bytes: &len, count: 4)
    out.append(pub)
    out.append(priv)
    return out
  }

  /// Ed25519 signature (64 bytes)
  @objc static func okpEd25519Sign(_ seed: Data, data: Data) -> Data? {
    do {
      let k = try Curve25519.Signing.PrivateKey(rawRepresentation: seed)
      return try k.signature(for: data)
    } catch {
      return nil
    }
  }

  /// Ed25519 verification. Returns [1] or [0]
  @objc static func okpEd25519Verify(_ pub: Data, sig: Data, data: Data) -> Data? {
    guard let k = try? Curve25519.Signing.PublicKey(rawRepresentation: pub) else {
      return Data([0])
    }
    return Data([k.isValidSignature(sig, for: data) ? 1 : 0])
  }

  /// Generates an X25519 key pair: 4-byte BE pubLen || rawPublic (32B) || rawPrivate (32B)
  @objc static func okpX25519Generate() -> Data? {
    let k = Curve25519.KeyAgreement.PrivateKey()
    let pub = k.publicKey.rawRepresentation
    let priv = k.rawRepresentation
    var len = UInt32(pub.count).bigEndian
    var out = Data(bytes: &len, count: 4)
    out.append(pub)
    out.append(priv)
    return out
  }

  /// X25519 key agreement returning the 32-byte shared secret, or nil on all-zero / error
  @objc static func okpX25519Derive(_ priv: Data, peerPub: Data) -> Data? {
    do {
      let a = try Curve25519.KeyAgreement.PrivateKey(rawRepresentation: priv)
      let b = try Curve25519.KeyAgreement.PublicKey(rawRepresentation: peerPub)
      let secret = try a.sharedSecretFromKeyAgreement(with: b).withUnsafeBytes { Data($0) }
      if secret.allSatisfy({ $0 == 0 }) { return nil }
      return secret
    } catch {
      return nil
    }
  }
}
