// The contact picker: CNContactPickerViewController, plus the read-only values it returns,
// CNContact, CNLabeledValue, CNPhoneNumber and CNContactProperty, and CNContactFormatter, which
// joins a name into one line.
//
// This is a capability package (@nacrejs/contacts), compiled into its own framework, so it uses
// only the header meant for capability packages and doesn't touch the core's internal header.
//
// **CNContactStore must not appear in this file.** The picker runs in the system's own process and
// the app only gets the one contact the user selected, so it needs no contacts permission and
// hence no NSContactsUsageDescription: this package's manifest has an empty requires.infoPlist.
// As soon as the API for reading the whole contact store (CNContactStore) is used, that usage
// description becomes mandatory.
//
// Where each delegate method of this group went:
//   contactPickerDidCancel:                 -> the cancel event on the picker
//   contactPicker:didSelectContact:         -> contactselect, carrying contact
//   contactPicker:didSelectContacts:        -> contactsselect, carrying contacts
//   contactPicker:didSelectContactProperty: -> contactpropertyselect, carrying contactProperty
//   contactPicker:didSelectContactProperties: not bound
//
// The system decides the picker's mode by **which methods the delegate implements** (implementing
// the plural one means multiple selection). Here that maps to: whichever events JS listens to,
// the delegate answers that it implements the matching methods.
#import <Nacre/NacreExtension.h>

#import <Contacts/Contacts.h>
#import <ContactsUI/ContactsUI.h>
#import <UIKit/UIKit.h>
#import <objc/runtime.h>

// Which JS class wraps a picker that has no existing wrapper
static const char* const kNacrePickerClass = "CNContactPickerViewController";

// The four event names. The JS side (PICKER_EVENTS in contacts.js) has the same table, used to
// add them to the error when a name is misspelled; change both together
static NSString* const kNacrePickerCancel = @"cancel";
static NSString* const kNacrePickerContact = @"contactselect";
static NSString* const kNacrePickerContacts = @"contactsselect";
static NSString* const kNacrePickerProperty = @"contactpropertyselect";

// The selected things are native objects. An event carrying an object has to go through a
// runtime-internal event (starting with @, not dispatched to listeners), and a handler registered
// in contacts.js attaches it to the event object and then dispatches: the core's event sink names
// the field of an object payload using a table hard-coded by event name, and new event names
// aren't in it
static NSString* const kNacrePickerContactInternal = @"@contactpicker:contact";
static NSString* const kNacrePickerContactsInternal = @"@contactpicker:contacts";
static NSString* const kNacrePickerPropertyInternal = @"@contactpicker:property";

// Associated object key: CNContactPickerViewController -> NacreContactPickerDelegate.
// The picker's delegate is weak, so something has to hold it
static const void* kNacreContactPickerDelegateKey = &kNacreContactPickerDelegateKey;

// The system dismissed the picker by itself (selected or cancelled), so send the runtime-internal
// @dismissed on its behalf. On receiving it, the JS side (the core's event sink) releases the
// "the presenting page holds it" edge according to the native truth. Same approach as the alerts
// domain (NacreAlerts.mm).
//
// Timing: the JS side reads presentedViewController, which still returns the picker halfway
// through dismissal, so send only after dismissal finishes. If dismissal is done when the callback
// arrives, send right away; if it is dismissing, wait for the transition to end; if it hasn't
// started (the header only says it "dismisses automatically after selection", not whether the
// callback or the dismissal comes first), look again a little later, for at most 3 seconds
static void NacreNotifyPickerDismissed(UIViewController* page, int attempt) {
  void (^emit)(void) = ^{
    nacre_bridge::NacreEmitEvent(page, kNacrePickerClass, @"@dismissed");
  };
  if (page.presentingViewController == nil) {
    emit();
    return;
  }
  if (page.isBeingDismissed) {
    id<UIViewControllerTransitionCoordinator> coordinator = page.transitionCoordinator;
    BOOL queued = coordinator != nil &&
        [coordinator animateAlongsideTransition:nil
                                     completion:^(id<UIViewControllerTransitionCoordinatorContext> context) {
                                       emit();
                                     }];
    if (!queued) emit();
    return;
  }
  if (attempt >= 30) return;
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.1 * NSEC_PER_SEC)),
                 dispatch_get_main_queue(), ^{
                   NacreNotifyPickerDismissed(page, attempt + 1);
                 });
}

