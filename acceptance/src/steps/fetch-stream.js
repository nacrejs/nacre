// Reading while downloading: response.body.
//
// Two parts. The first half needs no network: the body of a self-constructed Response, the rules
// for locking and "already read", every error case, and that the members not implemented really
// don't exist. The second half runs against the local test server
// (acceptance/scripts/test-server.mjs): a public test site can't control how the chunks are sent or
// when the connection drops, and can't show whether "the client really stopped".
//
// If the server isn't running, the whole second half is skipped with one unverified line; it
// doesn't count as a failure.
//
// TextDecoder isn't used, so this step doesn't depend on it: ASCII uses String.fromCharCode, UTF-8
// borrows Blob's text().

import { collectGarbage, iosMajor, isSimulator } from '../support.js';
import { TEST_SERVER_ORIGIN } from '../test-server-config.js';

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {Uint8Array} bytes */
const ascii = (bytes) => String.fromCharCode(...bytes);

/** A value written as a comparable string; when rejected, 'rejected: ' plus the exception's name.
 *  @param {() => unknown} fn */
async function outcome(fn) {
  try { return await fn(); }
  catch (err) { return 'rejected: ' + (err instanceof Error ? err.name : String(err)); }
}

/** The synchronous kind: if it throws, the exception's name.
 *  @param {() => unknown} fn */
function thrown(fn) {
  try { fn(); return '没抛'; }
  catch (err) { return err instanceof Error ? err.name : String(err); }
}

/**
 * Awaits a Promise, but not forever: when the other end doesn't behave as expected, this step must
 * still be able to move on.
 * @template T
 * @param {Promise<T>} promise
 * @param {number} ms
 * @returns {Promise<T>}
 */
function within(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error('等了 ' + ms + ' ms 没有结果');
      err.name = 'Stuck';
      reject(err);
    }, ms);
    promise.then((value) => { clearTimeout(timer); resolve(value); },
                 (err) => { clearTimeout(timer); reject(err); });
  });
}

/** Used where body is certainly not null, which also tells the type checker so.
 *  @param {Response} res */
function bodyOf(res) {
  if (res.body === null) throw new Error('这个响应的 body 是 null');
  return res.body;
}

/** Reads a stream to the end and returns every chunk.
 *  @param {ReadableStream} stream */
async function readAll(stream) {
  const reader = stream.getReader();
  /** @type {Uint8Array[]} */
  const chunks = [];
  for (;;) {
    const { done, value } = await within(reader.read(), 15000);
    if (done) break;
    chunks.push(value);
  }
  return chunks;
}

/** @param {Uint8Array[]} chunks */
function concat(chunks) {
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.byteLength, 0));
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.byteLength; }
  return out;
}

/**
 * What the test server's /chunks sends: every byte of chunk i is 'a' + i % 26.
 * Returns the first position that doesn't match, -1 if all match. Doesn't assume the received
 * chunks are the same size as the ones sent.
 * @param {Uint8Array} bytes
 * @param {number} size the server's chunk size
 */
function firstMismatch(bytes, size) {
  for (let k = 0; k < bytes.length; k++) {
    if (bytes[k] !== 97 + (Math.floor(k / size) % 26)) return k;
  }
  return -1;
}

/**
 * @param {import("../main.js").StepContext} ctx
 * @returns {Promise<void>} resolves when this whole step is done
 */
