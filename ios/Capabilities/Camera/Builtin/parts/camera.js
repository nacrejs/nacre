// The JS half of taking photos: UIImagePickerController.
// Native class is registered in NacreCamera.mm.
(function (ctx) {
  'use strict';

  const {
    Event,
    dispatchEventOn,
    internalEventHandlers,
    toRect,
  } = ctx;

  const Picker = globalThis.UIImagePickerController;
  const takeImage = Picker.prototype.__takeImage;
  const dropResult = Picker.prototype.__dropResult;
  delete Picker.prototype.__takeImage;
  delete Picker.prototype.__dropResult;

  const UIImagePickerControllerMediaEvent = ctx.defineEventClass(
    'UIImagePickerControllerMediaEvent', Event, {
      originalImage: ['UIImage?', null], editedImage: ['UIImage?', null], cropRect: ['CGRect?', null],
    });
  internalEventHandlers.set('@imagepicked', (picker, payload) => {
    const token = payload.token;
    const originalImage = takeImage.call(picker, token, 'original');
    const editedImage = takeImage.call(picker, token, 'edited');
    dropResult.call(picker, token);
    dispatchEventOn(picker, new UIImagePickerControllerMediaEvent('pick', {
      originalImage, editedImage, cropRect: toRect(payload.cropRect),
    }));
  });
})