// The header doesn't say which thread delegate methods come on. The event outlet and UIKit state
// can only be touched on the main thread
static void NacreOnMain(void (^block)(void)) {
  if (NSThread.isMainThread) {
    block();
  } else {
    dispatch_async(dispatch_get_main_queue(), block);
  }
}

// The picker's delegate. One per picker, installed at construction: the cancel method always
// answers "implemented", because whether or not anyone listens, @dismissed must be reported when
// the system dismisses the picker.
// Whether the three "selected" methods answer depends on whether the JS side listens to the
// matching events
@interface NacreContactPickerDelegate : NSObject <CNContactPickerDelegate>
/// Which events the JS side is listening to right now
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
/// Contacts returned by multiple selection, waiting for JS to fetch them (the event outlet can
/// carry only one object at a time). One entry per selection, first in first out
@property(nonatomic, strong) NSMutableArray<NSArray<CNContact*>*>* pendingContacts;
@end

@implementation NacreContactPickerDelegate

- (instancetype)init {
  if ((self = [super init])) {
    _types = [NSMutableSet set];
    _pendingContacts = [NSMutableArray array];
  }
  return self;
}

- (BOOL)respondsToSelector:(SEL)selector {
  if (selector == @selector(contactPicker:didSelectContact:)) {
    return [_types containsObject:kNacrePickerContact];
  }
  if (selector == @selector(contactPicker:didSelectContacts:)) {
    return [_types containsObject:kNacrePickerContacts];
  }
  if (selector == @selector(contactPicker:didSelectContactProperty:)) {
    return [_types containsObject:kNacrePickerProperty];
  }
  return [super respondsToSelector:selector];
}

// The event goes first, @dismissed after: the two dispatches are adjacent tasks on the main
// queue, and if the ownership edge were released first, a GC in between would take the listeners
// away along with the picker's wrapper
- (void)contactPickerDidCancel:(CNContactPickerViewController*)picker {
  NacreOnMain(^{
    if ([self.types containsObject:kNacrePickerCancel]) {
      nacre_bridge::NacreEmitEvent(picker, kNacrePickerClass, kNacrePickerCancel);
    }
    NacreNotifyPickerDismissed(picker, 0);
  });
}

- (void)contactPicker:(CNContactPickerViewController*)picker
     didSelectContact:(CNContact*)contact {
  NacreOnMain(^{
    nacre_bridge::NacreEmitEventWithObject(picker, kNacrePickerClass,
                                           kNacrePickerContactInternal, contact, "CNContact");
    NacreNotifyPickerDismissed(picker, 0);
  });
}

- (void)contactPicker:(CNContactPickerViewController*)picker
    didSelectContacts:(NSArray<CNContact*>*)contacts {
  NacreOnMain(^{
    [self.pendingContacts addObject:[contacts copy] ?: @[]];
    nacre_bridge::NacreEmitEvent(picker, kNacrePickerClass, kNacrePickerContactsInternal);
    NacreNotifyPickerDismissed(picker, 0);
  });
}

- (void)contactPicker:(CNContactPickerViewController*)picker
    didSelectContactProperty:(CNContactProperty*)contactProperty {
  NacreOnMain(^{
    nacre_bridge::NacreEmitEventWithObject(picker, kNacrePickerClass,
                                           kNacrePickerPropertyInternal, contactProperty,
                                           "CNContactProperty");
    NacreNotifyPickerDismissed(picker, 0);
  });
}

@end