export function stepFetchStream(ctx) {
  const { assert } = ctx;
  ctx.section('边下边读：response.body（没有界面，看日志）', 8);

  /**
   * Runs group by group: a group that throws midway records one failure, and the following groups
   * run as usual.
   * @param {string} name
   * @param {() => Promise<void>} fn
   */
  const group = async (name, fn) => {
    try {
      await fn();
    } catch (err) {
      console.log('  ✗ body 流：「' + name + '」这一组中途抛了，它后面的断言没跑: ' +
                  (err instanceof Error ? err.name + ': ' + err.message : String(err)));
    }
  };

  // =====================================================================
  // The part that needs no network
  const local = async () => {
    console.log('  --- body 流：有哪些东西、没有哪些 ---');
    await group('形状', async () => {
      assert('body 流：ReadableStream 是全局的类', typeof ReadableStream, 'function');
      assert('body 流：ReadableStreamDefaultReader 是全局的类', typeof ReadableStreamDefaultReader, 'function');
      // @ts-expect-error streams can't be constructed yet
      assert('body 流：new ReadableStream() 抛 TypeError', thrown(() => new ReadableStream()), 'TypeError');
      assert('body 流：那句报错说的是还不能自己造',
             (() => {
               // @ts-expect-error same as above
               try { new ReadableStream(); return ''; }
               catch (err) { return /** @type {Error} */ (err).message.includes('cannot be constructed'); }
             })(), true);

      // Members this step doesn't implement are "absent", not "present but throwing when called"
      const proto = /** @type {any} */ (ReadableStream.prototype);
      assert('body 流：没有 pipeTo', 'pipeTo' in proto, false);
      assert('body 流：没有 pipeThrough', 'pipeThrough' in proto, false);
      assert('body 流：没有 tee', 'tee' in proto, false);
      assert('body 流：没有 ReadableStream.from', 'from' in ReadableStream, false);
      const globals = /** @type {any} */ (globalThis);
      assert('body 流：没有 WritableStream', typeof globals.WritableStream, 'undefined');
      assert('body 流：没有 TransformStream', typeof globals.TransformStream, 'undefined');
      assert('body 流：没有 ReadableStreamBYOBReader', typeof globals.ReadableStreamBYOBReader, 'undefined');
      assert('body 流：没有 EventSource', typeof globals.EventSource, 'undefined');
      assert('body 流：Request 上没有 body', 'body' in Request.prototype, false);
      assert('body 流：Response 上没有 clone', 'clone' in Response.prototype, false);
      assert('body 流：getReader({ mode: "byob" }) 抛 TypeError',
             thrown(() => /** @type {any} */ (bodyOf(new Response('x')))
               .getReader({ mode: 'byob' })), 'TypeError');
      assert('body 流：getReader(undefined) 和不带参数一样',
             /** @type {any} */ (bodyOf(new Response('x'))).getReader(undefined) instanceof
               ReadableStreamDefaultReader, true);
      assert('body 流：Symbol.asyncIterator 和 values 是同一个函数',
             proto[Symbol.asyncIterator] === proto.values, true);
    });

    console.log('  --- body 流：自己构造的 Response ---');
    await group('自己构造的 Response', async () => {
      const res = new Response('abc');
      const stream = bodyOf(res);
      assert('body 流：new Response("abc").body 是 ReadableStream', stream instanceof ReadableStream, true);
      assert('body 流：每次读 body 是同一个对象', res.body === stream, true);
      assert('body 流：一开始没锁', stream.locked, false);
      assert('body 流：一开始 bodyUsed 是 false', res.bodyUsed, false);
      assert('body 流：new Response() 的 body 是 null', new Response().body, null);
      assert('body 流：new Response(null) 的 body 是 null', new Response(null).body, null);

      const reader = stream.getReader();
      assert('body 流：getReader() 给的是 ReadableStreamDefaultReader',
             reader instanceof ReadableStreamDefaultReader, true);
      assert('body 流：拿了读取器之后 locked', stream.locked, true);
      assert('body 流：只拿读取器不算读过', res.bodyUsed, false);

      const first = await reader.read();
      assert('body 流：第一次 read 的 done', first.done, false);
      assert('body 流：value 是 Uint8Array', first.value instanceof Uint8Array, true);
      assert('body 流：内容一块给完', first.value ? ascii(first.value) : '', 'abc');
      assert('body 流：这一块占满它自己的缓冲区',
             first.value ? first.value.byteOffset === 0 &&
               first.value.byteLength === first.value.buffer.byteLength : false, true);
      assert('body 流：read 过之后 bodyUsed', res.bodyUsed, true);

      const second = await reader.read();
      assert('body 流：读完之后 done 是 true', second.done, true);
      assert('body 流：读完之后 value 是 undefined', second.value, undefined);
      assert('body 流：读完之后 closed 兑现成 undefined', await outcome(() => reader.closed), undefined);
      assert('body 流：读完之后再读还是 done', (await reader.read()).done, true);

      // Other sources
      const raw = new Uint8Array([0, 255, 16, 128]);
      assert('body 流：body 是类型数组',
             (await readAll(bodyOf(new Response(raw)))).map((c) => c.join(',')).join('|'), '0,255,16,128');
      assert('body 流：body 是 Blob',
             ascii(concat(await readAll(bodyOf(new Response(new Blob(['from ', 'blob'])))))), 'from blob');
      assert('body 流：body 是中文，给的是 UTF-8 的字节',
             concat(await readAll(bodyOf(new Response('第')))).join(','), '231,172,172');

      // Empty string: there is a body, it just has no content
      const empty = new Response('');
      const emptyReader = bodyOf(empty).getReader();
      assert('body 流：空串的 body 不是 null', empty.body !== null, true);
      assert('body 流：空串第一次 read 就是 done', (await emptyReader.read()).done, true);
      assert('body 流：空串读过也算 bodyUsed', empty.bodyUsed, true);

      // The chunk read out is independent: changing it doesn't affect the Blob
      const blob = new Blob(['hello']);
      const chunk = (await readAll(bodyOf(new Response(blob))))[0];
      chunk[0] = 0x58;
      assert('body 流：改了读出来的块，Blob 的内容不变', await blob.text(), 'hello');

      // Two reads issued at once: each gets its own, in order
      const twice = bodyOf(new Response('ab')).getReader();
      const [a, b] = await Promise.all([twice.read(), twice.read()]);
      assert('body 流：连着调两次 read，第一次拿到内容', a.value ? ascii(a.value) : '', 'ab');
      assert('body 流：连着调两次 read，第二次是 done', b.done, true);
    });

    console.log('  --- body 流：锁和读过的规则 ---');
    await group('锁和读过', async () => {
      // Locked, not read yet
      const res = new Response('abc');
      const stream = bodyOf(res);
      const reader = stream.getReader();
      assert('body 流：锁住时 text() 被拒', await outcome(() => res.text()), 'rejected: TypeError');
      assert('body 流：锁住时 arrayBuffer() 被拒', await outcome(() => res.arrayBuffer()), 'rejected: TypeError');
      assert('body 流：锁住时 json() 被拒', await outcome(() => res.json()), 'rejected: TypeError');
      assert('body 流：锁住时 blob() 被拒', await outcome(() => res.blob()), 'rejected: TypeError');
      assert('body 流：被拒的读法不算读过', res.bodyUsed, false);
      assert('body 流：锁住时再 getReader() 抛', thrown(() => stream.getReader()), 'TypeError');
      assert('body 流：锁住时 new ReadableStreamDefaultReader(流) 抛',
             thrown(() => new ReadableStreamDefaultReader(stream)), 'TypeError');
      assert('body 流：锁住时 stream.cancel() 被拒', await outcome(() => stream.cancel()), 'rejected: TypeError');
      assert('body 流：锁住时 for await 被拒',
             await outcome(async () => { for await (const c of stream) void c; }), 'rejected: TypeError');

      // After releasing, a body not read yet can still be read whole
      reader.releaseLock();
      assert('body 流：releaseLock 之后不再 locked', stream.locked, false);
      assert('body 流：放开之后（没读过）text() 照常', await outcome(() => res.text()), 'abc');
      assert('body 流：text() 之后 body 是锁住的', stream.locked, true);
      assert('body 流：text() 之后 bodyUsed', res.bodyUsed, true);
      assert('body 流：text() 之后 getReader() 抛', thrown(() => stream.getReader()), 'TypeError');

      // A released reader
      assert('body 流：放开的读取器 read() 被拒', await outcome(() => reader.read()), 'rejected: TypeError');
      assert('body 流：放开的读取器 closed 被拒', await outcome(() => reader.closed), 'rejected: TypeError');
      assert('body 流：放开的读取器 cancel() 被拒', await outcome(() => reader.cancel()), 'rejected: TypeError');
      assert('body 流：releaseLock 第二次不抛', thrown(() => reader.releaseLock()), '没抛');

      // Read one chunk, then release: the four whole-body read methods can no longer be used
      const partial = new Response('abc');
      const partialReader = bodyOf(partial).getReader();
      await partialReader.read();
      partialReader.releaseLock();
      assert('body 流：读过一块再放开，text() 被拒', await outcome(() => partial.text()), 'rejected: TypeError');
      assert('body 流：那句报错和以前「读过第二次」是同一句',
             await partial.text().then(() => '', (err) => err.message), 'Body has already been read');

      // After one of the four read methods has been called, taking body for the first time gives a
      // locked stream
      const consumed = new Response('abc');
      const pending = consumed.arrayBuffer();
      assert('body 流：arrayBuffer() 一调用 body 就是锁住的', bodyOf(consumed).locked, true);
      assert('body 流：arrayBuffer() 一调用就算读过', consumed.bodyUsed, true);
      assert('body 流：arrayBuffer() 的结果不受影响', (await pending).byteLength, 3);
      assert('body 流：arrayBuffer() 之后 getReader() 抛', thrown(() => bodyOf(consumed).getReader()), 'TypeError');
      assert('body 流：arrayBuffer() 之后 stream.cancel() 被拒',
             await outcome(() => bodyOf(consumed).cancel()), 'rejected: TypeError');

      // body only touched (not locked, not read): the four read methods work as usual
      const touched = new Response('abc');
      void touched.body;
      assert('body 流：只取过 body 不影响 text()', await outcome(() => touched.text()), 'abc');

      // A response without a body is unchanged
      const none = new Response();
      assert('body 流：没有 body 时 text() 还是空串', await outcome(() => none.text()), '');
      assert('body 流：没有 body 时 bodyUsed 保持 false', none.bodyUsed, false);

      // Releasing while a read is pending: that read is rejected and no content is lost
      const racing = new Response('abc');
      const racingStream = bodyOf(racing);
      const early = racingStream.getReader();
      const waiting = early.read();
      early.releaseLock();
      assert('body 流：有 read 在等时放开，那个 read 被拒', await outcome(() => waiting), 'rejected: TypeError');
      const late = racingStream.getReader();
      const kept = await late.read();
      assert('body 流：换一个读取器，内容还在', kept.value ? ascii(kept.value) : '', 'abc');
      assert('body 流：换的读取器接着读到头', (await late.read()).done, true);

      assert('body 流：new ReadableStreamDefaultReader(流) 等于 getReader()',
             await outcome(async () => {
               const made = new ReadableStreamDefaultReader(bodyOf(new Response('made')));
               const got = await made.read();
               return got.value ? ascii(got.value) : '';
             }), 'made');
      assert('body 流：new ReadableStreamDefaultReader(不是流) 抛',
             thrown(() => new ReadableStreamDefaultReader(/** @type {any} */ ({}))), 'TypeError');
    });

    console.log('  --- body 流：cancel ---');
    await group('cancel', async () => {
      const res = new Response('abc');
      const reader = bodyOf(res).getReader();
      assert('body 流：reader.cancel() 兑现成 undefined', await outcome(() => reader.cancel('不要了')), undefined);
      assert('body 流：cancel 之后 read 是 done', (await reader.read()).done, true);
      assert('body 流：cancel 之后 closed 兑现', await outcome(() => reader.closed), undefined);
      assert('body 流：cancel 也算读过', res.bodyUsed, true);
      assert('body 流：cancel 之后 text() 被拒', await outcome(() => res.text()), 'rejected: TypeError');
      assert('body 流：cancel 第二次照样兑现', await outcome(() => reader.cancel()), undefined);

      const direct = new Response('abc');
      assert('body 流：没锁时 stream.cancel() 兑现', await outcome(() => bodyOf(direct).cancel()), undefined);
      assert('body 流：stream.cancel() 也算读过', direct.bodyUsed, true);
      assert('body 流：stream.cancel() 之后读是 done',
             (await bodyOf(direct).getReader().read()).done, true);

      // cancel while a read is pending: that read ends with done, it isn't rejected
      const racing = bodyOf(new Response('abc')).getReader();
      const waiting = racing.read();
      await racing.cancel();
      assert('body 流：cancel 时在等的 read 以 done 结束', (await waiting).done, true);
    });

    console.log('  --- body 流：for await ---');
    await group('for await', async () => {
      const res = new Response('abc');
      const stream = bodyOf(res);
      /** @type {string[]} */
      const seen = [];
      for await (const chunk of stream) seen.push(ascii(chunk));
      assert('body 流：for await 拿到每一块', seen.join('|'), 'abc');
      assert('body 流：for await 走完之后不再 locked', stream.locked, false);
      assert('body 流：for await 走完之后 bodyUsed', res.bodyUsed, true);

      // Locked during the loop
      const during = bodyOf(new Response('abc'));
      let lockedInside = false;
      for await (const chunk of during) { void chunk; lockedInside = during.locked; }
      assert('body 流：for await 期间是 locked', lockedInside, true);

      // Using the iterator by hand
      const manual = bodyOf(new Response('abc'));
      const it = manual.values();
      assert('body 流：values() 一调用就锁住', manual.locked, true);
      const step = await it.next();
      assert('body 流：迭代器的 next 给出一块', step.done ? '' : ascii(step.value), 'abc');
      assert('body 流：迭代器到头', (await it.next()).done, true);
      assert('body 流：迭代器到头之后放开了锁', manual.locked, false);

      // return before any next: it must still cancel the stream and release the lock
      const unused = new Response('abc');
      const unusedIt = bodyOf(unused).values();
      const returned = unusedIt.return ? await unusedIt.return('提前走') : { done: false, value: undefined };
      assert('body 流：迭代器 return 的 done', returned.done, true);
      assert('body 流：迭代器 return 把值带回来', returned.value, '提前走');
      assert('body 流：迭代器 return 之后放开了锁', bodyOf(unused).locked, false);
      assert('body 流：迭代器 return 把流取消了（之后读是 done）',
             (await bodyOf(unused).getReader().read()).done, true);
    });
  };

  // =====================================================================
  // The part against the local test server
  const origin = TEST_SERVER_ORIGIN;
  // Names in /stats are different every run: the server doesn't restart with the App, so stats left
  // over from a previous run don't count. It isn't part of the assertion names
  const run = Date.now().toString(36);

  /**
   * The test server's stats for one response.
   * @typedef {{ found: boolean, bytesSent: number, chunksSent: number, blocked: boolean,
   *             finished: boolean, closed: boolean }} ServerStats
   */
  /**
   * @param {string} id
   * @returns {Promise<ServerStats>}
   */
  const stats = async (id) => {
    const res = await within(fetch(origin + '/stats?id=' + id + '-' + run), 5000);
    return res.json();
  };

  /**
   * Waits until the server sees this response's connection close.
   *
   * After a request is stopped the system doesn't necessarily close the connection right away:
   * measured on a real iPhone, after cancel the server never saw the connection close until it next
   * sent data and found the connection gone. So wherever this is used, the server keeps sending
   * after the request is stopped (the nonstop /endless, or /chunks sending a chunk every so often,
   * with enough chunks). What it sees is "the request really stopped": the server sends again and
   * finds the connection is no longer there.
   * @param {string} id
   * @param {number} ms
   */
  const serverSawClose = async (id, ms) => {
    const t0 = performance.now();
    for (;;) {
      const s = await stats(id);
      if (s.found && s.closed && !s.finished) return true;
      if (performance.now() - t0 > ms) return false;
      await sleep(100);
    }
  };

  const remote = async () => {
    console.log('  --- body 流：一块一块到 ---');
    await group('分块到达', async () => {
      const t0 = performance.now();
      const res = await within(fetch(origin + '/chunks?count=5&size=1000&interval=150'), 5000);
      assert('body 流：网络响应的 body 是 ReadableStream', res.body instanceof ReadableStream, true);
      assert('body 流：分块传输的响应没有 Content-Length', res.headers.get('content-length'), null);
      const reader = bodyOf(res).getReader();
      /** @type {Uint8Array[]} */
      const chunks = [];
      /** @type {number[]} */
      const times = [];
      for (;;) {
        const { done, value } = await within(reader.read(), 5000);
        if (done) break;
        chunks.push(value);
        times.push(performance.now() - t0);
      }
      const all = concat(chunks);
      const spread = times.length > 0 ? times[times.length - 1] - times[0] : 0;
      console.log('    收到 ' + chunks.length + ' 块，大小 ' + chunks.map((c) => c.byteLength).join('/') +
                  '，到达时刻 ' + times.map((t) => Math.round(t)).join('/') + ' ms');
      assert('body 流：总共 5000 字节', all.byteLength, 5000);
      assert('body 流：内容和顺序对得上', firstMismatch(all, 1000), -1);
      assert('body 流：每一块都不是空的', chunks.every((c) => c.byteLength > 0), true);
      assert('body 流：不是攒到最后一次给的（至少分两次）', chunks.length >= 2, true);
      // The server's first and last chunks are 600 ms apart. If nothing were delivered until the
      // download finished, the difference would be near 0
      assert('body 流：第一块比最后一块早到 300 ms 以上', spread >= 300, true);
      assert('body 流：读到头之后 closed 兑现', await outcome(() => within(reader.closed, 2000)), undefined);
      assert('body 流：读到头之后 bodyUsed', res.bodyUsed, true);
    });

    await group('带 Content-Length，自己算进度', async () => {
      const res = await within(fetch(origin + '/chunks?count=4&size=2000&interval=50&length=1'), 5000);
      const total = Number(res.headers.get('content-length'));
      assert('body 流：带 Content-Length 的响应读得到它', total, 8000);
      let received = 0;
      /** @type {number[]} */
      const progress = [];
      for await (const chunk of bodyOf(res)) {
        received += chunk.byteLength;
        progress.push(received / total);
      }
      console.log('    进度：' + progress.map((p) => Math.round(p * 100) + '%').join(' → '));
      assert('body 流：已读字节数加起来等于 Content-Length', received, 8000);
      assert('body 流：进度是递增的', progress.every((p, i) => i === 0 || p > progress[i - 1]), true);
      assert('body 流：进度最后到 1', progress[progress.length - 1], 1);
    });

    console.log('  --- body 流：fetch() 什么时候兑现 ---');
    // The system's networking library only hands up the response headers once the first byte of the
    // body arrives, so when the server "sends the headers first and the body a while later",
    // fetch() resolves when the first chunk of the body arrives, not when the headers do. Measured
    // on the iOS 27.2 simulator: 708 ms / 708 ms (the server sent the body 700 ms after the
    // headers); a native probe on macOS measured the same.
    //
    // So this **doesn't assert** that fetch() comes before the body: it asserts the half that
    // certainly holds and logs both moments. The cases below (a different type, with a length, one
    // byte sent first) are only logged too, on lines starting with "[量]", for later comparison
    /**
     * Sends a request and measures when fetch() resolves and when each chunk arrives (milliseconds
     * since the request was sent).
     * @param {string} label
     * @param {string} query
     */
    const timing = async (label, query) => {
      const t0 = performance.now();
      const res = await within(fetch(origin + '/chunks?' + query), 5000);
      const settledAt = performance.now() - t0;
      /** @type {Uint8Array[]} */
      const chunks = [];
      /** @type {number[]} */
      const times = [];
      const reader = bodyOf(res).getReader();
      for (;;) {
        const { done, value } = await within(reader.read(), 5000);
        if (done) break;
        chunks.push(value);
        times.push(performance.now() - t0);
      }
      // Print the type: an old version of the test server doesn't recognize the type parameter, and
      // then this line isn't measuring the case it names
      console.log('    [量] ' + label + '（' + res.headers.get('content-type') +
                  (res.headers.get('x-content-type-options') === null ? '，允许猜类型' : '') +
                  '）：fetch() 兑现 ' + Math.round(settledAt) + ' ms，各块 ' +
                  times.map((t, i) => chunks[i].byteLength + ' 字节@' + Math.round(t) + ' ms').join('、'));
      return { settledAt, chunks, times };
    };
    await group('fetch() 什么时候兑现', async () => {
      // Response headers sent immediately, body only 700 ms later
      const late = await timing('头发出 700 ms 后才有内容', 'count=1&size=10&delay=700');
      assert('body 流：fetch() 兑现不晚于第一块内容到达', late.settledAt <= late.times[0], true);
      assert('body 流：内容没到时 read 一直等着', late.times[0] >= 600, true);
      assert('body 流：等到的那一块', ascii(concat(late.chunks)), 'aaaaaaaaaa');
      assert('body 流：只来了这一块', late.chunks.length, 1);

      // Send 1 byte first, then another 1 byte 700 ms later
      const early = await timing('先发 1 字节，700 ms 后再发 1 字节', 'count=2&size=1&interval=700');
      assert('body 流：先发的 1 个字节和后发的都读得到', ascii(concat(early.chunks)), 'ab');
      assert('body 流：后发的那个字节不会提前到', early.times[early.times.length - 1] >= 600, true);

      // The following are only measured, not asserted
      await timing('头发出 700 ms 后才有内容，带 Content-Length', 'count=1&size=10&delay=700&length=1');
      await timing('头发出 700 ms 后才有内容', 'count=1&size=10&delay=700&type=text/event-stream');
      await timing('先发 1 字节，700 ms 后再发 1 字节', 'count=2&size=1&interval=700&type=text/event-stream');
      await timing('先发 1 字节，700 ms 后再发 1 字节', 'count=2&size=1&interval=700&type=text/plain');
      await timing('先发 1 字节，700 ms 后再发 1 字节', 'count=2&size=1&interval=700&type=text/plain&sniff=1');
      await timing('先发 512 字节，700 ms 后再发 512 字节', 'count=2&size=512&interval=700&type=text/plain&sniff=1');
    });

    console.log('  --- body 流：没有内容的响应、原来的四种读法 ---');
    await group('没有内容的响应', async () => {
      const head = await within(fetch(origin + '/chunks?count=2&size=8&length=1', { method: 'HEAD' }), 5000);
      assert('body 流：HEAD 的响应 body 是 null', head.body, null);
      assert('body 流：HEAD 的响应 Content-Length 照样读得到', head.headers.get('content-length'), '16');
      assert('body 流：HEAD 的响应 text() 是空串', await outcome(() => head.text()), '');
      assert('body 流：HEAD 的响应读了也不算 bodyUsed', head.bodyUsed, false);
      const none = await within(fetch(origin + '/status?code=204'), 5000);
      assert('body 流：204 的 status', none.status, 204);
      assert('body 流：204 的响应 body 是 null', none.body, null);
      assert('body 流：204 的响应 arrayBuffer() 是 0 字节',
             await outcome(async () => (await none.arrayBuffer()).byteLength), 0);

      // Reusing one long-lived signal across bodyless, failed, read, and canceled fetches must still abort active streams cleanly
      const sharedCtrl = new AbortController();
      await within(fetch(origin + '/status?code=204', { signal: sharedCtrl.signal }), 5000);
      await within(fetch(origin + '/chunks?count=1&size=4', { method: 'HEAD', signal: sharedCtrl.signal }), 5000);
      try {
        await within(fetch('http://127.0.0.1:1/fail', { signal: sharedCtrl.signal }), 5000);
      } catch {
        // Expected network failure
      }
      assert('复用 signal 跑完无 body 与失败请求后 text() 照常',
             await within((await fetch(origin + '/chunks?count=2&size=4', { signal: sharedCtrl.signal })).text(), 5000),
             'aaaabbbb');
      const liveStream = await within(fetch(origin + '/endless?size=4096&interval=100', { signal: sharedCtrl.signal }), 5000);
      const liveReader = bodyOf(liveStream).getReader();
      assert('复用 signal 在进行中流先读出第一块', (await within(liveReader.read(), 5000)).done, false);
      sharedCtrl.abort();
      assert('复用 signal 最后 abort 仍准确中止进行中流', await outcome(() => within(liveReader.read(), 5000)), 'rejected: AbortError');
    });

    await group('原来的四种读法', async () => {
      const url = origin + '/chunks?count=3&size=4&interval=30';
      const viaText = await within(fetch(url), 5000);
      assert('body 流：没碰 body 时 text() 照常', await outcome(() => within(viaText.text(), 5000)), 'aaaabbbbcccc');
      assert('body 流：网络响应 text() 之后 body 是锁住的', bodyOf(viaText).locked, true);
      const viaBuffer = await within(fetch(url), 5000);
      void viaBuffer.body;
      assert('body 流：只取过 body 不影响 arrayBuffer()',
             await outcome(async () => (await within(viaBuffer.arrayBuffer(), 5000)).byteLength), 12);
      const viaBlob = await within(fetch(url), 5000);
      assert('body 流：blob() 照常', await outcome(async () => (await within(viaBlob.blob(), 5000)).size), 12);
      // After one chunk has been read, the four read methods can no longer be used
      const mixed = await within(fetch(url), 5000);
      const reader = bodyOf(mixed).getReader();
      await within(reader.read(), 5000);
      reader.releaseLock();
      assert('body 流：网络响应读过一块之后 text() 被拒', await outcome(() => mixed.text()), 'rejected: TypeError');
      await bodyOf(mixed).cancel();
    });

    console.log('  --- body 流：按行切服务端推过来的文本 ---');
    await group('按行切', async () => {
      const res = await within(fetch(origin + '/lines?count=4&interval=60'), 5000);
      /** @type {number[]} */
      let rest = [];
      /** @type {{ n: number, text: string }[]} */
      const lines = [];
      let pieces = 0;
      for await (const chunk of bodyOf(res)) {
        pieces++;
        // The server deliberately splits every line in the middle of a Chinese character's three
        // bytes. So find newlines by byte first, and decode once a whole line is collected
        rest = rest.concat(Array.from(chunk));
        for (let nl = rest.indexOf(10); nl >= 0; nl = rest.indexOf(10)) {
          const line = new Uint8Array(rest.slice(0, nl));
          rest = rest.slice(nl + 1);
          lines.push(JSON.parse(await new Blob([line]).text()));
        }
      }
      console.log('    分 ' + pieces + ' 块到，拼出 ' + lines.length + ' 行');
      assert('body 流：拼出四行，顺序对', lines.map((l) => l.n).join(','), '0,1,2,3');
      assert('body 流：切在汉字中间的那一行拼回来是对的', lines.length > 3 ? lines[3].text : '', '第 3 行');
      assert('body 流：最后没有剩下半行', rest.length, 0);
    });

    console.log('  --- body 流：取消 ---');
    await group('读到一半取消', async () => {
      const res = await within(fetch(origin + '/endless?id=cancel-' + run + '&size=1024&interval=20'), 5000);
      const reader = bodyOf(res).getReader();
      const first = await within(reader.read(), 5000);
      assert('body 流：不停发的响应读得到第一块', first.done, false);
      const waiting = reader.read();
      assert('body 流：网络响应 cancel() 兑现成 undefined',
             await outcome(() => within(reader.cancel(), 2000)), undefined);
      // The pending read: if data arrived before the cancel it's a chunk, otherwise it ends with
      // done. Neither is a rejection
      assert('body 流：cancel 时在等的 read 没有被拒',
             await within(waiting, 2000).then(() => '结算了', (err) => 'rejected: ' + err.name), '结算了');
      assert('body 流：网络响应 cancel 之后 read 是 done', (await within(reader.read(), 2000)).done, true);
      assert('body 流：网络响应 cancel 之后 closed 兑现', await outcome(() => within(reader.closed, 2000)), undefined);
      assert('body 流：cancel 之后服务端看到连接断了（请求真的停了）',
             await serverSawClose('cancel', 5000), true);
    });

    await group('for await 提前 break', async () => {
      const res = await within(fetch(origin + '/endless?id=break-' + run + '&size=1024&interval=20'), 5000);
      let rounds = 0;
      for await (const chunk of bodyOf(res)) {
        void chunk;
        if (++rounds === 2) break;
      }
      assert('body 流：break 之前走了两轮', rounds, 2);
      assert('body 流：break 之后不再 locked', bodyOf(res).locked, false);
      assert('body 流：break 之后再读是 done（流被取消了）',
             (await within(bodyOf(res).getReader().read(), 2000)).done, true);
      assert('body 流：break 之后服务端看到连接断了', await serverSawClose('break', 5000), true);

      // preventCancel: break only releases the lock, it doesn't cancel
      const kept = await within(fetch(origin + '/endless?id=keep-' + run + '&size=1024&interval=20'), 5000);
      for await (const chunk of bodyOf(kept).values({ preventCancel: true })) { void chunk; break; }
      assert('body 流：preventCancel 时 break 之后不再 locked', bodyOf(kept).locked, false);
      const again = bodyOf(kept).getReader();
      assert('body 流：preventCancel 时 break 之后还能接着读',
             (await within(again.read(), 5000)).done, false);
      await again.cancel();
      assert('body 流：最后 cancel 掉，服务端看到连接断了', await serverSawClose('keep', 5000), true);
    });

    console.log('  --- body 流：AbortSignal ---');
    await group('中止', async () => {
      // Chunks are 1 second apart: the second read is certainly aborted while pending. After the
      // abort the server keeps sending a chunk every second, to see it notice the connection is
      // gone (see serverSawClose)
      const controller = new AbortController();
      const res = await within(fetch(origin + '/chunks?id=abort-' + run + '&count=20&size=10&interval=1000',
                                     { signal: controller.signal }), 5000);
      const reader = bodyOf(res).getReader();
      await within(reader.read(), 5000);
      const waiting = reader.read();
      const closed = reader.closed;
      setTimeout(() => controller.abort(), 100);
      const err = await within(waiting, 3000).then(() => null, (e) => e);
      assert('body 流：中止时在等的 read 被拒', err instanceof Error, true);
      assert('body 流：中止的异常 name 是 AbortError', err instanceof Error ? err.name : '', 'AbortError');
      assert('body 流：中止的异常是 DOMException', err instanceof DOMException, true);
      assert('body 流：中止之后 closed 被拒，也是 AbortError', await outcome(() => within(closed, 2000)),
             'rejected: AbortError');
      assert('body 流：中止之后再 read 还是 AbortError', await outcome(() => within(reader.read(), 2000)),
             'rejected: AbortError');
      assert('body 流：中止之后服务端再发，发现连接断了', await serverSawClose('abort', 5000), true);

      // No read pending at the abort: the next read is rejected
      const idle = new AbortController();
      const quiet = await within(fetch(origin + '/endless?size=1024&interval=20', { signal: idle.signal }), 5000);
      const quietReader = bodyOf(quiet).getReader();
      await within(quietReader.read(), 5000);
      idle.abort();
      assert('body 流：中止时没人在等，下一次 read 被拒', await outcome(() => within(quietReader.read(), 2000)),
             'rejected: AbortError');

      // Timeout: AbortError, same as fetch()
      const slow = await within(fetch(origin + '/chunks?count=2&size=10&interval=8000',
                                      { signal: AbortSignal.timeout(600) }), 5000);
      const slowReader = bodyOf(slow).getReader();
      await within(slowReader.read(), 5000);
      assert('body 流：AbortSignal.timeout 到时间，在等的 read 以 AbortError 被拒',
             await outcome(() => within(slowReader.read(), 3000)), 'rejected: AbortError');

      // Aborting when the whole body has arrived but hasn't been read: per the Web, a stream that
      // can still be read is errored
      const unread = new AbortController();
      const whole = await within(fetch(origin + '/chunks?count=2&size=10', { signal: unread.signal }), 5000);
      await sleep(400);
      unread.abort();
      assert('body 流：内容到齐了但还没读就中止，read 也被拒',
             await outcome(() => within(bodyOf(whole).getReader().read(), 2000)), 'rejected: AbortError');

      // Aborting after reading everything: nothing happens
      const late = new AbortController();
      const done = await within(fetch(origin + '/chunks?count=1&size=4', { signal: late.signal }), 5000);
      const doneReader = bodyOf(done).getReader();
      while (!(await within(doneReader.read(), 5000)).done) { /* read to the end */ }
      late.abort();
      assert('body 流：读完之后才中止，closed 还是兑现的', await outcome(() => within(doneReader.closed, 2000)),
             undefined);
    });

    console.log('  --- 取消：signal 带在 Request 上 ---');
    await group('Request 的 signal', async () => {
      // The body comes only 2 seconds after the response headers: during those 2 seconds fetch()
      // hasn't resolved, which is exactly when to cancel. After that the server sends a chunk every
      // half second, to see it notice the connection is gone (see serverSawClose)
      /** @param {string} id */
      const pendingURL = (id) => origin + '/chunks?id=' + id + '-' + run + '&count=20&size=10&delay=2000&interval=500';
      /** 'pending' if there's no result yet; otherwise the result itself.
       *  @param {Promise<unknown>} promise
       *  @param {number} ms */
      const stateAfter = (promise, ms) => Promise.race([
        promise.then(() => '兑现了', (err) => 'rejected: ' + (err instanceof Error ? err.name : String(err))),
        sleep(ms).then(() => 'pending'),
      ]);

      const direct = new AbortController();
      const viaRequest = fetch(new Request(pendingURL('reqsig'), { signal: direct.signal }));
      setTimeout(() => direct.abort(), 200);
      assert('Request 上的 signal 中止：fetch(request) 以 AbortError 被拒',
             await outcome(() => within(viaRequest, 3000)), 'rejected: AbortError');
      assert('Request 上的 signal 中止：服务端再发，发现连接断了', await serverSawClose('reqsig', 5000), true);

      const copied = new AbortController();
      const viaCopy = fetch(new Request(new Request(pendingURL('reqcopy'), { signal: copied.signal })));
      setTimeout(() => copied.abort(), 200);
      assert('从 Request 再构造一个：signal 跟过去了，中止照样取消',
             await outcome(() => within(viaCopy, 3000)), 'rejected: AbortError');
      assert('从 Request 再构造一个：服务端再发，发现连接断了', await serverSawClose('reqcopy', 5000), true);

      const cloned = new AbortController();
      const viaClone = fetch(new Request(pendingURL('reqclone'), { signal: cloned.signal }).clone());
      setTimeout(() => cloned.abort(), 200);
      assert('clone() 出来的 Request：中止照样取消',
             await outcome(() => within(viaClone, 3000)), 'rejected: AbortError');
      assert('clone() 出来的 Request：服务端再发，发现连接断了', await serverSawClose('reqclone', 5000), true);

      // Both carry one: the second argument of fetch wins, and the one on the Request no longer
      // governs this request
      const onRequest = new AbortController();
      const onInit = new AbortController();
      const both = fetch(new Request(pendingURL('reqinit'), { signal: onRequest.signal }),
                         { signal: onInit.signal });
      onRequest.abort();
      assert('两边都带：中止 Request 上的那个，请求不受影响', await stateAfter(both, 500), 'pending');
      onInit.abort();
      assert('两边都带：中止第二个参数里的那个，请求被取消',
             await outcome(() => within(both, 3000)), 'rejected: AbortError');
      assert('两边都带：服务端再发，发现连接断了', await serverSawClose('reqinit', 5000), true);

      // null in the second argument: removes the one on the Request; aborting it afterwards doesn't
      // affect this request
      const removed = new AbortController();
      const unbound = fetch(new Request(origin + '/chunks?count=1&size=4', { signal: removed.signal }),
                            { signal: null });
      removed.abort();
      assert('第二个参数的 signal 写 null：Request 上那个中止了，请求照常完成',
             await outcome(async () => (await within(unbound, 5000)).status), 200);

      assert('已经中止的 signal 带在 Request 上：直接被拒',
             await outcome(() => within(fetch(new Request(origin + '/ping', { signal: AbortSignal.abort() })), 3000)),
             'rejected: AbortError');
      const custom = new Error('stop');
      custom.name = 'Custom';
      assert('已经中止的 signal 带在 Request 上：拒绝的原因是它的 reason',
             await outcome(() => within(fetch(new Request(origin + '/ping', { signal: AbortSignal.abort(custom) })), 3000)),
             'rejected: Custom');

      // The response has arrived and the body is still on its way: same as with signal in the
      // second argument, the pending read is rejected
      const streaming = new AbortController();
      const res = await within(fetch(new Request(
          origin + '/chunks?id=reqbody-' + run + '&count=20&size=10&interval=1000',
          { signal: streaming.signal })), 5000);
      const reader = bodyOf(res).getReader();
      await within(reader.read(), 5000);
      const waiting = reader.read();
      setTimeout(() => streaming.abort(), 100);
      assert('Request 上的 signal 在读内容时中止：在等的 read 以 AbortError 被拒',
             await outcome(() => within(waiting, 3000)), 'rejected: AbortError');
      assert('Request 上的 signal 在读内容时中止：服务端再发，发现连接断了', await serverSawClose('reqbody', 5000), true);
    });

    console.log('  --- body 流：服务端中途断开 ---');
    /**
     * @param {string} label
     * @param {string} query
     */
    const dropped = async (label, query) => {
      const res = await within(fetch(origin + '/drop?count=5&size=1000&after=2&interval=300' + query), 5000);
      const reader = bodyOf(res).getReader();
      let received = 0;
      /** @type {unknown} */
      let failure = null;
      try {
        for (;;) {
          const { done, value } = await within(reader.read(), 8000);
          if (done) break;
          received += value.byteLength;
        }
      } catch (err) {
        failure = err;
      }
      console.log('    ' + label + '：断开之前读到 ' + received + ' 字节，异常：' +
                  (failure instanceof Error ? failure.name + ': ' + failure.message : String(failure)));
      assert('body 流：' + label + '，read 以 TypeError 被拒', failure instanceof TypeError, true);
      assert('body 流：' + label + '，报错是网络失败那一句',
             failure instanceof Error && failure.message.startsWith('Network request failed'), true);
      assert('body 流：' + label + '，读到的不超过服务端发出的', received <= 2000, true);
      assert('body 流：' + label + '，closed 也以 TypeError 被拒',
             await outcome(() => within(reader.closed, 2000)), 'rejected: TypeError');
    };
    await group('服务端中途断开（带 Content-Length）', () => dropped('带 Content-Length 的响应没发完就断', '&length=1'));
    /**
     * A response without Content-Length cut off midway by the other end: the system's networking
     * library treats it as "finished" and reports no error. So the stream layer can't detect this
     * truncation: what's read is the part before the cutoff, and then it ends normally. A normal
     * close (FIN) was measured on macOS with a native probe; a connection reset (RST) behaves the
     * same on a real iPhone (on the simulator it's an error)
     * @param {string} label
     * @param {string} query
     */
    const truncated = async (label, query) => {
      const res = await within(fetch(origin + '/drop?count=5&size=1000&after=2&interval=300' + query), 5000);
      const reader = bodyOf(res).getReader();
      let received = 0;
      let ending = 'done';
      try {
        for (;;) {
          const { done, value } = await within(reader.read(), 8000);
          if (done) break;
          received += value.byteLength;
        }
      } catch (err) {
        ending = 'rejected: ' + (err instanceof Error ? err.name : String(err));
      }
      assert('body 流：' + label + '，读到断开之前的 2000 字节', received, 2000);
      if (query.includes('reset=1') && isSimulator() && iosMajor() < 26 && ending === 'rejected: TypeError') {
        console.log('  ! body 流：iOS 26 以下模拟器对端 RST 重置连接报网络错，正常结束流的行为未验证');
        return;
      }
      assert('body 流：' + label + '，系统不报错，流正常结束', ending, 'done');
      assert('body 流：' + label + '，closed 兑现', await outcome(() => within(reader.closed, 2000)), undefined);
    };
    await group('服务端中途断开（分块传输，连接被重置）', () => truncated('分块传输被对端重置截断', '&reset=1'));
    await group('服务端中途断开（分块传输，正常关闭）', () => truncated('分块传输被对端正常关闭截断', ''));

    console.log('  --- body 流：背压 ---');
    await group('背压', async () => {
      // The server sends 64 KB every 5 ms (about 13 MB/s); after reading one chunk, stop reading.
      // If backpressure works, the server is blocked after sending a portion; if not, it keeps
      // sending. Watch for at most 6 seconds here
      const res = await within(fetch(origin + '/endless?id=bp-' + run + '&size=65536&interval=5'), 5000);
      const reader = bodyOf(res).getReader();
      const first = await within(reader.read(), 5000);

      let last = -1;
      /** @type {null | number} */
      let stalledAt = null;
      const t0 = performance.now();
      while (performance.now() - t0 < 6000) {
        await sleep(300);
        const s = await stats('bp');
        if (s.bytesSent === last && s.blocked) { stalledAt = s.bytesSent; break; }
        last = s.bytesSent;
      }
      console.log('    不读的时候，服务端发出 ' + (stalledAt === null ? last : stalledAt) +
                  ' 字节' + (stalledAt === null ? '，6 秒里一直在发' : '之后停住'));
      assert('body 流：读得慢时服务端被挡住（请求被暂停了）', stalledAt !== null, true);

      // Keep reading: the server can send again, and it continues where it left off rather than
      // starting over.
      // Every byte of /endless chunk i (64 KB) is 'a' + i % 26, so each byte's expected value can
      // be computed from its total offset. Comparing every byte is too slow, so sample one every
      // 1024 bytes
      let offset = first.value ? first.value.byteLength : 0;
      let drained = 0;
      let largest = 0;
      let mismatchAt = -1;
      const t1 = performance.now();
      while (drained < 8 << 20 && performance.now() - t1 < 5000) {
        const { done, value } = await within(reader.read(), 5000);
        if (done) break;
        for (let k = 0; k < value.byteLength && mismatchAt < 0; k += 1024) {
          if (value[k] !== 97 + (Math.floor((offset + k) / 65536) % 26)) mismatchAt = offset + k;
        }
        offset += value.byteLength;
        drained += value.byteLength;
        largest = Math.max(largest, value.byteLength);
      }
      const after = await stats('bp');
      console.log('    接着读了 ' + drained + ' 字节（最大的一块 ' + largest + '），服务端发到 ' + after.bytesSent);
      assert('body 流：接着读，请求继续（服务端又发了新的）',
             stalledAt !== null && after.bytesSent > stalledAt, true);
      assert('body 流：暂停之后接着读到了 8 MB', drained >= 8 << 20, true);
      assert('body 流：暂停前后的内容是连着的（不是从头再传）', mismatchAt, -1);
      await reader.cancel();
      assert('body 流：背压那个请求取消之后服务端看到连接断了', await serverSawClose('bp', 5000), true);
    });

    console.log('  --- body 流：没人拿着之后 ---');
    await group('读到一半丢掉', async () => {
      // Read one chunk, then drop the Response, the stream and the reader. Once they're collected,
      // the request must stop
      await (async () => {
        const res = await within(fetch(origin + '/endless?id=gc-' + run + '&size=1024&interval=50'), 5000);
        const reader = bodyOf(res).getReader();
        await within(reader.read(), 5000);
      })();
      const before = await stats('gc');
      const ran = await collectGarbage();
      if (!ran) {
        console.log('  ! body 流：对照组没被回收，GC 没跑到，「丢掉的流会把请求停掉」未验证');
        return;
      }
      assert('body 流：丢掉之前请求还在跑', before.found && !before.closed, true);
      assert('body 流：流没读完就没人拿着了，回收之后请求被停掉', await serverSawClose('gc', 5000), true);
    });

    await group('读取期间丢掉 Response', async () => {
      // The response headers arrive immediately, the body only 6 seconds later. The Promise read()
      // returns doesn't hold the Response, so for these 6 seconds nobody holds the Response, the
      // stream or the reader: they get collected, and this read must still settle normally
      const t0 = performance.now();
      let state = 'pending';
      let size = -1;
      fetch(origin + '/chunks?count=1&size=10&delay=6000')
        .then((res) => bodyOf(res).getReader().read())
        .then((result) => { state = 'fulfilled'; size = result.value ? result.value.byteLength : -1; },
              (err) => { state = 'rejected: ' + (err instanceof Error ? err.name : String(err)); });
      const ran = await collectGarbage(5000);
      const collectedAt = Math.round(performance.now() - t0);
      const pendingWhenCollected = state === 'pending';
      for (let i = 0; i < 100 && state === 'pending'; i++) await sleep(100);
      if (!ran || !pendingWhenCollected) {
        console.log('  ! body 流：GC 没赶在内容到达之前（' + collectedAt + ' ms，' + state +
                    '），「读取期间丢掉 Response」未验证');
        return;
      }
      console.log('    对照组在 ' + collectedAt + ' ms 被回收，read 在 ' +
                  Math.round(performance.now() - t0) + ' ms 结算');
      assert('body 流：读取期间丢掉 Response，read 照常结算', state, 'fulfilled');
      assert('body 流：读取期间丢掉 Response，内容完整', size, 10);
    });
  };

  return (async () => {
    await local();

    // Liveness check. A failed connection has three possible causes that can't be told apart here;
    // all three are listed in the hint
    let up = false;
    try {
      const ping = await within(fetch(origin + '/ping'), 3000);
      const info = await within(ping.json(), 3000);
      up = info !== null && info.server === 'nacre-acceptance-test-server';
    } catch (err) {
      console.log('    连 ' + origin + '/ping：' + (err instanceof Error ? err.message : String(err)));
    }
    if (!up) {
      console.log('  ! body 流：本机的测试服务没连上，依赖它的部分（分块到达、取消、中止、断开、背压、回收）未验证。' +
                  '先在 Mac 上运行 node acceptance/scripts/test-server.mjs；真机上 127.0.0.1 是手机自己，连不上是预期的');
      return;
    }
    await remote();
  })();
}
