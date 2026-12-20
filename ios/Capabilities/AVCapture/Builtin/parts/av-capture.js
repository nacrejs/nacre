// The JS half of camera preview and code scanning: metadata value wrappers, async helpers,
// and event classes. Native classes (AVCaptureDevice, AVCaptureInput, AVCaptureDeviceInput,
// AVCaptureOutput, AVCaptureMetadataOutput, AVCaptureSession, AVCaptureVideoPreviewLayer)
// are registered in NacreAVCapture.mm.
(function (ctx) {
  'use strict';

  const {
    Event,
    define,
    describeValue,
    dispatchEventOn,
    extendNativePrototype,
    internalEventHandlers,
    native,
    nativeCallAsync,
    registerBlock,
    releaseBlock,
    toPoint,
    toRect,
  } = ctx;

  const Device = globalThis.AVCaptureDevice;
  const MetadataOutput = globalThis.AVCaptureMetadataOutput;
  const Session = globalThis.AVCaptureSession;
  const PreviewLayer = globalThis.AVCaptureVideoPreviewLayer;

  // ---- AVCaptureDevice async permission & lock NSError wrapper ----
  const nativeRequestAccess = Device.__requestAccessForMediaType;
  delete Device.__requestAccessForMediaType;

  define(Device, 'requestAccessForMediaType', function requestAccessForMediaType(mediaType) {
    let settle;
    let fail;
    const answered = new Promise((resolve, reject) => { settle = resolve; fail = reject; });
    const completion = registerBlock((granted) => {
      settle(Boolean(granted));
    }, true);
    try {
      nativeRequestAccess.call(Device, mediaType, completion);
    } catch (err) {
      releaseBlock(completion);
      fail(err);
    }
    return answered;
  });

  const lockForConfigRaw = Device.prototype.__lockForConfigurationRaw;
  delete Device.prototype.__lockForConfigurationRaw;

  extendNativePrototype(Device, class AVCaptureDevice {
    lockForConfiguration() {
      const failure = lockForConfigRaw.call(this);
      if (failure !== null) {
        throw ctx.makeError('NSError', 'lockForConfiguration failed: ' + failure.message, failure);
      }
    }
  });

  // ---- Recognized metadata values ----
  const kInternal = Symbol('AVCapture');
  const sources = new WeakMap();

  function readOnlyField(target, name, value) {
    Object.defineProperty(target, name, {
      enumerable: true,
      get: () => value,
      set() { throw new TypeError(name + ' is read-only'); },
    });
  }

  const AVMetadataObject = define(globalThis, 'AVMetadataObject', class AVMetadataObject {
    constructor(token, fields) {
      if (token !== kInternal) {
        throw new TypeError('Illegal constructor: AVMetadataObject comes from the detect event of ' +
                            'AVCaptureMetadataOutput');
      }
      readOnlyField(this, 'type', fields.type);
      readOnlyField(this, 'bounds', toRect(fields.bounds));
      if (new.target === AVMetadataObject) Object.preventExtensions(this);
    }
  });

  const AVMetadataMachineReadableCodeObject = define(globalThis, 'AVMetadataMachineReadableCodeObject',
    class AVMetadataMachineReadableCodeObject extends AVMetadataObject {
      constructor(token, fields) {
        super(token, fields);
        readOnlyField(this, 'stringValue', fields.stringValue === undefined ? null : fields.stringValue);
        readOnlyField(this, 'corners', Object.freeze((fields.corners || []).map(toPoint)));
        Object.preventExtensions(this);
      }
    });

  const describeBatch = MetadataOutput.__describeBatch;
  delete MetadataOutput.__describeBatch;

  function valuesFrom(batch) {
    const list = describeBatch.call(MetadataOutput, batch);
    const values = [];
    (Array.isArray(list) ? list : []).forEach((fields, index) => {
      if (fields === null || typeof fields !== 'object') return;
      const value = 'corners' in fields
        ? new AVMetadataMachineReadableCodeObject(kInternal, fields)
        : new AVMetadataObject(kInternal, fields);
      sources.set(value, { batch, index });
      values.push(value);
    });
    return values;
  }

  // ---- Event classes ----
  const AVCaptureMetadataOutputDetectEvent = ctx.defineEventClass(
    'AVCaptureMetadataOutputDetectEvent', Event, { objects: ['frozenArray', () => Object.freeze([])] });
  ctx.defineEventClass('AVCaptureSessionInterruptEvent', Event, { reason: ['string?', null] });
  ctx.defineEventClass('AVCaptureSessionRuntimeErrorEvent', Event, { error: ['NSError?', null] });
  ctx.eventFieldConverters.set('AVCaptureSessionRuntimeErrorEvent', (fields) => ({
    error: ctx.makeError('NSError', fields.message, fields),
  }));

  internalEventHandlers.set('@detect', (output, batch) => {
    if (batch === null || batch === undefined) return;
    const objects = valuesFrom(batch);
    if (objects.length === 0) return;
    dispatchEventOn(output, new AVCaptureMetadataOutputDetectEvent('detect', { objects }));
  });

  // ---- AVCaptureSession async start / stop ----
  function promising(fn) {
    try {
      return Promise.resolve(fn());
    } catch (err) {
      return Promise.reject(err);
    }
  }

  extendNativePrototype(Session, class AVCaptureSession {
    startRunning() {
      if (this == null || native.handleOf(this) === undefined) {
        return Promise.reject(new TypeError('startRunning: Illegal invocation'));
      }
      return promising(() => nativeCallAsync(this, 'startRunning', [])).then(() => undefined);
    }
    stopRunning() {
      if (this == null || native.handleOf(this) === undefined) {
        return Promise.reject(new TypeError('stopRunning: Illegal invocation'));
      }
      return promising(() => nativeCallAsync(this, 'stopRunning', [])).then(() => undefined);
    }
  });

  // ---- AVCaptureVideoPreviewLayer metadata coordinate conversion ----
  const transformMetadataObject = PreviewLayer.prototype.__transformMetadataObject;
  delete PreviewLayer.prototype.__transformMetadataObject;

  extendNativePrototype(PreviewLayer, class AVCaptureVideoPreviewLayer {
    transformedMetadataObjectForMetadataObject(metadataObject) {
      const source = metadataObject !== null && typeof metadataObject === 'object'
        ? sources.get(metadataObject) : undefined;
      if (source === undefined) {
        throw new TypeError('transformedMetadataObjectForMetadataObject needs an object from a detect ' +
                            'event, got ' + describeValue(metadataObject));
      }
      const batch = transformMetadataObject.call(this, source.batch, source.index);
      if (batch === null) return null;
      const values = valuesFrom(batch);
      return values.length > 0 ? values[0] : null;
    }
  });
})