namespace nacre_bridge {

NACRE_ENUM_MAP(ContactFormatterStyle, CNContactFormatterStyle,
               @"fullName": @(CNContactFormatterStyleFullName),
               @"phoneticFullName": @(CNContactFormatterStylePhoneticFullName))

// Contact field names (the CNContact…Key constants in CNContact.h). The JS side writes the names
// on the left. Measured, the values of these thirty constants are the property names themselves,
// but that's an implementation detail, so look them up by constant rather than handing the string
// from JS straight to the system.
//
// An ordered array of "name, constant" rather than a dictionary: listing the valid values in an
// error needs a stable order, here the header's order
static NSArray<NSArray<NSString*>*>* ContactKeyPairs(void) {
  static NSArray<NSArray<NSString*>*>* pairs;
  static dispatch_once_t once;
  dispatch_once(&once, ^{
    pairs = @[
      @[ @"identifier", CNContactIdentifierKey ],
      @[ @"namePrefix", CNContactNamePrefixKey ],
      @[ @"givenName", CNContactGivenNameKey ],
      @[ @"middleName", CNContactMiddleNameKey ],
      @[ @"familyName", CNContactFamilyNameKey ],
      @[ @"previousFamilyName", CNContactPreviousFamilyNameKey ],
      @[ @"nameSuffix", CNContactNameSuffixKey ],
      @[ @"nickname", CNContactNicknameKey ],
      @[ @"organizationName", CNContactOrganizationNameKey ],
      @[ @"departmentName", CNContactDepartmentNameKey ],
      @[ @"jobTitle", CNContactJobTitleKey ],
      @[ @"phoneticGivenName", CNContactPhoneticGivenNameKey ],
      @[ @"phoneticMiddleName", CNContactPhoneticMiddleNameKey ],
      @[ @"phoneticFamilyName", CNContactPhoneticFamilyNameKey ],
      @[ @"phoneticOrganizationName", CNContactPhoneticOrganizationNameKey ],
      @[ @"birthday", CNContactBirthdayKey ],
      @[ @"nonGregorianBirthday", CNContactNonGregorianBirthdayKey ],
      @[ @"note", CNContactNoteKey ],
      @[ @"imageData", CNContactImageDataKey ],
      @[ @"thumbnailImageData", CNContactThumbnailImageDataKey ],
      @[ @"imageDataAvailable", CNContactImageDataAvailableKey ],
      @[ @"contactType", CNContactTypeKey ],
      @[ @"phoneNumbers", CNContactPhoneNumbersKey ],
      @[ @"emailAddresses", CNContactEmailAddressesKey ],
      @[ @"postalAddresses", CNContactPostalAddressesKey ],
      @[ @"dates", CNContactDatesKey ],
      @[ @"urlAddresses", CNContactUrlAddressesKey ],
      @[ @"contactRelations", CNContactRelationsKey ],
      @[ @"socialProfiles", CNContactSocialProfilesKey ],
      @[ @"instantMessageAddresses", CNContactInstantMessageAddressesKey ],
    ];
  });
  return pairs;
}

// name -> constant. Returns nil when unknown (or not a string at all)
static NSString* ContactKeyFromName(id name) {
  if (![name isKindOfClass:NSString.class]) return nil;
  for (NSArray<NSString*>* pair in ContactKeyPairs()) {
    if ([pair[0] isEqualToString:name]) return pair[1];
  }
  return nil;
}

// constant -> name. Ones not in the table are passed as is: when the system adds new fields
// later, they must not be lost when the user selects one
static NSString* NameForContactKey(NSString* key) {
  for (NSArray<NSString*>* pair in ContactKeyPairs()) {
    if ([pair[1] isEqualToString:key]) return pair[0];
  }
  return key;
}

static NSString* NamesForContactKey(void) {
  NSMutableArray<NSString*>* names = [NSMutableArray array];
  for (NSArray<NSString*>* pair in ContactKeyPairs()) [names addObject:pair[0]];
  return [names componentsJoinedByString:@" / "];
}

static CNContact* SelfContact(nacre::NativeCall& call, const char* what) {
  void* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(std::string(what) + ": Illegal invocation");
    return nil;
  }
  id obj = (__bridge id)raw;
  return [obj isKindOfClass:CNContact.class] ? (CNContact*)obj : nil;
}

template <typename T>
static T* SelfAs(nacre::NativeCall& call, Class cls, const char* what) {
  void* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(std::string(what) + ": Illegal invocation");
    return nil;
  }
  id obj = (__bridge id)raw;
  if (![obj isKindOfClass:cls]) {
    call.ThrowTypeError(std::string(what) + ": Illegal invocation");
    return nil;
  }
  return (T*)obj;
}

