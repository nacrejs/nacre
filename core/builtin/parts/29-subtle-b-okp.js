// Secure Curves helpers for SubtleCrypto (Ed25519 and X25519): ASN.1 DER (RFC 8410), OKP JWK
// (RFC 8037), and pure BigInt Curve25519 / Edwards25519 math (for synchronous public-key derivation
// on import and for Android API 30-32 where JCA lacks Ed25519/X25519).
//
// Loaded before 29-subtle-crypto.js and registers ctx.subtleOkp.
(function (ctx) {
  'use strict';

  ctx.subtleOkp = function createOkp(deps) {
    const {
      namedError, withArticle, op, randomBytes, DOMException: DOMExceptionClass,
      asBytes, bufferOf, concat, makeKey, base64urlEncode,
      checkUsagesAllowed, typedArraySlice, typedArraySubarray, asym,
    } = deps;
    const {
      hexBytes, bytesEqual, derError, readTlv, tryTlv, readUnsignedInt,
      base64urlBigInt, checkJwkCommon, splitPair, mod, modPow,
    } = asym.helpers;

    const OKP_ALGS = ['Ed25519', 'X25519'];

    const OKP_SPECS = {
      Ed25519: {
        oidBody: hexBytes('2b6570'),
        spkiPrefix: hexBytes('302a300506032b6570032100'),
        pkcs8Prefix: hexBytes('302e020100300506032b657004220420'),
        pubUsages: ['verify'],
        privUsages: ['sign'],
        allUsages: ['sign', 'verify'],
        jwkUse: 'sig',
      },
      X25519: {
        oidBody: hexBytes('2b656e'),
        spkiPrefix: hexBytes('302a300506032b656e032100'),
        pkcs8Prefix: hexBytes('302e020100300506032b656e04220420'),
        pubUsages: [],
        privUsages: ['deriveKey', 'deriveBits'],
        allUsages: ['deriveKey', 'deriveBits'],
        jwkUse: 'enc',
      },
    };

    // ---------- GF(2^255 - 19), X25519 (RFC 7748), and Ed25519 (RFC 8032) ----------

    const P = (1n << 255n) - 19n;
    const ED_L = (1n << 252n) + 27742317777372353535851937790883648493n;
    const invP = (a) => modPow(a, P - 2n, P);
    const ED_D = mod(-121665n * invP(121666n), P);
    const ED_I = modPow(2n, (P - 1n) >> 2n, P);
    const ED_BX = 15112221349535400772501151409588531511454012693041857206046113283949847762202n;
    const ED_BY = 46316835694926478169428394003475163141307993866256225615783033603165251855960n;
    const ED_BASE = [ED_BX, ED_BY, 1n, mod(ED_BX * ED_BY, P)];
    const X25519_BASE = new Uint8Array(32);
    X25519_BASE[0] = 9;

    function leToBig(bytes) {
      let n = 0n;
      for (let i = bytes.length - 1; i >= 0; i--) n = (n << 8n) | BigInt(bytes[i]);
      return n;
    }

    function bigToLe(n, length) {
      const out = new Uint8Array(length);
      for (let i = 0; i < length; i++) {
        out[i] = Number(n & 0xffn);
        n >>= 8n;
      }
      return out;
    }

    function isAllZero(bytes) {
      let acc = 0;
      for (let i = 0; i < bytes.length; i++) acc |= bytes[i];
      return acc === 0;
    }

    function x25519ScalarMult(kBytes, uBytes) {
      const kArr = Reflect.apply(typedArraySlice, kBytes, []);
      kArr[0] &= 248;
      kArr[31] &= 127;
      kArr[31] |= 64;
      const k = leToBig(kArr);

      const uArr = Reflect.apply(typedArraySlice, uBytes, []);
      uArr[31] &= 127;
      const x1 = mod(leToBig(uArr), P);

      let x2 = 1n, z2 = 0n, x3 = x1, z3 = 1n, swap = 0n;
      for (let t = 254; t >= 0; t--) {
        const kt = (k >> BigInt(t)) & 1n;
        swap ^= kt;
        if (swap !== 0n) {
          [x2, x3] = [x3, x2];
          [z2, z3] = [z3, z2];
        }
        swap = kt;
        const A = mod(x2 + z2, P);
        const AA = mod(A * A, P);
        const B = mod(x2 - z2, P);
        const BB = mod(B * B, P);
        const E = mod(AA - BB, P);
        const C = mod(x3 + z3, P);
        const D = mod(x3 - z3, P);
        const DA = mod(D * A, P);
        const CB = mod(C * B, P);
        x3 = mod((DA + CB) * (DA + CB), P);
        z3 = mod(x1 * mod((DA - CB) * (DA - CB), P), P);
        x2 = mod(AA * BB, P);
        z2 = mod(E * (AA + 121665n * E), P);
      }
      if (swap !== 0n) {
        [x2, x3] = [x3, x2];
        [z2, z3] = [z3, z2];
      }
      return bigToLe(mod(x2 * invP(z2), P), 32);
    }

    const x25519PublicFromPrivate = (priv32) => x25519ScalarMult(priv32, X25519_BASE);

    function edAdd([X1, Y1, Z1, T1], [X2, Y2, Z2, T2]) {
      const A = mod((Y1 - X1) * (Y2 - X2), P);
      const B = mod((Y1 + X1) * (Y2 + X2), P);
      const C = mod(T1 * 2n * ED_D * T2, P);
      const D = mod(Z1 * 2n * Z2, P);
      const E = B - A;
      const F = D - C;
      const G = D + C;
      const H = B + A;
      return [mod(E * F, P), mod(G * H, P), mod(F * G, P), mod(E * H, P)];
    }

    const edNeg = ([X, Y, Z, T]) => [mod(-X, P), Y, Z, mod(-T, P)];

    function edScalarMult(s, pt) {
      let r = [0n, 1n, 1n, 0n];
      let q = pt;
      while (s > 0n) {
        if (s & 1n) r = edAdd(r, q);
        q = edAdd(q, q);
        s >>= 1n;
      }
      return r;
    }

    function edEncode([X, Y, Z]) {
      const zInv = invP(Z);
      const x = mod(X * zInv, P);
      const y = mod(Y * zInv, P);
      const out = bigToLe(y, 32);
      if (x & 1n) out[31] |= 0x80;
      return out;
    }

    function edDecode(bytes32) {
      if (bytes32.length !== 32) return null;
      const yArr = Reflect.apply(typedArraySlice, bytes32, []);
      const xSign = (yArr[31] >>> 7) & 1;
      yArr[31] &= 0x7f;
      const y = leToBig(yArr);
      if (y >= P) return null;
      const y2 = mod(y * y, P);
      const u = mod(y2 - 1n, P);
      const v = mod(ED_D * y2 + 1n, P);
      const v3 = mod(v * v * v, P);
      const v7 = mod(v3 * v3 * v, P);
      let x = mod(u * v3 * modPow(u * v7, (P - 5n) >> 3n, P), P);
      const vx2 = mod(v * x * x, P);
      if (vx2 !== u) {
        if (vx2 !== mod(-u, P)) return null;
        x = mod(x * ED_I, P);
      }
      if (x === 0n && xSign === 1) return null;
      if (Number(x & 1n) !== xSign) x = mod(-x, P);
      return [x, y, 1n, mod(x * y, P)];
    }

    async function edPublicFromSeed(seed32) {
      const h = asBytes(await op('digest', [seed32], 'SHA-512'));
      const aArr = Reflect.apply(typedArraySlice, h, [0, 32]);
      aArr[0] &= 248;
      aArr[31] &= 63;
      aArr[31] |= 64;
      const a = leToBig(aArr);
      const pub = edEncode(edScalarMult(a, ED_BASE));
      return { a, prefix: Reflect.apply(typedArraySubarray, h, [32, 64]), pub };
    }

    async function edSignFallback(seed32, data) {
      const { a, prefix, pub } = await edPublicFromSeed(seed32);
      const rHash = asBytes(await op('digest', [concat([prefix, data])], 'SHA-512'));
      const r = mod(leToBig(rHash), ED_L);
      const R = edEncode(edScalarMult(r, ED_BASE));
      const kHash = asBytes(await op('digest', [concat([R, pub, data])], 'SHA-512'));
      const k = mod(leToBig(kHash), ED_L);
      const S = mod(r + k * a, ED_L);
      return bufferOf(concat([R, bigToLe(S, 32)]));
    }

    async function edVerifyFallback(pub32, sig, data) {
      if (sig.length !== 64) return new Uint8Array([0]);
      const A = edDecode(pub32);
      const RBytes = Reflect.apply(typedArraySubarray, sig, [0, 32]);
      const R = edDecode(RBytes);
      const S = leToBig(Reflect.apply(typedArraySubarray, sig, [32, 64]));
      if (A === null || R === null || S >= ED_L) return new Uint8Array([0]);
      const kHash = asBytes(await op('digest', [concat([RBytes, pub32, data])], 'SHA-512'));
      const k = mod(leToBig(kHash), ED_L);
      const lhs = edScalarMult(S, ED_BASE);
      const rhs = edAdd(R, edScalarMult(k, A));
      let diff = edAdd(lhs, edNeg(rhs));
      // Cofactored check [8](SB - R - kA) == O per RFC 8032 section 5.1.7
      for (let i = 0; i < 3; i++) diff = edAdd(diff, diff);
      const ok = diff[0] === 0n && diff[1] === diff[2];
      return new Uint8Array([ok ? 1 : 0]);
    }

    // ---------- Native dispatch with API 30-32 fallback ----------

    async function opWithFallback(opName, inputs, fallbackFn) {
      try {
        return await op(opName, inputs);
      } catch (err) {
        if (err instanceof DOMExceptionClass && err.name === 'NotSupportedError') {
          return fallbackFn();
        }
        throw err;
      }
    }

    // ---------- DER (RFC 8410) ----------

    function parseOkpAlgId(algId, expectedOid, msg) {
      const ap = { pos: 0, end: algId.length };
      if (!bytesEqual(readTlv(algId, ap, 0x06), expectedOid) || ap.pos !== ap.end) {
        throw derError(msg);
      }
    }

    function parseOkpSpki(name, der) {
      const spec = OKP_SPECS[name];
      const st = { pos: 0, end: der.length };
      const seq = readTlv(der, st, 0x30);
      if (st.pos !== st.end) throw derError('trailing bytes after ' + name + ' SPKI');
      const inner = { pos: 0, end: seq.length };
      parseOkpAlgId(readTlv(seq, inner, 0x30), spec.oidBody, 'not an ' + name + ' SPKI');
      const bits = readTlv(seq, inner, 0x03);
      if (inner.pos !== inner.end || bits.length !== 33 || bits[0] !== 0) {
        throw derError('invalid ' + name + ' SPKI bit string');
      }
      return Reflect.apply(typedArraySlice, bits, [1]);
    }

    async function parseOkpPkcs8(name, der) {
      const spec = OKP_SPECS[name];
      const st = { pos: 0, end: der.length };
      const seq = readTlv(der, st, 0x30);
      if (st.pos !== st.end) throw derError('trailing bytes after ' + name + ' PKCS#8');
      const inner = { pos: 0, end: seq.length };
      const ver = readUnsignedInt(seq, inner);
      if (ver.length !== 1 || (ver[0] !== 0 && ver[0] !== 1)) {
        throw derError('unsupported PKCS#8 version');
      }
      parseOkpAlgId(readTlv(seq, inner, 0x30), spec.oidBody, 'not an ' + name + ' PKCS#8 key');
      const outerOctet = readTlv(seq, inner, 0x04);
      const opState = { pos: 0, end: outerOctet.length };
      const priv32 = readTlv(outerOctet, opState, 0x04);
      if (opState.pos !== opState.end || priv32.length !== 32) {
        throw derError('invalid ' + name + ' PKCS#8 private key');
      }
      tryTlv(seq, inner, 0xa0); // optional [0] attributes
      let optPub = null;
      if (ver[0] === 1) {
        const pubField = tryTlv(seq, inner, 0x81);
        if (pubField !== null) {
          if (pubField.length !== 33 || pubField[0] !== 0) {
            throw derError('invalid ' + name + ' PKCS#8 publicKey');
          }
          optPub = Reflect.apply(typedArraySubarray, pubField, [1]);
        }
      }
      if (inner.pos !== inner.end) throw derError('trailing bytes in ' + name + ' PKCS#8');
      const pub32 = name === 'Ed25519'
        ? (await edPublicFromSeed(priv32)).pub
        : x25519PublicFromPrivate(priv32);
      if (optPub !== null && !bytesEqual(optPub, pub32)) {
        throw derError(name + ' PKCS#8 publicKey does not match private key');
      }
      return concat([priv32, pub32]);
    }

    // ---------- Algorithm handlers ----------

    function makeOkpAlgorithm(name) {
      const spec = OKP_SPECS[name];
      const genOp = name === 'Ed25519' ? 'okp-ed25519-generate' : 'okp-x25519-generate';

      return {
        async generateKey(algorithm, extractable, usages) {
          checkUsagesAllowed(usages, spec.allUsages, name);
          const pubU = usages.filter((u) => spec.pubUsages.includes(u));
          const privU = usages.filter((u) => spec.privUsages.includes(u));
          if (privU.length === 0) {
            throw namedError('SyntaxError', 'private key usages cannot be empty for ' + name);
          }
          let pub32, priv32;
          const nativeRes = await opWithFallback(genOp, [], async () => {
            const p = randomBytes(32);
            const pub = name === 'Ed25519'
              ? (await edPublicFromSeed(p)).pub
              : x25519PublicFromPrivate(p);
            return { pub, priv: p };
          });
          if (nativeRes instanceof ArrayBuffer) {
            [pub32, priv32] = splitPair(nativeRes);
          } else {
            pub32 = nativeRes.pub;
            priv32 = nativeRes.priv;
          }
          const internal = { name };
          return {
            publicKey: makeKey(internal, true, pubU, pub32, 'public'),
            privateKey: makeKey(internal, extractable, privU, concat([priv32, pub32]), 'private'),
          };
        },
        async importKey(format, keyData, algorithm, extractable, usages) {
          if (format === 'raw') {
            checkUsagesAllowed(usages, spec.pubUsages, name);
            if (keyData.length !== 32) {
              throw derError('invalid ' + name + ' raw public key length');
            }
            return makeKey({ name }, extractable, usages, Reflect.apply(typedArraySlice, keyData, []), 'public');
          }
          if (format === 'spki') {
            checkUsagesAllowed(usages, spec.pubUsages, name);
            return makeKey({ name }, extractable, usages, parseOkpSpki(name, keyData), 'public');
          }
          if (format === 'pkcs8') {
            checkUsagesAllowed(usages, spec.privUsages, name);
            return makeKey({ name }, extractable, usages, await parseOkpPkcs8(name, keyData), 'private');
          }
          if (format === 'jwk') {
            if (keyData.kty !== 'OKP') throw derError('the JWK\'s kty must be "OKP"');
            if (keyData.crv !== name) {
              throw derError('the JWK\'s crv is "' + keyData.crv + '", expected "' + name + '"');
            }
            const isPriv = keyData.d !== undefined;
            checkUsagesAllowed(usages, isPriv ? spec.privUsages : spec.pubUsages, name);
            checkJwkCommon(keyData, usages, extractable, spec.jwkUse, null);
            const x = base64urlBigInt(keyData.x, 'x');
            if (x.length !== 32) throw derError(name + ' JWK x must be 32 bytes');
            if (isPriv) {
              const d = base64urlBigInt(keyData.d, 'd');
              if (d.length !== 32) throw derError(name + ' JWK d must be 32 bytes');
              const derivedPub = name === 'Ed25519'
                ? (await edPublicFromSeed(d)).pub
                : x25519PublicFromPrivate(d);
              if (!bytesEqual(derivedPub, x)) throw derError(name + ' JWK d does not match x');
              return makeKey({ name }, extractable, usages, concat([d, x]), 'private');
            }
            return makeKey({ name }, extractable, usages, x, 'public');
          }
          throw namedError('NotSupportedError', withArticle(name) + ' key cannot be imported as "' + format + '"');
        },
        exportKey(format, key) {
          if (format === 'raw') {
            if (key.type !== 'public') {
              throw namedError('InvalidAccessError', 'only a public key can be exported as raw');
            }
            return bufferOf(Reflect.apply(typedArraySlice, key.data, []));
          }
          if (format === 'spki') {
            if (key.type !== 'public') {
              throw namedError('InvalidAccessError', 'only a public key can be exported as spki');
            }
            return bufferOf(concat([spec.spkiPrefix, key.data]));
          }
          if (format === 'pkcs8') {
            if (key.type !== 'private') {
              throw namedError('InvalidAccessError', 'only a private key can be exported as pkcs8');
            }
            return bufferOf(concat([spec.pkcs8Prefix, Reflect.apply(typedArraySubarray, key.data, [0, 32])]));
          }
          if (format === 'jwk') {
            if (key.type === 'public') {
              return {
                crv: name,
                ext: key.extractable,
                key_ops: key.usages.slice(),
                kty: 'OKP',
                x: base64urlEncode(key.data),
              };
            }
            return {
              crv: name,
              d: base64urlEncode(Reflect.apply(typedArraySubarray, key.data, [0, 32])),
              ext: key.extractable,
              key_ops: key.usages.slice(),
              kty: 'OKP',
              x: base64urlEncode(Reflect.apply(typedArraySubarray, key.data, [32, 64])),
            };
          }
          throw namedError('NotSupportedError', withArticle(name) + ' key cannot be exported as "' + format + '"');
        },
      };
    }

    async function ed25519Sign(_algorithm, key, data) {
      if (key.type !== 'private') throw namedError('InvalidAccessError', 'Ed25519 sign requires a private key');
      const seed32 = Reflect.apply(typedArraySubarray, key.data, [0, 32]);
      return opWithFallback('okp-ed25519-sign', [seed32, data], () => edSignFallback(seed32, data));
    }

    async function ed25519Verify(_algorithm, key, signature, data) {
      if (key.type !== 'public') throw namedError('InvalidAccessError', 'Ed25519 verify requires a public key');
      if (signature.length !== 64) return false;
      const res = asBytes(await opWithFallback(
        'okp-ed25519-verify', [key.data, signature, data], () => edVerifyFallback(key.data, signature, data),
      ));
      return res[0] === 1;
    }

    const x25519Alg = {
      ...makeOkpAlgorithm('X25519'),
      async deriveBits(algorithm, key, length) {
        if (key.type !== 'private') throw namedError('InvalidAccessError', 'X25519 requires a private baseKey');
        const peer = algorithm.public;
        if (peer.type !== 'public' || peer.internal.name !== 'X25519') {
          throw namedError('InvalidAccessError', 'X25519 public must be a public X25519 key');
        }
        const priv32 = Reflect.apply(typedArraySubarray, key.data, [0, 32]);
        const secret = asBytes(await opWithFallback(
          'okp-x25519-derive', [priv32, peer.data], () => x25519ScalarMult(priv32, peer.data),
        ));
        if (isAllZero(secret)) throw namedError('OperationError', 'the operation failed');
        if (length === null) return bufferOf(secret);
        if (length > secret.length * 8) {
          throw namedError('OperationError', 'X25519 shared secret is shorter than ' + length + ' bits');
        }
        return bufferOf(Reflect.apply(typedArraySlice, secret, [0, Math.ceil(length / 8)]));
      },
      getKeyLength: () => null,
    };

    const DICTIONARIES = {};

    const REGISTRY = {
      sign: { Ed25519: 'Algorithm' },
      verify: { Ed25519: 'Algorithm' },
      generateKey: { Ed25519: 'Algorithm', X25519: 'Algorithm' },
      importKey: { Ed25519: 'Algorithm', X25519: 'Algorithm' },
      deriveBits: { X25519: 'EcdhKeyDeriveParams' },
    };

    const ALGORITHMS = {
      Ed25519: makeOkpAlgorithm('Ed25519'),
      X25519: x25519Alg,
    };

    const SIGNERS = { Ed25519: ed25519Sign };
    const VERIFIERS = { Ed25519: ed25519Verify };

    return { OKP_ALGS, DICTIONARIES, REGISTRY, ALGORITHMS, SIGNERS, VERIFIERS };
  };
})
