// Asymmetric cryptography helpers for SubtleCrypto (RSASSA-PKCS1-v1_5, RSA-PSS, RSA-OAEP, ECDSA,
// ECDH) and ASN.1 DER / JWK / NIST curve math shared across both platforms.
//
// Loaded just before 29-subtle-crypto.js and registers ctx.subtleAsymmetric.
(function (ctx) {
  'use strict';

  ctx.subtleAsymmetric = function createAsymmetric(deps) {
    const {
      namedError, withArticle, op, randomBytes, asBytes, bufferOf, concat,
      makeKey, base64urlEncode, base64urlDecode, checkUsagesAllowed, bigOf,
      HASH_LENGTH, typedArraySlice, typedArraySet, typedArraySubarray,
    } = deps;

    const RSA_ALGS = ['RSASSA-PKCS1-v1_5', 'RSA-PSS', 'RSA-OAEP'];
    const EC_ALGS = ['ECDSA', 'ECDH'];
    const ASYM_ALGS = [...RSA_ALGS, ...EC_ALGS];

    const RSA_JWK_ALG = {
      'RSASSA-PKCS1-v1_5': { 'SHA-1': 'RS1', 'SHA-256': 'RS256', 'SHA-384': 'RS384', 'SHA-512': 'RS512' },
      'RSA-PSS': { 'SHA-1': 'PS1', 'SHA-256': 'PS256', 'SHA-384': 'PS384', 'SHA-512': 'PS512' },
      'RSA-OAEP': { 'SHA-1': 'RSA-OAEP', 'SHA-256': 'RSA-OAEP-256', 'SHA-384': 'RSA-OAEP-384', 'SHA-512': 'RSA-OAEP-512' },
    };
    const ECDSA_JWK_ALG = { 'P-256': 'ES256', 'P-384': 'ES384', 'P-521': 'ES512' };

    const DIGEST_INFO_PREFIX = {
      'SHA-1': hexBytes('3021300906052b0e03021a05000414'),
      'SHA-256': hexBytes('3031300d060960864801650304020105000420'),
      'SHA-384': hexBytes('3041300d060960864801650304020205000430'),
      'SHA-512': hexBytes('3051300d060960864801650304020305000440'),
    };

    const CURVES = {
      'P-256': {
        size: 32, bits: 256,
        oid: hexBytes('06082a8648ce3d030107'),
        spkiPrefix: hexBytes('3059301306072a8648ce3d020106082a8648ce3d030107034200'),
        p: 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn,
        b: 0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604bn,
        n: 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n,
        gx: 0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n,
        gy: 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n,
      },
      'P-384': {
        size: 48, bits: 384,
        oid: hexBytes('06052b81040022'),
        spkiPrefix: hexBytes('3076301006072a8648ce3d020106052b81040022036200'),
        p: 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffeffffffff0000000000000000ffffffffn,
        b: 0xb3312fa7e23ee7e4988e056be3f82d19181d9c6efe8141120314088f5013875ac656398d8a2ed19d2a85c8edd3ec2aefn,
        n: 0xffffffffffffffffffffffffffffffffffffffffffffffffc7634d81f4372ddf581a0db248b0a77aecec196accc52973n,
        gx: 0xaa87ca22be8b05378eb1c71ef320ad746e1d3b628ba79b9859f741e082542a385502f25dbf55296c3a545e3872760ab7n,
        gy: 0x3617de4a96262c6f5d9e98bf9292dc29f8f41dbd289a147ce9da3113b5f0b8c00a60b1ce1d7e819d7a431d7c90ea0e5fn,
      },
      'P-521': {
        size: 66, bits: 521,
        oid: hexBytes('06052b81040023'),
        spkiPrefix: hexBytes('30819b301006072a8648ce3d020106052b8104002303818600'),
        p: 0x01ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffn,
        b: 0x0051953eb9618e1c9a1f929a21a0b68540eea2da725b99b315f3b8b489918ef109e156193951ec7e937b1652c0bd3bb1bf073573df883d2c34f1ef451fd46b503f00n,
        n: 0x01fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffa51868783bf2f966b7fcc0148f709a5d03bb5c9b8899c47aebb6fb71e91386409n,
        gx: 0x00c6858e06b70404e9cd9e3ecb662395b4429c648139053fb521f828af606b4d3dbaa14b5e77efe75928fe1dc127a2ffa8de3348b3c1856a429bf97e7e31c2e5bd66n,
        gy: 0x011839296a789a3bc0045c8a5fb42c7d1bd998f54449579b446817afbd17273e662c97ee72995ef42640c550b9013fad0761353c7086a272c24088be94769fd16650n,
      },
    };

    const RSA_ALG_ID = hexBytes('300d06092a864886f70d0101010500');
    const EC_PUB_OID = hexBytes('06072a8648ce3d0201');

    function hexBytes(text) {
      const out = new Uint8Array(text.length / 2);
      for (let i = 0; i < out.length; i++) out[i] = parseInt(text.slice(2 * i, 2 * i + 2), 16);
      return out;
    }

    function bytesEqual(a, b) {
      if (a.length !== b.length) return false;
      let diff = 0;
      for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
      return diff === 0;
    }

    function toBigBytes(n, length) {
      const out = new Uint8Array(length);
      for (let i = length - 1; i >= 0; i--) {
        out[i] = Number(n & 0xffn);
        n >>= 8n;
      }
      return out;
    }

    // ---------- ASN.1 DER ----------

    function derError(msg) { return namedError('DataError', msg); }

    function derLen(bytes, state) {
      if (state.pos >= state.end) throw derError('truncated DER length');
      const first = bytes[state.pos++];
      if ((first & 0x80) === 0) return first;
      const count = first & 0x7f;
      if (count === 0 || count > 4 || state.pos + count > state.end) {
        throw derError('invalid DER length');
      }
      let len = 0;
      for (let i = 0; i < count; i++) len = (len * 256) + bytes[state.pos++];
      if (len < 128 || (count > 1 && bytes[state.pos - count] === 0)) {
        throw derError('non-minimal DER length');
      }
      return len;
    }

    function readTlv(bytes, state, expectedTag) {
      if (state.pos >= state.end || bytes[state.pos] !== expectedTag) {
        throw derError('unexpected DER tag');
      }
      state.pos++;
      const len = derLen(bytes, state);
      if (state.pos + len > state.end) throw derError('truncated DER value');
      const val = Reflect.apply(typedArraySubarray, bytes, [state.pos, state.pos + len]);
      state.pos += len;
      return val;
    }

    function tryTlv(bytes, state, expectedTag) {
      if (state.pos >= state.end || bytes[state.pos] !== expectedTag) return null;
      return readTlv(bytes, state, expectedTag);
    }

    function readUnsignedInt(bytes, state) {
      const raw = readTlv(bytes, state, 0x02);
      if (raw.length === 0) throw derError('empty DER integer');
      if (raw.length > 1) {
        if (raw[0] === 0 && (raw[1] & 0x80) === 0) throw derError('non-minimal DER integer');
        if (raw[0] === 0xff && (raw[1] & 0x80) !== 0) throw derError('non-minimal DER integer');
      }
      if ((raw[0] & 0x80) !== 0) throw derError('negative DER integer');
      let start = 0;
      while (start < raw.length - 1 && raw[start] === 0) start++;
      return Reflect.apply(typedArraySubarray, raw, [start]);
    }

    function encodeTlv(tag, body) {
      const len = body.length;
      let head;
      if (len < 128) {
        head = new Uint8Array([tag, len]);
      } else {
        const tmp = [];
        let n = len;
        while (n > 0) { tmp.push(n & 0xff); n >>>= 8; }
        head = new Uint8Array(2 + tmp.length);
        head[0] = tag;
        head[1] = 0x80 | tmp.length;
        for (let i = 0; i < tmp.length; i++) head[2 + i] = tmp[tmp.length - 1 - i];
      }
      return concat([head, body]);
    }

    function encodeDerInt(unsignedBytes) {
      let start = 0;
      while (start < unsignedBytes.length - 1 && unsignedBytes[start] === 0) start++;
      const trimmed = Reflect.apply(typedArraySubarray, unsignedBytes, [start]);
      if ((trimmed[0] & 0x80) !== 0) return encodeTlv(0x02, concat([new Uint8Array([0]), trimmed]));
      return encodeTlv(0x02, trimmed);
    }

    const derSeq = (parts) => encodeTlv(0x30, concat(parts));
    const derBitString = (bytes) => encodeTlv(0x03, concat([new Uint8Array([0]), bytes]));

    // ---------- Common JWK helpers ----------

    function base64urlBigInt(str, name) {
      if (typeof str !== 'string') throw derError('the JWK\'s ' + name + ' must be a string');
      const b = base64urlDecode(str);
      if (b === undefined || b.length === 0) throw derError('the JWK\'s ' + name + ' is invalid');
      return b;
    }

    function checkJwkCommon(jwk, usages, extractable, expectedUse, expectedAlg) {
      if (usages.length > 0 && jwk.use !== undefined && jwk.use !== expectedUse) {
        throw namedError('DataError', 'the JWK\'s use is "' + jwk.use + '", expected "' + expectedUse + '"');
      }
      if (expectedAlg !== null && jwk.alg !== undefined && jwk.alg !== expectedAlg) {
        throw namedError('DataError', 'the JWK\'s alg is "' + jwk.alg + '", expected "' + expectedAlg + '"');
      }
      if (jwk.key_ops !== undefined) {
        if (new Set(jwk.key_ops).size !== jwk.key_ops.length) {
          throw namedError('DataError', 'the JWK\'s key_ops has duplicates');
        }
        const missing = usages.find((u) => !jwk.key_ops.includes(u));
        if (missing !== undefined) {
          throw namedError('DataError', 'the JWK\'s key_ops do not include "' + missing + '"');
        }
      }
      if (jwk.ext === false && extractable) {
        throw namedError('DataError', 'the JWK is not extractable (ext is false)');
      }
    }

    function stripLeadingZeros(b) {
      let i = 0;
      while (i < b.length && b[i] === 0) i++;
      return Reflect.apply(typedArraySubarray, b, [i]);
    }

    function splitPair(buf) {
      const all = asBytes(buf);
      if (all.length < 4) throw namedError('OperationError', 'the operation failed');
      const len = ((all[0] << 24) | (all[1] << 16) | (all[2] << 8) | all[3]) >>> 0;
      return [
        Reflect.apply(typedArraySlice, all, [4, 4 + len]),
        Reflect.apply(typedArraySlice, all, [4 + len]),
      ];
    }

    // ---------- EC curve math (short Weierstrass, a = -3 mod p) ----------

    const mod = (a, m) => { const r = a % m; return r < 0n ? r + m : r; };

    function modPow(base, exp, m) {
      let res = 1n;
      base = mod(base, m);
      while (exp > 0n) {
        if (exp & 1n) res = (res * base) % m;
        base = (base * base) % m;
        exp >>= 1n;
      }
      return res;
    }

    function ecIsOnCurve(curve, x, y) {
      const c = CURVES[curve];
      if (x < 0n || x >= c.p || y < 0n || y >= c.p) return false;
      const lhs = mod(y * y, c.p);
      const rhs = mod(x * x * x - 3n * x + c.b, c.p);
      return lhs === rhs;
    }

    function jacDouble(X1, Y1, Z1, p) {
      if (Z1 === 0n || Y1 === 0n) return [1n, 1n, 0n];
      const delta = mod(Z1 * Z1, p);
      const gamma = mod(Y1 * Y1, p);
      const beta = mod(X1 * gamma, p);
      const alpha = mod(3n * (X1 - delta) * (X1 + delta), p);
      const X3 = mod(alpha * alpha - 8n * beta, p);
      const Z3 = mod((Y1 + Z1) * (Y1 + Z1) - gamma - delta, p);
      const Y3 = mod(alpha * (4n * beta - X3) - 8n * gamma * gamma, p);
      return [X3, Y3, Z3];
    }

    function jacAdd(X1, Y1, Z1, x2, y2, p) {
      if (Z1 === 0n) return [x2, y2, 1n];
      const Z1Z1 = mod(Z1 * Z1, p);
      const U2 = mod(x2 * Z1Z1, p);
      const S2 = mod(y2 * Z1 * Z1Z1, p);
      const H = mod(U2 - X1, p);
      const r = mod(2n * (S2 - Y1), p);
      if (H === 0n) return r === 0n ? jacDouble(X1, Y1, Z1, p) : [1n, 1n, 0n];
      const HH = mod(H * H, p);
      const I = mod(4n * HH, p);
      const J = mod(H * I, p);
      const V = mod(X1 * I, p);
      const X3 = mod(r * r - J - 2n * V, p);
      const Y3 = mod(r * (V - X3) - 2n * Y1 * J, p);
      const Z3 = mod((Z1 + H) * (Z1 + H) - Z1Z1 - HH, p);
      return [X3, Y3, Z3];
    }

    function ecPublicFromScalar(curve, d) {
      const c = CURVES[curve];
      if (d <= 0n || d >= c.n) throw derError('EC private key scalar out of range');
      let X = 1n, Y = 1n, Z = 0n;
      for (let bit = c.bits - 1; bit >= 0; bit--) {
        [X, Y, Z] = jacDouble(X, Y, Z, c.p);
        if ((d >> BigInt(bit)) & 1n) [X, Y, Z] = jacAdd(X, Y, Z, c.gx, c.gy, c.p);
      }
      const zInv = modPow(Z, c.p - 2n, c.p);
      const zInv2 = mod(zInv * zInv, c.p);
      const x = mod(X * zInv2, c.p);
      const y = mod(Y * zInv2 * zInv, c.p);
      const xB = toBigBytes(x, c.size);
      const yB = toBigBytes(y, c.size);
      const x963 = new Uint8Array(1 + 2 * c.size);
      x963[0] = 0x04;
      Reflect.apply(typedArraySet, x963, [xB, 1]);
      Reflect.apply(typedArraySet, x963, [yB, 1 + c.size]);
      return { x, y, xBytes: xB, yBytes: yB, x963 };
    }

    // ---------- RSA ASN.1 & padding ----------

    function parseRsaSpki(der) {
      const st = { pos: 0, end: der.length };
      const seq = readTlv(der, st, 0x30);
      if (st.pos !== st.end) throw derError('trailing bytes after SPKI');
      const inner = { pos: 0, end: seq.length };
      const algId = readTlv(seq, inner, 0x30);
      if (!bytesEqual(algId, Reflect.apply(typedArraySubarray, RSA_ALG_ID, [2]))) {
        throw derError('not an RSA SPKI');
      }
      const bits = readTlv(seq, inner, 0x03);
      if (inner.pos !== inner.end || bits.length < 2 || bits[0] !== 0) {
        throw derError('invalid SPKI bit string');
      }
      const pkcs1 = Reflect.apply(typedArraySubarray, bits, [1]);
      const p = { pos: 0, end: pkcs1.length };
      const keySeq = readTlv(pkcs1, p, 0x30);
      if (p.pos !== p.end) throw derError('trailing bytes in RSAPublicKey');
      const kp = { pos: 0, end: keySeq.length };
      const nBytes = readUnsignedInt(keySeq, kp);
      const eBytes = readUnsignedInt(keySeq, kp);
      if (kp.pos !== kp.end) throw derError('extra fields in RSAPublicKey');
      return checkRsaParams(nBytes, eBytes);
    }

    function parseRsaPkcs8(der) {
      const st = { pos: 0, end: der.length };
      const seq = readTlv(der, st, 0x30);
      if (st.pos !== st.end) throw derError('trailing bytes after PKCS#8');
      const inner = { pos: 0, end: seq.length };
      const ver = readUnsignedInt(seq, inner);
      if (ver.length !== 1 || ver[0] !== 0) throw derError('unsupported PKCS#8 version');
      const algId = readTlv(seq, inner, 0x30);
      if (!bytesEqual(algId, Reflect.apply(typedArraySubarray, RSA_ALG_ID, [2]))) {
        throw derError('not an RSA PKCS#8 key');
      }
      const pkcs1 = readTlv(seq, inner, 0x04);
      if (inner.pos !== inner.end) throw derError('trailing bytes in PKCS#8');
      const p = { pos: 0, end: pkcs1.length };
      const keySeq = readTlv(pkcs1, p, 0x30);
      if (p.pos !== p.end) throw derError('trailing bytes in RSAPrivateKey');
      const kp = { pos: 0, end: keySeq.length };
      const kv = readUnsignedInt(keySeq, kp);
      if (kv.length !== 1 || kv[0] !== 0) throw derError('unsupported RSAPrivateKey version');
      const fields = [];
      for (let i = 0; i < 8; i++) fields.push(readUnsignedInt(keySeq, kp));
      if (kp.pos !== kp.end) throw derError('unexpected fields in RSAPrivateKey');
      const meta = checkRsaParams(fields[0], fields[1]);
      return { ...meta, n: fields[0], e: fields[1], d: fields[2], p: fields[3], q: fields[4],
               dp: fields[5], dq: fields[6], qi: fields[7] };
    }

    function checkRsaParams(nBytes, eBytes) {
      if (nBytes.length === 0 || nBytes[0] === 0) throw derError('invalid RSA modulus');
      const modBits = (nBytes.length - 1) * 8 + (32 - Math.clz32(nBytes[0]));
      if (modBits < 256) throw derError('RSA modulus is too small');
      if (eBytes.length === 0 || (eBytes[eBytes.length - 1] & 1) === 0 || bigOf(eBytes) < 3n) {
        throw derError('invalid RSA publicExponent');
      }
      return { modulusLength: modBits, publicExponent: Reflect.apply(typedArraySlice, eBytes, []), n: bigOf(nBytes) };
    }

    function encodeRsaSpki(n, e) {
      const pkcs1 = derSeq([encodeDerInt(n), encodeDerInt(e)]);
      return derSeq([RSA_ALG_ID, derBitString(pkcs1)]);
    }

    function encodeRsaPkcs8(f) {
      const pkcs1 = derSeq([
        encodeDerInt(new Uint8Array([0])),
        encodeDerInt(f.n), encodeDerInt(f.e), encodeDerInt(f.d),
        encodeDerInt(f.p), encodeDerInt(f.q), encodeDerInt(f.dp), encodeDerInt(f.dq), encodeDerInt(f.qi),
      ]);
      return derSeq([encodeDerInt(new Uint8Array([0])), RSA_ALG_ID, encodeTlv(0x04, pkcs1)]);
    }

    async function mgf1(hash, seed, maskLen) {
      const hLen = HASH_LENGTH[hash];
      const count = Math.ceil(maskLen / hLen);
      const tasks = [];
      for (let i = 0; i < count; i++) {
        const input = new Uint8Array(seed.length + 4);
        Reflect.apply(typedArraySet, input, [seed, 0]);
        input[seed.length] = (i >>> 24) & 0xff;
        input[seed.length + 1] = (i >>> 16) & 0xff;
        input[seed.length + 2] = (i >>> 8) & 0xff;
        input[seed.length + 3] = i & 0xff;
        tasks.push(op('digest', [input], hash).then(asBytes));
      }
      const blocks = concat(await Promise.all(tasks));
      return Reflect.apply(typedArraySubarray, blocks, [0, maskLen]);
    }

    const rsaUsages = (name) =>
      (name === 'RSA-OAEP' ? ['encrypt', 'decrypt', 'wrapKey', 'unwrapKey'] : ['sign', 'verify']);
    const rsaPubUsages = (name) => (name === 'RSA-OAEP' ? ['encrypt', 'wrapKey'] : ['verify']);
    const rsaPrivUsages = (name) => (name === 'RSA-OAEP' ? ['decrypt', 'unwrapKey'] : ['sign']);

    function makeRsaAlgorithm(name) {
      return {
        async generateKey(algorithm, extractable, usages) {
          checkUsagesAllowed(usages, rsaUsages(name), name);
          const pubU = usages.filter((u) => rsaPubUsages(name).includes(u));
          const privU = usages.filter((u) => rsaPrivUsages(name).includes(u));
          if (privU.length === 0) {
            throw namedError('SyntaxError', 'private key usages cannot be empty for ' + name);
          }
          if (algorithm.modulusLength < 256) {
            throw namedError('OperationError', 'modulusLength must be at least 256 bits');
          }
          if (algorithm.modulusLength < 512) {
            throw namedError('NotSupportedError', 'modulusLength under 512 bits is not supported');
          }
          const e = algorithm.publicExponent;
          if (e.length === 0 || (e.length === 1 && e[0] === 0)) {
            throw new TypeError('publicExponent must not be zero');
          }
          const trimmedE = stripLeadingZeros(e);
          if (trimmedE.length !== 3 || trimmedE[0] !== 1 || trimmedE[1] !== 0 || trimmedE[2] !== 1) {
            throw namedError('NotSupportedError', 'only publicExponent 65537 ([1, 0, 1]) is supported for generateKey');
          }
          const [spki, pkcs8] = splitPair(await op('rsa-generate', [], '', algorithm.modulusLength));
          const meta = parseRsaSpki(spki);
          const internal = { name, modulusLength: meta.modulusLength, publicExponent: meta.publicExponent, hash: algorithm.hash, n: meta.n };
          return {
            publicKey: makeKey(internal, true, pubU, spki, 'public'),
            privateKey: makeKey(internal, extractable, privU, pkcs8, 'private'),
          };
        },
        importKey(format, keyData, algorithm, extractable, usages) {
          if (format === 'spki') {
            checkUsagesAllowed(usages, rsaPubUsages(name), name);
            const meta = parseRsaSpki(keyData);
            const internal = { name, modulusLength: meta.modulusLength, publicExponent: meta.publicExponent, hash: algorithm.hash, n: meta.n };
            return makeKey(internal, extractable, usages, keyData, 'public');
          }
          if (format === 'pkcs8') {
            checkUsagesAllowed(usages, rsaPrivUsages(name), name);
            const meta = parseRsaPkcs8(keyData);
            const internal = { name, modulusLength: meta.modulusLength, publicExponent: meta.publicExponent, hash: algorithm.hash, n: meta.n };
            return makeKey(internal, extractable, usages, keyData, 'private');
          }
          if (format === 'jwk') {
            if (keyData.kty !== 'RSA') throw derError('the JWK\'s kty must be "RSA"');
            const isPriv = keyData.d !== undefined;
            checkUsagesAllowed(usages, isPriv ? rsaPrivUsages(name) : rsaPubUsages(name), name);
            checkJwkCommon(keyData, usages, extractable, name === 'RSA-OAEP' ? 'enc' : 'sig',
                           RSA_JWK_ALG[name][algorithm.hash]);
            const n = base64urlBigInt(keyData.n, 'n');
            const e = base64urlBigInt(keyData.e, 'e');
            const meta = checkRsaParams(n, e);
            const der = isPriv
              ? encodeRsaPkcs8({
                  n, e,
                  d: base64urlBigInt(keyData.d, 'd'),
                  p: base64urlBigInt(keyData.p, 'p'),
                  q: base64urlBigInt(keyData.q, 'q'),
                  dp: base64urlBigInt(keyData.dp, 'dp'),
                  dq: base64urlBigInt(keyData.dq, 'dq'),
                  qi: base64urlBigInt(keyData.qi, 'qi'),
                })
              : encodeRsaSpki(n, e);
            const internal = { name, modulusLength: meta.modulusLength, publicExponent: meta.publicExponent, hash: algorithm.hash, n: meta.n };
            return makeKey(internal, extractable, usages, der, isPriv ? 'private' : 'public');
          }
          throw namedError('NotSupportedError', withArticle(name) + ' key cannot be imported as "' + format + '"');
        },
        exportKey(format, key) {
          if (format === 'spki') {
            if (key.type !== 'public') throw namedError('InvalidAccessError', 'only a public key can be exported as spki');
            return bufferOf(Reflect.apply(typedArraySlice, key.data, []));
          }
          if (format === 'pkcs8') {
            if (key.type !== 'private') throw namedError('InvalidAccessError', 'only a private key can be exported as pkcs8');
            return bufferOf(Reflect.apply(typedArraySlice, key.data, []));
          }
          if (format === 'jwk') {
            const alg = RSA_JWK_ALG[name][key.internal.hash];
            if (key.type === 'public') {
              const st = { pos: 0, end: key.data.length };
              const seq = readTlv(key.data, st, 0x30);
              const inner = { pos: 0, end: seq.length };
              readTlv(seq, inner, 0x30);
              const pkcs1 = Reflect.apply(typedArraySubarray, readTlv(seq, inner, 0x03), [1]);
              const ks = { pos: 0, end: pkcs1.length };
              const kseq = readTlv(pkcs1, ks, 0x30);
              const kp = { pos: 0, end: kseq.length };
              const n = readUnsignedInt(kseq, kp);
              const e = readUnsignedInt(kseq, kp);
              return {
                alg,
                e: base64urlEncode(e),
                ext: key.extractable,
                key_ops: key.usages.slice(),
                kty: 'RSA',
                n: base64urlEncode(n),
              };
            }
            const f = parseRsaPkcs8(key.data);
            return {
              alg,
              d: base64urlEncode(f.d),
              dp: base64urlEncode(f.dp),
              dq: base64urlEncode(f.dq),
              e: base64urlEncode(f.e),
              ext: key.extractable,
              key_ops: key.usages.slice(),
              kty: 'RSA',
              n: base64urlEncode(f.n),
              p: base64urlEncode(f.p),
              q: base64urlEncode(f.q),
              qi: base64urlEncode(f.qi),
            };
          }
          throw namedError('NotSupportedError', withArticle(name) + ' key cannot be exported as "' + format + '"');
        },
      };
    }

    async function rsaPkcs1Sign(key, data) {
      if (key.type !== 'private') throw namedError('InvalidAccessError', 'a private key is required to sign');
      const k = Math.ceil(key.internal.modulusLength / 8);
      const hash = key.internal.hash;
      const digest = asBytes(await op('digest', [data], hash));
      const prefix = DIGEST_INFO_PREFIX[hash];
      const psLen = k - prefix.length - digest.length - 3;
      if (psLen < 8) throw namedError('OperationError', 'the RSA modulus is too small for this hash');
      const em = new Uint8Array(k);
      em[1] = 0x01;
      em.fill(0xff, 2, 2 + psLen);
      Reflect.apply(typedArraySet, em, [prefix, 3 + psLen]);
      Reflect.apply(typedArraySet, em, [digest, 3 + psLen + prefix.length]);
      return op('rsa-private', [key.data, em]);
    }

    async function rsaPkcs1Verify(key, signature, data) {
      if (key.type !== 'public') throw namedError('InvalidAccessError', 'a public key is required to verify');
      const k = Math.ceil(key.internal.modulusLength / 8);
      if (signature.length !== k || bigOf(signature) >= key.internal.n) return false;
      const hash = key.internal.hash;
      const digest = asBytes(await op('digest', [data], hash));
      const prefix = DIGEST_INFO_PREFIX[hash];
      const psLen = k - prefix.length - digest.length - 3;
      if (psLen < 8) return false;
      const expected = new Uint8Array(k);
      expected[1] = 0x01;
      expected.fill(0xff, 2, 2 + psLen);
      Reflect.apply(typedArraySet, expected, [prefix, 3 + psLen]);
      Reflect.apply(typedArraySet, expected, [digest, 3 + psLen + prefix.length]);
      const actual = asBytes(await op('rsa-public', [key.data, signature]));
      return bytesEqual(actual, expected);
    }

    async function rsaPssSign(algorithm, key, data) {
      if (key.type !== 'private') throw namedError('InvalidAccessError', 'a private key is required to sign');
      const hash = key.internal.hash;
      const hLen = HASH_LENGTH[hash];
      const modBits = key.internal.modulusLength;
      const k = Math.ceil(modBits / 8);
      const emBits = modBits - 1;
      const emLen = Math.ceil(emBits / 8);
      const sLen = algorithm.saltLength;
      if (emLen < hLen + sLen + 2) throw namedError('OperationError', 'saltLength is too large for this key');
      const mHash = asBytes(await op('digest', [data], hash));
      const salt = randomBytes(sLen);
      const mPrime = new Uint8Array(8 + hLen + sLen);
      Reflect.apply(typedArraySet, mPrime, [mHash, 8]);
      Reflect.apply(typedArraySet, mPrime, [salt, 8 + hLen]);
      const h = asBytes(await op('digest', [mPrime], hash));
      const dbLen = emLen - hLen - 1;
      const db = new Uint8Array(dbLen);
      db[emLen - sLen - hLen - 2] = 0x01;
      Reflect.apply(typedArraySet, db, [salt, emLen - sLen - hLen - 1]);
      const dbMask = await mgf1(hash, h, dbLen);
      for (let i = 0; i < dbLen; i++) db[i] ^= dbMask[i];
      db[0] &= 0xff >>> (8 * emLen - emBits);
      const em = new Uint8Array(k);
      const offset = k - emLen;
      Reflect.apply(typedArraySet, em, [db, offset]);
      Reflect.apply(typedArraySet, em, [h, offset + dbLen]);
      em[k - 1] = 0xbc;
      return op('rsa-private', [key.data, em]);
    }

    async function rsaPssVerify(algorithm, key, signature, data) {
      if (key.type !== 'public') throw namedError('InvalidAccessError', 'a public key is required to verify');
      const k = Math.ceil(key.internal.modulusLength / 8);
      if (signature.length !== k || bigOf(signature) >= key.internal.n) return false;
      const hash = key.internal.hash;
      const hLen = HASH_LENGTH[hash];
      const emBits = key.internal.modulusLength - 1;
      const emLen = Math.ceil(emBits / 8);
      const sLen = algorithm.saltLength;
      if (emLen < hLen + sLen + 2) return false;
      const fullEm = asBytes(await op('rsa-public', [key.data, signature]));
      const offset = k - emLen;
      for (let i = 0; i < offset; i++) if (fullEm[i] !== 0) return false;
      const em = Reflect.apply(typedArraySubarray, fullEm, [offset]);
      if (em[emLen - 1] !== 0xbc) return false;
      const unused = 8 * emLen - emBits;
      if ((em[0] & (0xff << (8 - unused))) !== 0) return false;
      const dbLen = emLen - hLen - 1;
      const maskedDB = Reflect.apply(typedArraySubarray, em, [0, dbLen]);
      const h = Reflect.apply(typedArraySubarray, em, [dbLen, dbLen + hLen]);
      const dbMask = await mgf1(hash, h, dbLen);
      const db = new Uint8Array(dbLen);
      for (let i = 0; i < dbLen; i++) db[i] = maskedDB[i] ^ dbMask[i];
      db[0] &= 0xff >>> unused;
      const psEnd = emLen - hLen - sLen - 2;
      for (let i = 0; i < psEnd; i++) if (db[i] !== 0) return false;
      if (db[psEnd] !== 0x01) return false;
      const salt = Reflect.apply(typedArraySubarray, db, [psEnd + 1]);
      const mHash = asBytes(await op('digest', [data], hash));
      const mPrime = new Uint8Array(8 + hLen + sLen);
      Reflect.apply(typedArraySet, mPrime, [mHash, 8]);
      Reflect.apply(typedArraySet, mPrime, [salt, 8 + hLen]);
      const h2 = asBytes(await op('digest', [mPrime], hash));
      return bytesEqual(h, h2);
    }

    async function rsaOaepCrypt(encrypt, algorithm, key, data) {
      const hash = key.internal.hash;
      const hLen = HASH_LENGTH[hash];
      const k = Math.ceil(key.internal.modulusLength / 8);
      const label = algorithm.label ?? new Uint8Array(0);
      if (encrypt) {
        if (key.type !== 'public') throw namedError('InvalidAccessError', 'RSA-OAEP encrypt requires a public key');
        if (data.length > k - 2 * hLen - 2) {
          throw namedError('OperationError', 'the data is too long for RSA-OAEP with this key and hash');
        }
        const lHash = asBytes(await op('digest', [label], hash));
        const dbLen = k - hLen - 1;
        const db = new Uint8Array(dbLen);
        Reflect.apply(typedArraySet, db, [lHash, 0]);
        db[dbLen - data.length - 1] = 0x01;
        Reflect.apply(typedArraySet, db, [data, dbLen - data.length]);
        const seed = randomBytes(hLen);
        const dbMask = await mgf1(hash, seed, dbLen);
        for (let i = 0; i < dbLen; i++) db[i] ^= dbMask[i];
        const seedMask = await mgf1(hash, db, hLen);
        for (let i = 0; i < hLen; i++) seed[i] ^= seedMask[i];
        const em = new Uint8Array(k);
        Reflect.apply(typedArraySet, em, [seed, 1]);
        Reflect.apply(typedArraySet, em, [db, 1 + hLen]);
        return op('rsa-public', [key.data, em]);
      }
      if (key.type !== 'private') throw namedError('InvalidAccessError', 'RSA-OAEP decrypt requires a private key');
      if (data.length !== k || k < 2 * hLen + 2 || bigOf(data) >= key.internal.n) {
        throw namedError('OperationError', 'the operation failed');
      }
      const lHash = asBytes(await op('digest', [label], hash));
      const em = asBytes(await op('rsa-private', [key.data, data]));
      const dbLen = k - hLen - 1;
      const maskedSeed = Reflect.apply(typedArraySubarray, em, [1, 1 + hLen]);
      const maskedDB = Reflect.apply(typedArraySubarray, em, [1 + hLen]);
      const seedMask = await mgf1(hash, maskedDB, hLen);
      const seed = new Uint8Array(hLen);
      for (let i = 0; i < hLen; i++) seed[i] = maskedSeed[i] ^ seedMask[i];
      const dbMask = await mgf1(hash, seed, dbLen);
      const db = new Uint8Array(dbLen);
      for (let i = 0; i < dbLen; i++) db[i] = maskedDB[i] ^ dbMask[i];
      let bad = em[0] !== 0 ? 1 : 0;
      for (let i = 0; i < hLen; i++) bad |= lHash[i] ^ db[i];
      let sepIndex = -1;
      for (let i = hLen; i < dbLen; i++) {
        if (sepIndex === -1) {
          if (db[i] === 0x01) sepIndex = i;
          else if (db[i] !== 0x00) bad = 1;
        }
      }
      if (bad !== 0 || sepIndex === -1) throw namedError('OperationError', 'the operation failed');
      return bufferOf(Reflect.apply(typedArraySlice, db, [sepIndex + 1]));
    }

    // ---------- EC (ECDSA / ECDH) ----------

    function checkCurve(name) {
      if (!(name in CURVES)) {
        throw namedError('NotSupportedError', 'the namedCurve "' + name + '" is not supported');
      }
      return CURVES[name];
    }

    function parseEcRaw(curve, bytes) {
      const c = CURVES[curve];
      if (bytes.length !== 1 + 2 * c.size || bytes[0] !== 0x04) {
        throw derError('invalid uncompressed EC public key');
      }
      const x = bigOf(Reflect.apply(typedArraySubarray, bytes, [1, 1 + c.size]));
      const y = bigOf(Reflect.apply(typedArraySubarray, bytes, [1 + c.size]));
      if (!ecIsOnCurve(curve, x, y)) throw derError('EC public key point is not on the curve');
      return Reflect.apply(typedArraySlice, bytes, []);
    }

    function parseEcSpki(curve, der) {
      const c = CURVES[curve];
      const st = { pos: 0, end: der.length };
      const seq = readTlv(der, st, 0x30);
      if (st.pos !== st.end) throw derError('trailing bytes after EC SPKI');
      const inner = { pos: 0, end: seq.length };
      const algId = readTlv(seq, inner, 0x30);
      const ap = { pos: 0, end: algId.length };
      if (!bytesEqual(readTlv(algId, ap, 0x06), Reflect.apply(typedArraySubarray, EC_PUB_OID, [2]))) {
        throw derError('not an EC SPKI');
      }
      if (!bytesEqual(readTlv(algId, ap, 0x06), Reflect.apply(typedArraySubarray, c.oid, [2])) || ap.pos !== ap.end) {
        throw derError('EC SPKI namedCurve does not match "' + curve + '"');
      }
      const bits = readTlv(seq, inner, 0x03);
      if (inner.pos !== inner.end || bits.length < 2 || bits[0] !== 0) {
        throw derError('invalid EC SPKI bit string');
      }
      return parseEcRaw(curve, Reflect.apply(typedArraySubarray, bits, [1]));
    }

    function parseEcPkcs8(curve, der) {
      const c = CURVES[curve];
      const st = { pos: 0, end: der.length };
      const seq = readTlv(der, st, 0x30);
      if (st.pos !== st.end) throw derError('trailing bytes after EC PKCS#8');
      const inner = { pos: 0, end: seq.length };
      const ver = readUnsignedInt(seq, inner);
      if (ver.length !== 1 || ver[0] !== 0) throw derError('unsupported PKCS#8 version');
      const algId = readTlv(seq, inner, 0x30);
      const ap = { pos: 0, end: algId.length };
      if (!bytesEqual(readTlv(algId, ap, 0x06), Reflect.apply(typedArraySubarray, EC_PUB_OID, [2]))) {
        throw derError('not an EC PKCS#8 key');
      }
      if (!bytesEqual(readTlv(algId, ap, 0x06), Reflect.apply(typedArraySubarray, c.oid, [2])) || ap.pos !== ap.end) {
        throw derError('EC PKCS#8 namedCurve does not match "' + curve + '"');
      }
      const ecPriv = readTlv(seq, inner, 0x04);
      if (inner.pos !== inner.end) throw derError('trailing bytes in EC PKCS#8');
      const ep = { pos: 0, end: ecPriv.length };
      const ecSeq = readTlv(ecPriv, ep, 0x30);
      if (ep.pos !== ep.end) throw derError('trailing bytes in ECPrivateKey');
      const kp = { pos: 0, end: ecSeq.length };
      const kv = readUnsignedInt(ecSeq, kp);
      if (kv.length !== 1 || kv[0] !== 1) throw derError('unsupported ECPrivateKey version');
      const dBytes = readTlv(ecSeq, kp, 0x04);
      if (dBytes.length !== c.size) throw derError('invalid EC private key length');
      const optCurve = tryTlv(ecSeq, kp, 0xa0);
      if (optCurve !== null) {
        const cp = { pos: 0, end: optCurve.length };
        if (!bytesEqual(readTlv(optCurve, cp, 0x06), Reflect.apply(typedArraySubarray, c.oid, [2])) || cp.pos !== cp.end) {
          throw derError('ECPrivateKey curve OID mismatch');
        }
      }
      const derived = ecPublicFromScalar(curve, bigOf(dBytes));
      const optPub = tryTlv(ecSeq, kp, 0xa1);
      if (optPub !== null) {
        const pp = { pos: 0, end: optPub.length };
        const bits = readTlv(optPub, pp, 0x03);
        if (pp.pos !== pp.end || bits.length < 2 || bits[0] !== 0) {
          throw derError('invalid ECPrivateKey publicKey');
        }
        if (!bytesEqual(Reflect.apply(typedArraySubarray, bits, [1]), derived.x963)) {
          throw derError('ECPrivateKey publicKey does not match d');
        }
      }
      if (kp.pos !== kp.end) throw derError('unexpected trailing fields in ECPrivateKey');
      return Reflect.apply(typedArraySlice, dBytes, []);
    }

    function makeEcAlgorithm(name) {
      const pubUsages = name === 'ECDSA' ? ['verify'] : [];
      const privUsages = name === 'ECDSA' ? ['sign'] : ['deriveKey', 'deriveBits'];
      const allUsages = [...pubUsages, ...privUsages];

      return {
        async generateKey(algorithm, extractable, usages) {
          const curve = algorithm.namedCurve;
          checkCurve(curve);
          checkUsagesAllowed(usages, allUsages, name);
          const pubU = usages.filter((u) => pubUsages.includes(u));
          const privU = usages.filter((u) => privUsages.includes(u));
          if (privU.length === 0) {
            throw namedError('SyntaxError', 'private key usages cannot be empty for ' + name);
          }
          const [x963Pub, rawD] = splitPair(await op('ec-generate', [], curve));
          const internal = { name, namedCurve: curve };
          return {
            publicKey: makeKey(internal, true, pubU, x963Pub, 'public'),
            privateKey: makeKey(internal, extractable, privU, rawD, 'private'),
          };
        },
        importKey(format, keyData, algorithm, extractable, usages) {
          const curve = algorithm.namedCurve;
          const c = checkCurve(curve);
          if (format === 'raw') {
            checkUsagesAllowed(usages, pubUsages, name);
            return makeKey({ name, namedCurve: curve }, extractable, usages, parseEcRaw(curve, keyData), 'public');
          }
          if (format === 'spki') {
            checkUsagesAllowed(usages, pubUsages, name);
            return makeKey({ name, namedCurve: curve }, extractable, usages, parseEcSpki(curve, keyData), 'public');
          }
          if (format === 'pkcs8') {
            checkUsagesAllowed(usages, privUsages, name);
            return makeKey({ name, namedCurve: curve }, extractable, usages, parseEcPkcs8(curve, keyData), 'private');
          }
          if (format === 'jwk') {
            if (keyData.kty !== 'EC') throw derError('the JWK\'s kty must be "EC"');
            if (keyData.crv !== curve) {
              throw derError('the JWK\'s crv is "' + keyData.crv + '", expected "' + curve + '"');
            }
            const isPriv = keyData.d !== undefined;
            checkUsagesAllowed(usages, isPriv ? privUsages : pubUsages, name);
            checkJwkCommon(keyData, usages, extractable, name === 'ECDSA' ? 'sig' : 'enc',
                           name === 'ECDSA' ? ECDSA_JWK_ALG[curve] : null);
            const xB = base64urlBigInt(keyData.x, 'x');
            const yB = base64urlBigInt(keyData.y, 'y');
            if (xB.length !== c.size || yB.length !== c.size) {
              throw derError('EC JWK coordinates have wrong length for ' + curve);
            }
            const x = bigOf(xB), y = bigOf(yB);
            if (!ecIsOnCurve(curve, x, y)) throw derError('EC JWK point is not on ' + curve);
            if (isPriv) {
              const dB = base64urlBigInt(keyData.d, 'd');
              if (dB.length !== c.size) throw derError('EC JWK d has wrong length for ' + curve);
              const pt = ecPublicFromScalar(curve, bigOf(dB));
              if (pt.x !== x || pt.y !== y) throw derError('EC JWK d does not match (x, y)');
              return makeKey({ name, namedCurve: curve }, extractable, usages, dB, 'private');
            }
            const x963 = new Uint8Array(1 + 2 * c.size);
            x963[0] = 0x04;
            Reflect.apply(typedArraySet, x963, [xB, 1]);
            Reflect.apply(typedArraySet, x963, [yB, 1 + c.size]);
            return makeKey({ name, namedCurve: curve }, extractable, usages, x963, 'public');
          }
          throw namedError('NotSupportedError', withArticle(name) + ' key cannot be imported as "' + format + '"');
        },
        exportKey(format, key) {
          const curve = key.internal.namedCurve;
          const c = CURVES[curve];
          if (format === 'raw') {
            if (key.type !== 'public') throw namedError('InvalidAccessError', 'only an EC public key can be exported as raw');
            return bufferOf(Reflect.apply(typedArraySlice, key.data, []));
          }
          if (format === 'spki') {
            if (key.type !== 'public') throw namedError('InvalidAccessError', 'only a public key can be exported as spki');
            return bufferOf(concat([c.spkiPrefix, key.data]));
          }
          if (format === 'pkcs8') {
            if (key.type !== 'private') throw namedError('InvalidAccessError', 'only a private key can be exported as pkcs8');
            const pt = ecPublicFromScalar(curve, bigOf(key.data));
            const ecPriv = derSeq([
              encodeDerInt(new Uint8Array([1])),
              encodeTlv(0x04, key.data),
              encodeTlv(0xa1, derBitString(pt.x963)),
            ]);
            return bufferOf(derSeq([
              encodeDerInt(new Uint8Array([0])),
              derSeq([EC_PUB_OID, c.oid]),
              encodeTlv(0x04, ecPriv),
            ]));
          }
          if (format === 'jwk') {
            if (key.type === 'public') {
              return {
                crv: curve,
                ext: key.extractable,
                key_ops: key.usages.slice(),
                kty: 'EC',
                x: base64urlEncode(Reflect.apply(typedArraySubarray, key.data, [1, 1 + c.size])),
                y: base64urlEncode(Reflect.apply(typedArraySubarray, key.data, [1 + c.size])),
              };
            }
            const pt = ecPublicFromScalar(curve, bigOf(key.data));
            return {
              crv: curve,
              d: base64urlEncode(key.data),
              ext: key.extractable,
              key_ops: key.usages.slice(),
              kty: 'EC',
              x: base64urlEncode(pt.xBytes),
              y: base64urlEncode(pt.yBytes),
            };
          }
          throw namedError('NotSupportedError', withArticle(name) + ' key cannot be exported as "' + format + '"');
        },
      };
    }

    async function ecdsaSign(algorithm, key, data) {
      if (key.type !== 'private') throw namedError('InvalidAccessError', 'ECDSA sign requires a private key');
      return op('ec-sign', [key.data, data], key.internal.namedCurve + '|' + algorithm.hash);
    }

    async function ecdsaVerify(algorithm, key, signature, data) {
      if (key.type !== 'public') throw namedError('InvalidAccessError', 'ECDSA verify requires a public key');
      const res = asBytes(await op('ec-verify', [key.data, signature, data],
                                   key.internal.namedCurve + '|' + algorithm.hash));
      return res[0] === 1;
    }

    const ecdhAlg = {
      ...makeEcAlgorithm('ECDH'),
      async deriveBits(algorithm, key, length) {
        if (key.type !== 'private') throw namedError('InvalidAccessError', 'ECDH requires a private baseKey');
        const peer = algorithm.public;
        if (peer.type !== 'public' || peer.internal.name !== 'ECDH' ||
            peer.internal.namedCurve !== key.internal.namedCurve) {
          throw namedError('InvalidAccessError', 'ECDH public must be a public ECDH key on the same curve');
        }
        const secret = asBytes(await op('ec-ecdh', [key.data, peer.data], key.internal.namedCurve));
        if (length === null) return bufferOf(secret);
        if (length > secret.length * 8) {
          throw namedError('OperationError', 'ECDH shared secret is shorter than ' + length + ' bits');
        }
        return bufferOf(Reflect.apply(typedArraySlice, secret, [0, Math.ceil(length / 8)]));
      },
      getKeyLength: () => null,
    };

    const DICTIONARIES = {
      RsaHashedKeyGenParams: [['hash', 'hash', true], ['modulusLength', 'unsigned long', true],
                              ['publicExponent', 'BigInteger', true]],
      RsaHashedImportParams: [['hash', 'hash', true]],
      RsaPssParams: [['saltLength', 'unsigned long', true]],
      RsaOaepParams: [['label', 'BufferSource', false]],
      EcKeyGenParams: [['namedCurve', 'DOMString', true]],
      EcKeyImportParams: [['namedCurve', 'DOMString', true]],
      EcdsaParams: [['hash', 'hash', true]],
      EcdhKeyDeriveParams: [['public', 'CryptoKey', true]],
    };

    const REGISTRY = {
      encrypt: { 'RSA-OAEP': 'RsaOaepParams' },
      decrypt: { 'RSA-OAEP': 'RsaOaepParams' },
      sign: { 'RSASSA-PKCS1-v1_5': 'Algorithm', 'RSA-PSS': 'RsaPssParams', 'ECDSA': 'EcdsaParams' },
      verify: { 'RSASSA-PKCS1-v1_5': 'Algorithm', 'RSA-PSS': 'RsaPssParams', 'ECDSA': 'EcdsaParams' },
      generateKey: {
        'RSASSA-PKCS1-v1_5': 'RsaHashedKeyGenParams',
        'RSA-PSS': 'RsaHashedKeyGenParams',
        'RSA-OAEP': 'RsaHashedKeyGenParams',
        'ECDSA': 'EcKeyGenParams',
        'ECDH': 'EcKeyGenParams',
      },
      importKey: {
        'RSASSA-PKCS1-v1_5': 'RsaHashedImportParams',
        'RSA-PSS': 'RsaHashedImportParams',
        'RSA-OAEP': 'RsaHashedImportParams',
        'ECDSA': 'EcKeyImportParams',
        'ECDH': 'EcKeyImportParams',
      },
      deriveBits: { 'ECDH': 'EcdhKeyDeriveParams' },
    };

    const ALGORITHMS = {
      'RSASSA-PKCS1-v1_5': makeRsaAlgorithm('RSASSA-PKCS1-v1_5'),
      'RSA-PSS': makeRsaAlgorithm('RSA-PSS'),
      'RSA-OAEP': makeRsaAlgorithm('RSA-OAEP'),
      'ECDSA': makeEcAlgorithm('ECDSA'),
      'ECDH': ecdhAlg,
    };

    const SIGNERS = {
      'RSASSA-PKCS1-v1_5': (_alg, k, data) => rsaPkcs1Sign(k, data),
      'RSA-PSS': rsaPssSign,
      'ECDSA': ecdsaSign,
    };

    const VERIFIERS = {
      'RSASSA-PKCS1-v1_5': (_alg, k, sig, data) => rsaPkcs1Verify(k, sig, data),
      'RSA-PSS': rsaPssVerify,
      'ECDSA': ecdsaVerify,
    };

    return {
      ASYM_ALGS, RSA_ALGS, EC_ALGS, DICTIONARIES, REGISTRY, ALGORITHMS,
      SIGNERS, VERIFIERS, rsaOaepCrypt,
      helpers: {
        hexBytes, bytesEqual, derError, readTlv, tryTlv, readUnsignedInt,
        base64urlBigInt, checkJwkCommon, splitPair, mod, modPow,
      },
    };
  };
})