static void ReturnContactText(nacre::NativeCall& call, CNContact* contact, NSString* key) {
  if (!contact) return;
  if (![contact isKeyAvailable:key]) {
    call.ThrowTypeError("CNContact: this contact does not carry the requested field");
    return;
  }
  id value = [contact valueForKey:key];
  call.ReturnUtf16(Utf16FromNSString([value isKindOfClass:NSString.class] ? value : @""));
}

static void ReturnContactLabeledArray(nacre::NativeCall& call, CNContact* contact, NSString* key,
                                      const char* slot) {
  if (!contact) return;
  if (![contact isKeyAvailable:key]) {
    call.ReturnNativeArray({});
    return;
  }
  NSArray<CNLabeledValue*>* items = [contact valueForKey:key];
  std::vector<nacre::NativeObjectRef> refs;
  std::vector<nacre::JsValue> owned;
  refs.reserve(items.count);
  owned.reserve(items.count);
  for (CNLabeledValue* item in items) {
    nacre::NativeObjectRef ref{NacreKeep(item), "CNLabeledValue"};
    refs.push_back(ref);
    owned.push_back(call.WrapObject(ref));
  }
  call.OwnAll(slot, owned);
  call.ReturnNativeArray(refs);
}

static void ReturnContactValue(nacre::NativeCall& call, const char* slot, id value) {
  if ([value isKindOfClass:NSString.class]) {
    call.Own(slot, {nullptr});
    call.ReturnUtf16(Utf16FromNSString(value));
    return;
  }
  if ([value isKindOfClass:CNPhoneNumber.class]) {
    call.ReturnOwnedNative(slot, {NacreKeep(value), "CNPhoneNumber"});
    return;
  }
  call.Own(slot, {nullptr});
  call.ReturnNull();
}

// ---- CNPhoneNumber ----
static void PhoneNumber_GetStringValue(nacre::NativeCall& call, void*) {
  CNPhoneNumber* phone = SelfAs<CNPhoneNumber>(call, CNPhoneNumber.class, "stringValue");
  if (!phone) return;
  call.ReturnUtf16(Utf16FromNSString(phone.stringValue ?: @""));
}

// ---- CNLabeledValue ----
static void LabeledValue_GetIdentifier(nacre::NativeCall& call, void*) {
  CNLabeledValue* item = SelfAs<CNLabeledValue>(call, CNLabeledValue.class, "identifier");
  if (!item) return;
  call.ReturnUtf16(Utf16FromNSString(item.identifier ?: @""));
}

static void LabeledValue_GetLabel(nacre::NativeCall& call, void*) {
  CNLabeledValue* item = SelfAs<CNLabeledValue>(call, CNLabeledValue.class, "label");
  if (!item) return;
  if (item.label == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnUtf16(Utf16FromNSString(item.label));
}

static void LabeledValue_GetValue(nacre::NativeCall& call, void*) {
  CNLabeledValue* item = SelfAs<CNLabeledValue>(call, CNLabeledValue.class, "value");
  if (!item) return;
  ReturnContactValue(call, "value", item.value);
}

static void LabeledValue_LocalizedStringForLabel(nacre::NativeCall& call, void*) {
  bool isNull = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &isNull, &u16)) return;
  NSString* label = isNull ? @"" : NSStringFromUtf16(u16);
  NSString* localized = [CNLabeledValue localizedStringForLabel:label] ?: label;
  call.ReturnUtf16(Utf16FromNSString(localized));
}

// ---- CNContact ----
static void Contact_GetIdentifier(nacre::NativeCall& call, void*) {
  CNContact* contact = SelfContact(call, "identifier");
  if (!contact) return;
  call.ReturnUtf16(Utf16FromNSString(contact.identifier ?: @""));
}

static void Contact_GetGivenName(nacre::NativeCall& call, void*) {
  ReturnContactText(call, SelfContact(call, "givenName"), CNContactGivenNameKey);
}

static void Contact_GetFamilyName(nacre::NativeCall& call, void*) {
  ReturnContactText(call, SelfContact(call, "familyName"), CNContactFamilyNameKey);
}

static void Contact_GetOrganizationName(nacre::NativeCall& call, void*) {
  ReturnContactText(call, SelfContact(call, "organizationName"), CNContactOrganizationNameKey);
}

