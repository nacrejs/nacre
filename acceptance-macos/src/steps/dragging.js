import { assert, caught } from '../support.js';

export function stepDragging() {
  console.log('--- NSView Drag & Drop ---');

  try {
    const view = new NSView(new CGRect(0, 0, 240, 180));
    const initialTypes = view.registeredDraggedTypes;
    assert('initial registeredDraggedTypes is Array', Array.isArray(initialTypes), true);
    assert('initial registeredDraggedTypes is empty', initialTypes.length, 0);

    // @ts-expect-error invalid non-array arg
    assert('registerForDraggedTypes rejects non-array', caught(() => view.registerForDraggedTypes('public.utf8-plain-text')) instanceof TypeError, true);
    // @ts-expect-error invalid array element
    assert('registerForDraggedTypes rejects non-string item', caught(() => view.registerForDraggedTypes([123])) instanceof TypeError, true);

    view.registerForDraggedTypes(['public.utf8-plain-text', 'public.file-url']);
    const afterRegister = view.registeredDraggedTypes;
    assert('registeredDraggedTypes includes utf8', afterRegister.includes('public.utf8-plain-text'), true);
    assert('registeredDraggedTypes includes file-url', afterRegister.includes('public.file-url'), true);

    view.unregisterDraggedTypes();
    assert('unregisterDraggedTypes clears types', view.registeredDraggedTypes.length, 0);

    // Re-register for event subscription coverage
    view.registerForDraggedTypes(['public.utf8-plain-text']);

    const pb = NSPasteboard.pasteboardWithUniqueName();
    pb.clearContents();
    pb.setString('dragged-text', { forType: 'public.utf8-plain-text' });

    const defaultEv = new NSDraggingEvent('draggingentered');
    assert('default NSDraggingEvent instanceof Event', defaultEv instanceof Event, true);
    assert('default NSDraggingEvent.draggingLocation is null', defaultEv.draggingLocation, null);
    assert('default NSDraggingEvent.draggingSourceOperationMask is frozen', Object.isFrozen(defaultEv.draggingSourceOperationMask), true);
    assert('default NSDraggingEvent.draggingSourceOperationMask.length', defaultEv.draggingSourceOperationMask.length, 0);
    assert('default NSDraggingEvent.draggingPasteboard is null', defaultEv.draggingPasteboard, null);
    assert('default NSDraggingEvent.draggingSequenceNumber is 0', defaultEv.draggingSequenceNumber, 0);
    assert('default NSDraggingEvent.dropOperation is none', defaultEv.dropOperation, 'none');

    const customEv = new NSDraggingEvent('draggingupdated', {
      cancelable: true,
      draggingLocation: { x: 14, y: 28 },
      draggingSourceOperationMask: ['copy', 'move'],
      draggingPasteboard: pb,
      draggingSequenceNumber: 7,
      dropOperation: 'copy',
    });
    assert('custom NSDraggingEvent.draggingLocation is CGPoint', customEv.draggingLocation instanceof CGPoint, true);
    if (customEv.draggingLocation) {
      assert('custom NSDraggingEvent.draggingLocation.x', customEv.draggingLocation.x, 14);
      assert('custom NSDraggingEvent.draggingLocation.y', customEv.draggingLocation.y, 28);
    }
    assert('custom NSDraggingEvent.draggingSourceOperationMask.length', customEv.draggingSourceOperationMask.length, 2);
    assert('custom NSDraggingEvent.draggingSourceOperationMask[0]', customEv.draggingSourceOperationMask[0], 'copy');
    assert('custom NSDraggingEvent.draggingPasteboard === pb', customEv.draggingPasteboard, pb);
    assert('custom NSDraggingEvent.draggingSequenceNumber === 7', customEv.draggingSequenceNumber, 7);
    assert('custom NSDraggingEvent.dropOperation === copy', customEv.dropOperation, 'copy');
    customEv.dropOperation = 'move';
    assert('custom NSDraggingEvent.dropOperation is writable', customEv.dropOperation, 'move');

    // @ts-expect-error invalid pasteboard field
    assert('NSDraggingEvent rejects invalid pasteboard', caught(() => new NSDraggingEvent('draggingentered', { draggingPasteboard: 123 })) instanceof TypeError, true);

    /** @type {Array<'draggingentered' | 'draggingupdated' | 'draggingexited' | 'preparefordragoperation' | 'performdragoperation' | 'concludedragoperation'>} */
    const dragEvents = [
      'draggingentered',
      'draggingupdated',
      'draggingexited',
      'preparefordragoperation',
      'performdragoperation',
      'concludedragoperation',
    ];
    for (const type of dragEvents) {
      /** @param {NSDraggingEvent} e */
      const handler = (e) => {
        if (type === 'draggingentered' || type === 'draggingupdated') {
          e.dropOperation = 'copy';
        }
        if (type === 'preparefordragoperation' || type === 'performdragoperation') {
          e.preventDefault();
        }
      };
      view.addEventListener(type, handler);
      const ev = new NSDraggingEvent(type, { cancelable: true, draggingPasteboard: pb });
      view.dispatchEvent(ev);
      if (type === 'draggingentered' || type === 'draggingupdated') {
        assert(type + ' listener sets dropOperation', ev.dropOperation, 'copy');
      }
      if (type === 'preparefordragoperation' || type === 'performdragoperation') {
        assert(type + ' listener calls preventDefault', ev.defaultPrevented, true);
      }
      view.removeEventListener(type, handler);
    }
    assert('NSView drag event subscribe/unsubscribe cycle succeeded', true, true);

    const btn = new NSButton();
    const btnHandler = () => {};
    btn.addEventListener('draggingentered', btnHandler);
    btn.removeEventListener('draggingentered', btnHandler);
    assert('NSControl inherits NSView drag event subscription', true, true);
  } catch (e) {
    assert('stepDragging unexpected exception', e instanceof Error ? e.message : String(e), 'none');
  }
}
