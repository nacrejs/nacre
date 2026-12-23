// The JS half of the contact picker: event classes and internal selection events.
// Native classes (CNPhoneNumber, CNLabeledValue, CNContact, CNContactProperty,
// CNContactFormatter, CNContactPickerViewController) are registered in NacreContacts.mm.
(function (ctx) {
  'use strict';

  const {
    Event,
    dispatchEventOn,
    internalEventHandlers,
  } = ctx;

  const Picker = globalThis.CNContactPickerViewController;
  const takeSelectedContacts = Picker.prototype.__takeSelectedContacts;
  delete Picker.prototype.__takeSelectedContacts;

  const eventClasses = {
    contact: ctx.defineEventClass('CNContactPickerContactEvent', Event, { contact: ['CNContact?', null] }),
    contacts: ctx.defineEventClass('CNContactPickerContactsEvent', Event, { contacts: ['array', () => []] }),
    contactProperty: ctx.defineEventClass('CNContactPickerContactPropertyEvent', Event,
                                          { contactProperty: ['CNContactProperty?', null] }),
  };
  function dispatch(picker, type, field, value) {
    dispatchEventOn(picker, new eventClasses[field](type, { [field]: value }));
  }
  internalEventHandlers.set('@contactpicker:contact', (picker, contact) => {
    dispatch(picker, 'contactselect', 'contact', contact);
  });
  internalEventHandlers.set('@contactpicker:property', (picker, property) => {
    dispatch(picker, 'contactpropertyselect', 'contactProperty', property);
  });
  internalEventHandlers.set('@contactpicker:contacts', (picker) => {
    dispatch(picker, 'contactsselect', 'contacts', takeSelectedContacts.call(picker));
  });
})