static void Contact_GetPhoneNumbers(nacre::NativeCall& call, void*) {
  ReturnContactLabeledArray(call, SelfContact(call, "phoneNumbers"), CNContactPhoneNumbersKey,
                            "phoneNumbers");
}

static void Contact_GetEmailAddresses(nacre::NativeCall& call, void*) {
  ReturnContactLabeledArray(call, SelfContact(call, "emailAddresses"), CNContactEmailAddressesKey,
                            "emailAddresses");
}

static void Contact_IsKeyAvailable(nacre::NativeCall& call, void*) {
  CNContact* contact = SelfContact(call, "isKeyAvailable");
  if (!contact) return;
  id keyVal = NSNull.null;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (call.IsStringValue(call.Arg(0))) {
      std::u16string u16;
      if (!call.AsUtf16Value(call.Arg(0), &u16)) return;
      keyVal = NSStringFromUtf16(u16);
    } else if (call.IsNumberValue(call.Arg(0))) {
      double num = 0;
      if (call.AsDoubleValue(call.Arg(0), "key", &num)) keyVal = @(num);
    }
  }
  NSString* key = ContactKeyFromName(keyVal);
  if (key == nil) {
    call.ThrowTypeError(EnumError(@"isKeyAvailable", keyVal, NamesForContactKey()));
    return;
  }
  call.ReturnBool([contact isKeyAvailable:key] ? true : false);
}

// ---- CNContactProperty ----
static void ContactProperty_GetContact(nacre::NativeCall& call, void*) {
  CNContactProperty* prop =
      SelfAs<CNContactProperty>(call, CNContactProperty.class, "contact");
  if (!prop) return;
  call.ReturnOwnedNative("contact", {NacreKeep(prop.contact), "CNContact"});
}

static void ContactProperty_GetKey(nacre::NativeCall& call, void*) {
  CNContactProperty* prop = SelfAs<CNContactProperty>(call, CNContactProperty.class, "key");
  if (!prop) return;
  call.ReturnUtf16(Utf16FromNSString(NameForContactKey(prop.key ?: @"")));
}

static void ContactProperty_GetValue(nacre::NativeCall& call, void*) {
  CNContactProperty* prop = SelfAs<CNContactProperty>(call, CNContactProperty.class, "value");
  if (!prop) return;
  ReturnContactValue(call, "value", prop.value);
}

