// The JS half of the photo library: iterable/class adapters, async Promise helpers, and pick event.
// Native classes (PHPickerFilter, PHPickerConfiguration, PHPickerResult, NSItemProvider,
// PHPickerViewController, PHPhotoLibrary) are registered in NacrePhotos.mm.
(function (ctx) {
  'use strict';

  const {
    Event,
    describeValue,
    dispatchEventOn,
    extendNativePrototype,
    has,
    internalEventHandlers,
    native,
    nativeCallAsync,
  } = ctx;

  const PickerFilter = globalThis.PHPickerFilter;
  const ItemProvider = globalThis.NSItemProvider;
  const Picker = globalThis.PHPickerViewController;
  const PhotoLibrary = globalThis.PHPhotoLibrary;

  // ---- PHPickerFilter iterable combinators ----
  function subfilterList(subfilters, what) {
    if (subfilters === null || typeof subfilters !== 'object' ||
        typeof subfilters[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ' needs an array of PHPickerFilter, got ' +
                          describeValue(subfilters));
    }
    const list = Array.from(subfilters);
    list.forEach((item, i) => {
      if (!(item instanceof PickerFilter)) {
        throw new TypeError(what + ': subfilters[' + i + '] must be a PHPickerFilter, got ' +
                            describeValue(item));
      }
    });
    if (list.length === 0) {
      throw new TypeError(what + ' needs at least one PHPickerFilter');
    }
    return list;
  }

  const nativeAnyFilter = PickerFilter.anyFilterMatchingSubfilters;
  const nativeAllFilter = PickerFilter.allFilterMatchingSubfilters;
  PickerFilter.anyFilterMatchingSubfilters = function anyFilterMatchingSubfilters(subfilters) {
    return nativeAnyFilter.call(this, subfilterList(subfilters, 'anyFilterMatchingSubfilters'));
  };
  PickerFilter.allFilterMatchingSubfilters = function allFilterMatchingSubfilters(subfilters) {
    return nativeAllFilter.call(this, subfilterList(subfilters, 'allFilterMatchingSubfilters'));
  };

  // ---- NSItemProvider class-argument adapter & async loader ----
  function loadableClass(aClass, what) {
    if (aClass !== UIImage) {
      throw new TypeError(
        what + ' supports only UIImage for now, got ' +
        (typeof aClass === 'function' && aClass.name ? aClass.name : describeValue(aClass)));
    }
    return 'UIImage';
  }

  const nativeCanLoad = ItemProvider.prototype.canLoadObjectOfClass;
  const takeLoadedObject = ItemProvider.prototype.__takeLoadedObject;
  delete ItemProvider.prototype.__takeLoadedObject;

  extendNativePrototype(ItemProvider, class NSItemProvider {
    canLoadObjectOfClass(aClass) {
      if (this == null || native.handleOf(this) === undefined) {
        throw new TypeError('canLoadObjectOfClass: Illegal invocation');
      }
      return nativeCanLoad.call(this, loadableClass(aClass, 'canLoadObjectOfClass'));
    }
    loadObjectOfClass(aClass) {
      const className = loadableClass(aClass, 'loadObjectOfClass');
      if (this == null || native.handleOf(this) === undefined) {
        throw new TypeError('loadObjectOfClass: Illegal invocation');
      }
      return nativeCallAsync(this, 'loadObjectOfClass:completionHandler:', [className])
        .then((token) => takeLoadedObject.call(this, token));
    }
  });

  // ---- PHPickerViewController pick event ----
  const takeResults = Picker.prototype.__takeResults;
  delete Picker.prototype.__takeResults;

  const PHPickerViewControllerFinishEvent = ctx.defineEventClass(
    'PHPickerViewControllerFinishEvent', Event, { results: ['frozenArray', () => Object.freeze([])] });
  internalEventHandlers.set('@photos-picked', (picker, payload) => {
    const token = payload !== null && typeof payload === 'object' ? payload.token : null;
    const results = takeResults.call(picker, token);
    dispatchEventOn(picker, new PHPickerViewControllerFinishEvent('pick', { results }));
  });

  // ---- PHPhotoLibrary async permissions & changes ----
  PhotoLibrary.requestAuthorizationForAccessLevel = function requestAuthorizationForAccessLevel(accessLevel) {
    PhotoLibrary.authorizationStatusForAccessLevel(accessLevel);
    return nativeCallAsync(PhotoLibrary.sharedPhotoLibrary,
                           'requestAuthorizationForAccessLevel:handler:', [accessLevel]);
  };

  extendNativePrototype(PhotoLibrary, class PHPhotoLibrary {
    performChanges(changes) {
      const KEY = 'creationRequestForAssetFromImage';
      if (changes === null || typeof changes !== 'object') {
        throw new TypeError('performChanges needs { ' + KEY + ': image }, got ' +
                            describeValue(changes));
      }
      for (const key of Object.keys(changes)) {
        if (key !== KEY && changes[key] !== undefined) {
          throw new TypeError('performChanges does not support "' + key +
                              '" yet; the only supported change is ' + KEY);
        }
      }
      if (!has(changes, KEY)) {
        throw new TypeError('performChanges needs { ' + KEY + ': image }');
      }
      const image = changes[KEY];
      if (!(image instanceof UIImage)) {
        throw new TypeError(KEY + ' must be a UIImage, got ' + describeValue(image));
      }
      if (this == null || native.handleOf(this) === undefined) {
        throw new TypeError('performChanges: Illegal invocation');
      }
      return PhotoLibrary.requestAuthorizationForAccessLevel('addOnly')
        .then(() => nativeCallAsync(this, 'performChanges:completionHandler:', [image]))
        .then(() => undefined);
    }
  });
})