static void ContactProperty_GetIdentifier(nacre::NativeCall& call, void*) {
  CNContactProperty* prop =
      SelfAs<CNContactProperty>(call, CNContactProperty.class, "identifier");
  if (!prop) return;
  if (prop.identifier == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnUtf16(Utf16FromNSString(prop.identifier));
}

static void ContactProperty_GetLabel(nacre::NativeCall& call, void*) {
  CNContactProperty* prop = SelfAs<CNContactProperty>(call, CNContactProperty.class, "label");
  if (!prop) return;
  if (prop.label == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnUtf16(Utf16FromNSString(prop.label));
}

// ---- CNContactFormatter ----
static void ContactFormatter_StringFromContact(nacre::NativeCall& call, void*) {
  // Validate the style before the contact: a wrong style has nothing to do with the contact, and
  // each error is reported on its own.
  id styleVal = NSNull.null;
  if (call.HasField(1, "style")) {
    nacre::JsValue f = call.Field(call.Arg(1), "style");
    if (call.IsStringValue(f)) {
      std::u16string u16;
      if (!call.AsUtf16Value(f, &u16)) return;
      styleVal = NSStringFromUtf16(u16);
    } else if (call.IsNumberValue(f)) {
      double num = 0;
      if (call.AsDoubleValue(f, "style", &num)) styleVal = @(num);
    } else {
      styleVal = @"(invalid)";
    }
  }
  CNContactFormatterStyle style;
  if (!ContactFormatterStyleFromName(styleVal, &style)) {
    call.ThrowTypeError(EnumError(@"style", styleVal, NamesForContactFormatterStyle()));
    return;
  }
  void* raw = nullptr;
  if (!call.AsNative(0, "CNContact", false, "stringFromContact", &raw)) return;
  CNContact* contact = (__bridge CNContact*)raw;
  id<CNKeyDescriptor> required = [CNContactFormatter descriptorForRequiredKeysForStyle:style];
  if (![contact areKeysAvailable:@[required]]) {
    call.ThrowTypeError(
        "stringFromContact: this contact does not carry the name fields this style needs");
    return;
  }
  NSString* result = [CNContactFormatter stringFromContact:contact style:style];
  if (result == nil) {
    call.ReturnNull();
    return;
  }
  call.ReturnUtf16(Utf16FromNSString(result));
}

// ---- CNContactPickerViewController ----
static void Picker_Ctor(nacre::NativeCall& call, void*) {
  CNContactPickerViewController* picker = [[CNContactPickerViewController alloc] init];
  NacreContactPickerDelegate* d = [NacreContactPickerDelegate new];
  objc_setAssociatedObject(picker, kNacreContactPickerDelegateKey, d,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  picker.delegate = d;
  call.BindSelf({NacreKeep(picker), "CNContactPickerViewController"});
}

static void Picker_GetDisplayedPropertyKeys(nacre::NativeCall& call, void*) {
  CNContactPickerViewController* picker =
      SelfAs<CNContactPickerViewController>(call, CNContactPickerViewController.class,
                                            "displayedPropertyKeys");
  if (!picker) return;
  NSArray<NSString*>* keys = picker.displayedPropertyKeys;
  if (keys == nil) {
    call.ReturnNull();
    return;
  }
  std::vector<std::string> names;
  names.reserve(keys.count);
  for (NSString* k in keys) {
    names.push_back([NameForContactKey(k) UTF8String] ?: "");
  }
  call.ReturnStringArray(names);
}

static void Picker_SetDisplayedPropertyKeys(nacre::NativeCall& call, void*) {
  CNContactPickerViewController* picker =
      SelfAs<CNContactPickerViewController>(call, CNContactPickerViewController.class,
                                            "displayedPropertyKeys");
  if (!picker) return;
  bool isNull = false;
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(0, "displayedPropertyKeys must be an array of contact key names or null",
                      true, &isNull, &items)) {
    return;
  }
  if (isNull) {
    picker.displayedPropertyKeys = nil;
    return;
  }
  NSMutableArray<NSString*>* keys = [NSMutableArray arrayWithCapacity:items.size()];
  for (nacre::JsValue item : items) {
    id badVal = NSNull.null;
    if (call.IsStringValue(item)) {
      std::u16string u16;
      if (!call.AsUtf16Value(item, &u16)) return;
      NSString* name = NSStringFromUtf16(u16);
      NSString* k = ContactKeyFromName(name);
      if (k != nil) {
        [keys addObject:k];
        continue;
      }
      badVal = name;
    } else if (call.IsNumberValue(item)) {
      double num = 0;
      if (call.AsDoubleValue(item, "displayedPropertyKeys", &num)) badVal = @(num);
    }
    call.Warn(EnumError(@"displayedPropertyKeys", badVal, NamesForContactKey()));
    return;
  }
  picker.displayedPropertyKeys = keys;
}

static void Picker_TakeSelectedContacts(nacre::NativeCall& call, void*) {
  CNContactPickerViewController* picker =
      SelfAs<CNContactPickerViewController>(call, CNContactPickerViewController.class,
                                            "__takeSelectedContacts");
  if (!picker) return;
  NacreContactPickerDelegate* d = objc_getAssociatedObject(picker, kNacreContactPickerDelegateKey);
  NSArray<CNContact*>* contacts = d.pendingContacts.firstObject;
  if (contacts != nil) [d.pendingContacts removeObjectAtIndex:0];
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(contacts.count);
  for (CNContact* contact in contacts) {
    refs.push_back({NacreKeep(contact), "CNContact"});
  }
  call.ReturnNativeArray(refs);
}

// ---- Subscriptions ----
static NacreSubscribed ContactsSetSubscription(id object, NSString* type, BOOL on,
                                               std::string* error) {
  if (![object isKindOfClass:CNContactPickerViewController.class]) return false;
  BOOL mine = [type isEqualToString:kNacrePickerCancel] ||
              [type isEqualToString:kNacrePickerContact] ||
              [type isEqualToString:kNacrePickerContacts] ||
              [type isEqualToString:kNacrePickerProperty];
  if (!mine) return false;
  CNContactPickerViewController* picker = (CNContactPickerViewController*)object;
  NacreContactPickerDelegate* d = objc_getAssociatedObject(picker, kNacreContactPickerDelegateKey);
  if (d == nil) {
    *error = "addEventListener: this CNContactPickerViewController was not created by "
             "new CNContactPickerViewController(), so it cannot report selections";
    return true;
  }
  if (on) {
    [d.types addObject:type];
  } else {
    [d.types removeObject:type];
  }
  // Which methods the delegate implements has changed. Set it again so the picker asks again: the
  // header doesn't say when it asks, and this covers both the moment the delegate is set and the
  // moment it is presented
  picker.delegate = nil;
  picker.delegate = d;
  return true;
}

static void RegisterContactsClasses() {
  {
    nacre::NativeClassDef def;
    def.name = "CNPhoneNumber";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "is returned by the picker, not by new";
    def.properties = {
        {"stringValue", PhoneNumber_GetStringValue, nullptr, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "CNLabeledValue";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "is returned by the picker, not by new";
    def.properties = {
        {"identifier", LabeledValue_GetIdentifier, nullptr, nullptr},
        {"label", LabeledValue_GetLabel, nullptr, nullptr},
        {"value", LabeledValue_GetValue, nullptr, nullptr},
    };
    def.static_methods = {
        {"localizedStringForLabel", LabeledValue_LocalizedStringForLabel, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "CNContact";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "is returned by the picker, not by new";
    def.properties = {
        {"identifier", Contact_GetIdentifier, nullptr, nullptr},
        {"givenName", Contact_GetGivenName, nullptr, nullptr},
        {"familyName", Contact_GetFamilyName, nullptr, nullptr},
        {"organizationName", Contact_GetOrganizationName, nullptr, nullptr},
        {"phoneNumbers", Contact_GetPhoneNumbers, nullptr, nullptr},
        {"emailAddresses", Contact_GetEmailAddresses, nullptr, nullptr},
    };
    def.methods = {
        {"isKeyAvailable", Contact_IsKeyAvailable, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "CNContactProperty";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "is returned by the picker, not by new";
    def.properties = {
        {"contact", ContactProperty_GetContact, nullptr, nullptr},
        {"key", ContactProperty_GetKey, nullptr, nullptr},
        {"value", ContactProperty_GetValue, nullptr, nullptr},
        {"identifier", ContactProperty_GetIdentifier, nullptr, nullptr},
        {"label", ContactProperty_GetLabel, nullptr, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "CNContactFormatter";
    def.super_name = "NSObject";
    def.constructable = false;
    def.unconstructable_hint = "has no instances here";
    def.static_methods = {
        {"stringFromContact", ContactFormatter_StringFromContact, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
  {
    nacre::NativeClassDef def;
    def.name = "CNContactPickerViewController";
    def.super_name = "UIViewController";
    def.constructable = true;
    def.ctor = Picker_Ctor;
    def.properties = {
        {"displayedPropertyKeys", Picker_GetDisplayedPropertyKeys,
         Picker_SetDisplayedPropertyKeys, nullptr},
    };
    def.methods = {
        {"__takeSelectedContacts", Picker_TakeSelectedContacts, nullptr},
    };
    NacreRegisterNativeClass(std::move(def));
  }
}

}  // namespace nacre_bridge

// ---- Registration ----
//
// +load is called automatically when the framework is loaded: when a project installs this
// package, the generated project embeds this framework, with no code needed in the host.
@interface NacreContactsDomain : NSObject
@end

@implementation NacreContactsDomain
+ (void)load {
  nacre_bridge::RegisterContactsClasses();
  nacre_bridge::NacreDomain d;
  d.name = "contacts";
  d.classes = {CNContactPickerViewController.class};
  d.subscribe = nacre_bridge::ContactsSetSubscription;
  nacre_bridge::NacreRegisterDomain(d);
  // The JS half (event classes & internal selection events) is under this framework's own
  // Builtin/parts/
  nacre_bridge::NacreRegisterBuiltinParts(self);
}
@end
