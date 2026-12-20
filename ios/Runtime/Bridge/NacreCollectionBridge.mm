// Custom C++ native bindings for collection domain (constructors, snapshots, data source, list
// methods, events). Standard properties and factories are generated into NacreCollectionGen.mm.

#import "NacreBridge.h"

#import <cmath>
#import <objc/runtime.h>

static const void* kNacreCollectionDelegateKey = &kNacreCollectionDelegateKey;
static const void* kNacreCollectionIdentifiersKey = &kNacreCollectionIdentifiersKey;
static const void* kNacreCollectionSourceKey = &kNacreCollectionSourceKey;

static NSString* const kNacreFallbackCellIdentifier = @"nacre.fallback";

@interface NacreCollectionDelegate : NSObject <UICollectionViewDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreCollectionDelegate

- (void)emit:(NSString*)type from:(UICollectionView*)view at:(NSIndexPath*)path {
  if (![self.types containsObject:type]) return;
  NSDictionary* fields = @{
    @"indexPath": @{@"section": @(path.section), @"item": @(path.item)},
  };
  nacre_bridge::NacreEmitEventWithJSON(view, "UICollectionView", type,
                                       @(nacre_bridge::EncodeJSON(fields).c_str()),
                                       "UICollectionViewItemEvent");
}

- (void)collectionView:(UICollectionView*)collectionView
    didSelectItemAtIndexPath:(NSIndexPath*)indexPath {
  [self emit:@"itemselect" from:collectionView at:indexPath];
}

- (void)collectionView:(UICollectionView*)collectionView
    didDeselectItemAtIndexPath:(NSIndexPath*)indexPath {
  [self emit:@"itemdeselect" from:collectionView at:indexPath];
}

- (void)collectionView:(UICollectionView*)collectionView
       willDisplayCell:(UICollectionViewCell*)cell
    forItemAtIndexPath:(NSIndexPath*)indexPath {
  [self emit:@"beforedisplay" from:collectionView at:indexPath];
}

- (void)collectionView:(UICollectionView*)collectionView
    didEndDisplayingCell:(UICollectionViewCell*)cell
      forItemAtIndexPath:(NSIndexPath*)indexPath {
  [self emit:@"displayend" from:collectionView at:indexPath];
}

@end

namespace nacre_bridge {

namespace {

typedef NSDiffableDataSourceSnapshot<id, id> Snapshot;
typedef UICollectionViewDiffableDataSource<id, id> DataSource;

NACRE_ENUM_MAP(CollectionListAppearance, UICollectionLayoutListAppearance,
               @"plain": @(UICollectionLayoutListAppearancePlain),
               @"grouped": @(UICollectionLayoutListAppearanceGrouped),
               @"insetGrouped": @(UICollectionLayoutListAppearanceInsetGrouped),
               @"sidebar": @(UICollectionLayoutListAppearanceSidebar),
               @"sidebarPlain": @(UICollectionLayoutListAppearanceSidebarPlain))

NACRE_ENUM_MAP(CollectionListHeaderMode, UICollectionLayoutListHeaderMode,
               @"none": @(UICollectionLayoutListHeaderModeNone),
               @"firstItemInSection": @(UICollectionLayoutListHeaderModeFirstItemInSection))

NACRE_MASK_MAP(CollectionScrollPosition, UICollectionViewScrollPosition,
               @"top": @(UICollectionViewScrollPositionTop),
               @"centeredVertically": @(UICollectionViewScrollPositionCenteredVertically),
               @"bottom": @(UICollectionViewScrollPositionBottom),
               @"left": @(UICollectionViewScrollPositionLeft),
               @"centeredHorizontally": @(UICollectionViewScrollPositionCenteredHorizontally),
               @"right": @(UICollectionViewScrollPositionRight))

static NSArray<NSString*>* CollectionEventNames(void) {
  return @[@"itemselect", @"itemdeselect", @"beforedisplay", @"displayend"];
}

struct CellRequest {
  UICollectionView* view = nil;
  NSIndexPath* path = nil;
  UICollectionViewCell* dequeued = nil;
  UICollectionViewCell* provided = nil;
};
static CellRequest* gRequest = nullptr;

static const char* CellClassName(UICollectionViewCell* cell) {
  return [cell isKindOfClass:UICollectionViewListCell.class] ? "UICollectionViewListCell"
                                                             : "UICollectionViewCell";
}

// ---- Argument helpers ----

static NSIndexPath* ReadIndexPathValue(nacre::NativeCall& call, nacre::JsValue v,
                                       const char* what) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) +
                        " needs an index path: an object with non-negative integers section and item");
    return nil;
  }
  double section_d = 0;
  double item_d = 0;
  if (!call.ReadDoubleField(v, "section", (std::string(what) + ".section").c_str(), &section_d)) {
    return nil;
  }
  if (!call.ReadDoubleField(v, "item", (std::string(what) + ".item").c_str(), &item_d)) {
    return nil;
  }
  NSInteger section = static_cast<NSInteger>(std::trunc(section_d));
  NSInteger item = static_cast<NSInteger>(std::trunc(item_d));
  if (section < 0 || item < 0) {
    call.ThrowTypeError(std::string(what) + ": section and item must be non-negative integers");
    return nil;
  }
  return [NSIndexPath indexPathForItem:item inSection:section];
}

static bool ReadCGPointValue(nacre::NativeCall& call, nacre::JsValue v, const char* what,
                             CGPoint* out) {
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " must be a CGPoint");
    return false;
  }
  double x = 0;
  double y = 0;
  if (!call.ReadDoubleField(v, "x", (std::string(what) + ".x").c_str(), &x)) return false;
  if (!call.ReadDoubleField(v, "y", (std::string(what) + ".y").c_str(), &y)) return false;
  *out = CGPointMake(x, y);
  return true;
}

static void ReturnNSIndexPathOrNull(nacre::NativeCall& call, NSIndexPath* path) {
  if (path == nil) {
    call.ReturnNull();
    return;
  }
  double fields[2] = {static_cast<double>(path.section), static_cast<double>(path.item)};
  call.ReturnStruct("NSIndexPath", fields, 2);
}

static NSArray* PathsToJSON(NSArray<NSIndexPath*>* paths) {
  NSMutableArray* out = [NSMutableArray array];
  for (NSIndexPath* path in paths) {
    [out addObject:@{@"section": @(path.section), @"item": @(path.item)}];
  }
  return out;
}

static bool PathExists(UICollectionView* view, NSIndexPath* path) {
  return path.section < view.numberOfSections &&
         path.item < [view numberOfItemsInSection:path.section];
}

static NSIndexPath* ReadExistingPath(nacre::NativeCall& call, UICollectionView* view,
                                     nacre::JsValue v, const char* what) {
  NSIndexPath* path = ReadIndexPathValue(call, v, what);
  if (path == nil) return nil;
  if (!PathExists(view, path)) {
    call.ThrowTypeError([NSString stringWithFormat:@"%s: there is no item at section %ld, item %ld",
                                                   what, (long)path.section, (long)path.item]
                            .UTF8String);
    return nil;
  }
  return path;
}

static id ReadIdentifierValue(nacre::NativeCall& call, nacre::JsValue v, const char* what) {
  if (call.IsStringValue(v)) {
    std::u16string u16;
    if (!call.AsUtf16Value(v, &u16)) return nil;
    return NSStringFromUtf16(u16);
  }
  if (call.IsNumberValue(v)) {
    double d = 0;
    if (!call.AsDoubleValue(v, what, &d)) return nil;
    if (std::isfinite(d) && std::trunc(d) == d && std::fabs(d) <= 9007199254740991.0) {
      return @(static_cast<long long>(d));
    }
  }
  call.ThrowTypeError(std::string(what) + ": identifiers must be strings or integers, got " +
                      call.DescribeValue(v));
  return nil;
}

static NSString* DescribeIdentifier(id value) {
  if ([value isKindOfClass:NSString.class]) return [NSString stringWithFormat:@"\"%@\"", value];
  return [NSString stringWithFormat:@"%@", value];
}

static NSArray* ReadIdentifierList(nacre::NativeCall& call, int index, const char* what,
                                   const char* kind) {
  if (call.ArgCount() <= index || !call.IsObjectValue(call.Arg(index)) ||
      call.IsStringValue(call.Arg(index))) {
    call.ThrowTypeError(std::string(what) + " needs an array of identifiers");
    return nil;
  }
  std::vector<nacre::JsValue> items;
  if (!call.AsJsArray(index, what, false, nullptr, &items)) return nil;
  NSMutableArray* out = [NSMutableArray arrayWithCapacity:items.size()];
  NSMutableSet* seen = [NSMutableSet setWithCapacity:items.size()];
  for (const auto& item : items) {
    id idObj = ReadIdentifierValue(call, item, what);
    if (idObj == nil) return nil;
    if ([seen containsObject:idObj]) {
      call.ThrowTypeError([NSString stringWithFormat:@"%s: %s identifier %@ appears more than once",
                                                     what, kind, DescribeIdentifier(idObj)]
                              .UTF8String);
      return nil;
    }
    [seen addObject:idObj];
    [out addObject:idObj];
  }
  return out;
}

static bool HasSection(Snapshot* snapshot, id identifier) {
  return [snapshot indexOfSectionIdentifier:identifier] != NSNotFound;
}
static bool HasItem(Snapshot* snapshot, id identifier) {
  return [snapshot indexOfItemIdentifier:identifier] != NSNotFound;
}

static bool NeedSection(nacre::NativeCall& call, Snapshot* snapshot, id identifier,
                        const char* what) {
  if (HasSection(snapshot, identifier)) return true;
  call.ThrowTypeError([NSString stringWithFormat:@"%s: there is no section with identifier %@",
                                                 what, DescribeIdentifier(identifier)]
                          .UTF8String);
  return false;
}

static bool NeedItem(nacre::NativeCall& call, Snapshot* snapshot, id identifier,
                     const char* what) {
  if (HasItem(snapshot, identifier)) return true;
  call.ThrowTypeError([NSString stringWithFormat:@"%s: there is no item with identifier %@", what,
                                                 DescribeIdentifier(identifier)]
                          .UTF8String);
  return false;
}

static NSArray* ReadNewSections(nacre::NativeCall& call, Snapshot* snapshot, int index,
                                const char* what) {
  NSArray* list = ReadIdentifierList(call, index, what, "section");
  if (list == nil) return nil;
  for (id one in list) {
    if (HasSection(snapshot, one)) {
      call.ThrowTypeError([NSString stringWithFormat:
                                        @"%s: section identifier %@ is already in the snapshot",
                                        what, DescribeIdentifier(one)]
                              .UTF8String);
      return nil;
    }
  }
  return list;
}

static NSArray* ReadNewItems(nacre::NativeCall& call, Snapshot* snapshot, int index,
                             const char* what) {
  NSArray* list = ReadIdentifierList(call, index, what, "item");
  if (list == nil) return nil;
  if (list.count == 0) return list;
  NSSet* existing = [NSSet setWithArray:snapshot.itemIdentifiers];
  for (id one in list) {
    if ([existing containsObject:one]) {
      call.ThrowTypeError([NSString stringWithFormat:
                                        @"%s: item identifier %@ is already in the snapshot", what,
                                        DescribeIdentifier(one)]
                              .UTF8String);
      return nil;
    }
  }
  return list;
}

static NSArray* ReadKnownSections(nacre::NativeCall& call, Snapshot* snapshot, int index,
                                  const char* what) {
  NSArray* list = ReadIdentifierList(call, index, what, "section");
  if (list == nil) return nil;
  for (id one in list) {
    if (!NeedSection(call, snapshot, one, what)) return nil;
  }
  return list;
}

static NSArray* ReadKnownItems(nacre::NativeCall& call, Snapshot* snapshot, int index,
                               const char* what) {
  NSArray* list = ReadIdentifierList(call, index, what, "item");
  if (list == nil) return nil;
  for (id one in list) {
    if (!NeedItem(call, snapshot, one, what)) return nil;
  }
  return list;
}

static NSArray* PresentOnly(NSArray* list, bool (*has)(Snapshot*, id), Snapshot* snapshot) {
  NSMutableArray* out = [NSMutableArray array];
  for (id one in list) {
    if (has(snapshot, one)) [out addObject:one];
  }
  return out;
}

struct AnchorSpec {
  id identifier = nil;
  bool before = false;
};

static bool ReadAnchorOption(nacre::NativeCall& call, int index, const char* beforeKey,
                             const char* afterKey, const char* what, AnchorSpec* out) {
  if (call.ArgCount() <= index || call.IsNullOrUndefined(index) ||
      !call.IsObjectValue(call.Arg(index))) {
    call.ThrowTypeError(std::string(what) + " needs exactly one of { " + beforeKey + " } or { " +
                        afterKey + " }");
    return false;
  }
  nacre::JsValue opts = call.Arg(index);
  bool hasBefore = call.HasField(index, beforeKey);
  bool hasAfter = call.HasField(index, afterKey);
  if (hasBefore == hasAfter) {
    call.ThrowTypeError(std::string(what) + " needs exactly one of { " + beforeKey + " } or { " +
                        afterKey + " }");
    return false;
  }
  nacre::JsValue rawId = call.Field(opts, hasBefore ? beforeKey : afterKey);
  id idObj = ReadIdentifierValue(call, rawId, what);
  if (idObj == nil) return false;
  out->identifier = idObj;
  out->before = hasBefore;
  return true;
}

// ---- Subscription ----

static NacreSubscribed CollectionSetSubscription(id object, NSString* type, BOOL on,
                                                 std::string* error) {
  if (![object isKindOfClass:UICollectionView.class]) return false;
  if (![CollectionEventNames() containsObject:type]) return false;
  UICollectionView* view = (UICollectionView*)object;
  NacreCollectionDelegate* hop = objc_getAssociatedObject(view, kNacreCollectionDelegateKey);
  if (on) {
    if (hop == nil) {
      hop = [NacreCollectionDelegate new];
      hop.types = [NSMutableSet set];
      objc_setAssociatedObject(view, kNacreCollectionDelegateKey, hop,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
      NacreAddDelegatePart(view, hop);
    }
    [hop.types addObject:type];
  } else if (hop != nil) {
    [hop.types removeObject:type];
    if (hop.types.count == 0) {
      NacreRemoveDelegatePart(view, hop);
      objc_setAssociatedObject(view, kNacreCollectionDelegateKey, nil,
                               OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
  }
  return true;
}

// ---- UICollectionLayoutListConfiguration ----

static void ListConfig_headerMode_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? "headerMode: this object is not connected to a scene yet"
                            : "headerMode: Illegal invocation");
    return;
  }
  UICollectionLayoutListConfiguration* o = (__bridge UICollectionLayoutListConfiguration*)raw;
  NSString* name = NameForCollectionListHeaderMode(o.headerMode);
  if (name == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(name));
}

static void ListConfig_headerMode_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? "headerMode: this object is not connected to a scene yet"
                            : "headerMode: Illegal invocation");
    return;
  }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* s = NSStringFromUtf16(u16);
  if ([s isEqualToString:@"supplementary"]) {
    call.ThrowTypeError([NSString stringWithFormat:
                                      @"headerMode \"supplementary\" is not supported yet "
                                      @"(section header views are not available); expected one of: %@",
                                      NamesForCollectionListHeaderMode()]
                            .UTF8String);
    return;
  }
  UICollectionLayoutListHeaderMode mode;
  if (!CollectionListHeaderModeFromName(s, &mode)) {
    call.Warn([NSString stringWithFormat:@"headerMode: unrecognized value \"%@\" (expected one of: %@)",
                                         s, NamesForCollectionListHeaderMode()]
                  .UTF8String);
    return;
  }
  ((__bridge UICollectionLayoutListConfiguration*)raw).headerMode = mode;
}

// ---- UICollectionViewCell ----

static void Cell_contentConfiguration_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? "contentConfiguration: this object is not connected to a scene yet"
                            : "contentConfiguration: Illegal invocation");
    return;
  }
  UICollectionViewCell* cell = (__bridge UICollectionViewCell*)raw;
  id content = cell.contentConfiguration;
  if (![content isKindOfClass:UIListContentConfiguration.class]) content = nil;
  call.ReturnNative({NacreKeep(content), "UIListContentConfiguration"});
}

static void Cell_contentConfiguration_Set(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? "contentConfiguration: this object is not connected to a scene yet"
                            : "contentConfiguration: Illegal invocation");
    return;
  }
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "UIListContentConfiguration", true, "contentConfiguration", &ptr)) {
    return;
  }
  ((__bridge UICollectionViewCell*)raw).contentConfiguration =
      (__bridge UIListContentConfiguration*)ptr;
}

// ---- UICollectionView ----

static void CollectionView_layout_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? "collectionViewLayout: this object is not connected to a scene yet"
                            : "collectionViewLayout: Illegal invocation");
    return;
  }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  UICollectionViewLayout* layout = view.collectionViewLayout;
  const char* clsName = [layout isKindOfClass:UICollectionViewCompositionalLayout.class]
                            ? "UICollectionViewCompositionalLayout"
                            : "UICollectionViewLayout";
  call.ReturnOwnedNative("collectionViewLayout", {NacreKeep(layout), clsName});
}

static void CollectionView_dataSource_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? "dataSource: this object is not connected to a scene yet"
                            : "dataSource: Illegal invocation");
    return;
  }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  id source = objc_getAssociatedObject(view, kNacreCollectionSourceKey);
  if (source != nil && view.dataSource != source) source = nil;
  call.ReturnOwnedNative("dataSource", {NacreKeep(source), "UICollectionViewDiffableDataSource"});
}

static void CollectionView_visibleCells_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(call.IsInstance()
                            ? "visibleCells: this object is not connected to a scene yet"
                            : "visibleCells: Illegal invocation");
    return;
  }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  std::vector<nacre::NativeObjectRef> refs;
  for (UICollectionViewCell* cell in view.visibleCells) {
    refs.push_back({NacreKeep(cell), CellClassName(cell)});
  }
  call.ReturnNativeArray(refs);
}

static void CollectionView_indexPathsForVisibleItems_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(
        call.IsInstance()
            ? "indexPathsForVisibleItems: this object is not connected to a scene yet"
            : "indexPathsForVisibleItems: Illegal invocation");
    return;
  }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  call.ReturnJson(EncodeJSON(PathsToJSON(view.indexPathsForVisibleItems)));
}

static void CollectionView_indexPathsForSelectedItems_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError(
        call.IsInstance()
            ? "indexPathsForSelectedItems: this object is not connected to a scene yet"
            : "indexPathsForSelectedItems: Illegal invocation");
    return;
  }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  call.ReturnJson(EncodeJSON(PathsToJSON(view.indexPathsForSelectedItems ?: @[])));
}

static void CollectionView_RegisterClassNative(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("registerClass: Illegal invocation"); return; }
  std::string className;
  if (!call.AsString(0, &className)) return;
  std::u16string idU16;
  if (!call.AsUtf16(1, &idU16)) return;
  NSString* identifier = NSStringFromUtf16(idU16);
  Class cls = Nil;
  if (className == "UICollectionViewCell") cls = UICollectionViewCell.class;
  else if (className == "UICollectionViewListCell") cls = UICollectionViewListCell.class;
  if (cls == Nil) {
    call.ThrowTypeError("registerClass needs UICollectionViewCell or UICollectionViewListCell");
    return;
  }
  if (identifier.length == 0) {
    call.ThrowTypeError("registerClass needs a non-empty forCellWithReuseIdentifier");
    return;
  }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  [view registerClass:cls forCellWithReuseIdentifier:identifier];
  NSMutableSet* known = objc_getAssociatedObject(view, kNacreCollectionIdentifiersKey);
  if (known == nil) {
    known = [NSMutableSet set];
    objc_setAssociatedObject(view, kNacreCollectionIdentifiersKey, known,
                             OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  [known addObject:identifier];
  call.ReturnUndefined();
}

static void CollectionView_DequeueCell(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("dequeueReusableCellWithReuseIdentifier: Illegal invocation"); return; }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  const char* what = "dequeueReusableCellWithReuseIdentifier";
  if (gRequest == nullptr || gRequest->view != view) {
    call.ThrowTypeError(
        "dequeueReusableCellWithReuseIdentifier can only be called inside the cellProvider of "
        "this collection view's data source");
    return;
  }
  std::u16string idU16;
  if (!call.AsUtf16(0, &idU16)) return;
  NSString* identifier = NSStringFromUtf16(idU16);
  if (call.ArgCount() < 2 || !call.IsObjectValue(call.Arg(1)) ||
      !call.HasField(1, "forIndexPath")) {
    call.ThrowTypeError(
        "dequeueReusableCellWithReuseIdentifier needs an index path: an object with non-negative "
        "integers section and item");
    return;
  }
  nacre::JsValue pathVal = call.Field(call.Arg(1), "forIndexPath");
  NSIndexPath* path = ReadIndexPathValue(call, pathVal, what);
  if (path == nil) return;

  NSSet* known = objc_getAssociatedObject(view, kNacreCollectionIdentifiersKey);
  if (![known containsObject:identifier]) {
    call.ThrowTypeError([NSString stringWithFormat:
                                      @"%s: no cell class is registered for the reuse identifier "
                                      @"%@; call registerClass first",
                                      what, DescribeIdentifier(identifier)]
                            .UTF8String);
    return;
  }
  if (![path isEqual:gRequest->path]) {
    call.ThrowTypeError([NSString stringWithFormat:
                                      @"%s: forIndexPath must be the indexPath that was passed to "
                                      @"cellProvider",
                                      what]
                            .UTF8String);
    return;
  }
  if (gRequest->dequeued != nil) {
    call.ThrowTypeError([NSString stringWithFormat:
                                      @"%s: only one cell can be dequeued for each call of "
                                      @"cellProvider",
                                      what]
                            .UTF8String);
    return;
  }
  UICollectionViewCell* cell = [view dequeueReusableCellWithReuseIdentifier:identifier
                                                               forIndexPath:path];
  gRequest->dequeued = cell;
  nacre::JsValue cellJs = call.WrapObject({NacreKeep(cell), CellClassName(cell)});
  call.OwnOne("cells", cellJs);
  call.ReturnValue(cellJs);
}

static void CollectionView_NumberOfItemsInSection(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("numberOfItemsInSection: Illegal invocation"); return; }
  double section_d = 0;
  if (!call.AsDouble(0, "section", &section_d)) return;
  NSInteger section = static_cast<NSInteger>(std::trunc(section_d));
  UICollectionView* view = (__bridge UICollectionView*)raw;
  if (section < 0 || section >= view.numberOfSections) {
    call.ThrowTypeError([NSString stringWithFormat:@"numberOfItemsInSection: there is no section %ld",
                                                   (long)section]
                            .UTF8String);
    return;
  }
  call.ReturnInt(static_cast<int64_t>([view numberOfItemsInSection:section]));
}

static void CollectionView_CellForItemAtIndexPath(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("cellForItemAtIndexPath: Illegal invocation"); return; }
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  NSIndexPath* path = ReadIndexPathValue(call, arg0, "cellForItemAtIndexPath");
  if (path == nil) return;
  UICollectionView* view = (__bridge UICollectionView*)raw;
  UICollectionViewCell* cell = PathExists(view, path) ? [view cellForItemAtIndexPath:path] : nil;
  call.ReturnNative({NacreKeep(cell), cell != nil ? CellClassName(cell) : "UICollectionViewCell"});
}

static void CollectionView_IndexPathForCell(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("indexPathForCell: Illegal invocation"); return; }
  void* cell_ptr = nullptr;
  if (!call.AsNative(0, "UICollectionViewCell", false, "indexPathForCell", &cell_ptr)) return;
  UICollectionView* view = (__bridge UICollectionView*)raw;
  NSIndexPath* path = [view indexPathForCell:(__bridge UICollectionViewCell*)cell_ptr];
  ReturnNSIndexPathOrNull(call, path);
}

static void CollectionView_IndexPathForItemAtPoint(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("indexPathForItemAtPoint: Illegal invocation"); return; }
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  CGPoint point = CGPointZero;
  if (!ReadCGPointValue(call, arg0, "indexPathForItemAtPoint", &point)) return;
  UICollectionView* view = (__bridge UICollectionView*)raw;
  ReturnNSIndexPathOrNull(call, [view indexPathForItemAtPoint:point]);
}

static bool ReadScrollPositionOption(nacre::NativeCall& call, int optsIndex, const char* key,
                                     bool required, UICollectionViewScrollPosition* outPos) {
  *outPos = UICollectionViewScrollPositionNone;
  if (call.ArgCount() <= optsIndex || call.IsNullOrUndefined(optsIndex) ||
      !call.HasField(optsIndex, key)) {
    if (required) {
      call.ThrowTypeError(std::string(key) + " needs { " + key + " }");
      return false;
    }
    return true;
  }
  nacre::JsValue opts = call.Arg(optsIndex);
  std::vector<std::string> names;
  if (!call.ReadStringArrayField(opts, key, key, &names)) return false;
  NSMutableArray* nsNames = [NSMutableArray arrayWithCapacity:names.size()];
  for (const auto& s : names) [nsNames addObject:@(s.c_str())];
  id bad = nil;
  if (!CollectionScrollPositionFromNames(nsNames, outPos, &bad)) {
    call.ThrowTypeError(EnumError(@(key), bad, NamesForCollectionScrollPosition()));
    return false;
  }
  return true;
}

static void CollectionView_SelectItem(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("selectItemAtIndexPath: Illegal invocation"); return; }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  NSIndexPath* path = nil;
  if (call.ArgCount() == 0 || call.DescribeValue(call.Arg(0)) == "undefined") {
    call.ThrowTypeError(
        "selectItemAtIndexPath needs an index path: an object with non-negative integers section "
        "and item");
    return;
  }
  if (!call.IsNullOrUndefined(0)) {
    path = ReadExistingPath(call, view, call.Arg(0), "selectItemAtIndexPath");
    if (path == nil) return;
  }
  bool animated = false;
  UICollectionViewScrollPosition pos = UICollectionViewScrollPositionNone;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("selectItemAtIndexPath: options must be an object");
      return;
    }
    if (!call.ReadBoolField(call.Arg(1), "animated", false, &animated)) return;
    if (!ReadScrollPositionOption(call, 1, "scrollPosition", false, &pos)) return;
  }
  [view selectItemAtIndexPath:path animated:animated scrollPosition:pos];
  call.ReturnUndefined();
}

static void CollectionView_DeselectItem(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("deselectItemAtIndexPath: Illegal invocation"); return; }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  NSIndexPath* path = ReadExistingPath(call, view, arg0, "deselectItemAtIndexPath");
  if (path == nil) return;
  bool animated = false;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("deselectItemAtIndexPath: options must be an object");
      return;
    }
    if (!call.ReadBoolField(call.Arg(1), "animated", false, &animated)) return;
  }
  [view deselectItemAtIndexPath:path animated:animated];
  call.ReturnUndefined();
}

static void CollectionView_ScrollToItem(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("scrollToItemAtIndexPath: Illegal invocation"); return; }
  UICollectionView* view = (__bridge UICollectionView*)raw;
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  NSIndexPath* path = ReadExistingPath(call, view, arg0, "scrollToItemAtIndexPath");
  if (path == nil) return;
  if (call.ArgCount() < 2 || call.IsNullOrUndefined(1) || !call.IsObjectValue(call.Arg(1)) ||
      !call.HasField(1, "atScrollPosition")) {
    call.ThrowTypeError("scrollToItemAtIndexPath needs { atScrollPosition }");
    return;
  }
  UICollectionViewScrollPosition pos = UICollectionViewScrollPositionNone;
  if (!ReadScrollPositionOption(call, 1, "atScrollPosition", true, &pos)) return;
  bool animated = false;
  if (!call.ReadBoolField(call.Arg(1), "animated", false, &animated)) return;
  [view scrollToItemAtIndexPath:path atScrollPosition:pos animated:animated];
  call.ReturnUndefined();
}

// ---- NSDiffableDataSourceSnapshot ----

static void Snapshot_sectionIdentifiers_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "sectionIdentifiers: this object is not connected to a scene yet" : "sectionIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  call.ReturnJson(EncodeJSON(s.sectionIdentifiers));
}

static void Snapshot_itemIdentifiers_Get(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError(call.IsInstance() ? "itemIdentifiers: this object is not connected to a scene yet" : "itemIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  call.ReturnJson(EncodeJSON(s.itemIdentifiers));
}

static void Snapshot_numberOfItemsInSection(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("numberOfItemsInSection: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  id sec = ReadIdentifierValue(call, arg0, "numberOfItemsInSection");
  if (sec == nil || !NeedSection(call, s, sec, "numberOfItemsInSection")) return;
  call.ReturnInt(static_cast<int64_t>([s numberOfItemsInSection:sec]));
}

static void Snapshot_itemIdentifiersInSectionWithIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("itemIdentifiersInSectionWithIdentifier: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  id sec = ReadIdentifierValue(call, arg0, "itemIdentifiersInSectionWithIdentifier");
  if (sec == nil || !NeedSection(call, s, sec, "itemIdentifiersInSectionWithIdentifier")) return;
  call.ReturnJson(EncodeJSON([s itemIdentifiersInSectionWithIdentifier:sec]));
}

static void Snapshot_sectionIdentifierForSectionContainingItemIdentifier(nacre::NativeCall& call,
                                                                         void*) {
  auto* raw = call.SelfPtr();
  if (!raw) {
    call.ThrowTypeError("sectionIdentifierForSectionContainingItemIdentifier: Illegal invocation");
    return;
  }
  Snapshot* s = (__bridge Snapshot*)raw;
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  id item = ReadIdentifierValue(call, arg0, "sectionIdentifierForSectionContainingItemIdentifier");
  if (item == nil) return;
  if (!HasItem(s, item)) {
    call.ReturnNull();
    return;
  }
  call.ReturnJson(EncodeJSON([s sectionIdentifierForSectionContainingItemIdentifier:item] ?: NSNull.null));
}

static void Snapshot_indexOfItemIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("indexOfItemIdentifier: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  id item = ReadIdentifierValue(call, arg0, "indexOfItemIdentifier");
  if (item == nil) return;
  const NSInteger at = [s indexOfItemIdentifier:item];
  call.ReturnInt(at == NSNotFound ? -1 : static_cast<int64_t>(at));
}

static void Snapshot_indexOfSectionIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("indexOfSectionIdentifier: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  id sec = ReadIdentifierValue(call, arg0, "indexOfSectionIdentifier");
  if (sec == nil) return;
  const NSInteger at = [s indexOfSectionIdentifier:sec];
  call.ReturnInt(at == NSNotFound ? -1 : static_cast<int64_t>(at));
}

static void Snapshot_appendSectionsWithIdentifiers(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("appendSectionsWithIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  NSArray* list = ReadNewSections(call, s, 0, "appendSectionsWithIdentifiers");
  if (list == nil) return;
  [s appendSectionsWithIdentifiers:list];
  call.ReturnUndefined();
}

static void Snapshot_insertSectionsWithIdentifiers(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("insertSectionsWithIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  const char* what = "insertSectionsWithIdentifiers";
  NSArray* list = ReadNewSections(call, s, 0, what);
  if (list == nil) return;
  AnchorSpec anchor;
  if (!ReadAnchorOption(call, 1, "beforeSectionWithIdentifier", "afterSectionWithIdentifier",
                        what, &anchor)) {
    return;
  }
  if (!NeedSection(call, s, anchor.identifier, what)) return;
  if (anchor.before) {
    [s insertSectionsWithIdentifiers:list beforeSectionWithIdentifier:anchor.identifier];
  } else {
    [s insertSectionsWithIdentifiers:list afterSectionWithIdentifier:anchor.identifier];
  }
  call.ReturnUndefined();
}

static void Snapshot_deleteSectionsWithIdentifiers(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("deleteSectionsWithIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  NSArray* list = ReadIdentifierList(call, 0, "deleteSectionsWithIdentifiers", "section");
  if (list == nil) return;
  [s deleteSectionsWithIdentifiers:PresentOnly(list, HasSection, s)];
  call.ReturnUndefined();
}

static void Snapshot_moveSectionWithIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("moveSectionWithIdentifier: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  const char* what = "moveSectionWithIdentifier";
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  id sec = ReadIdentifierValue(call, arg0, what);
  if (sec == nil || !NeedSection(call, s, sec, what)) return;
  AnchorSpec anchor;
  if (!ReadAnchorOption(call, 1, "beforeSectionWithIdentifier", "afterSectionWithIdentifier",
                        what, &anchor)) {
    return;
  }
  if (!NeedSection(call, s, anchor.identifier, what)) return;
  if ([sec isEqual:anchor.identifier]) {
    call.ThrowTypeError("moveSectionWithIdentifier: a section cannot be moved next to itself");
    return;
  }
  if (anchor.before) {
    [s moveSectionWithIdentifier:sec beforeSectionWithIdentifier:anchor.identifier];
  } else {
    [s moveSectionWithIdentifier:sec afterSectionWithIdentifier:anchor.identifier];
  }
  call.ReturnUndefined();
}

static void Snapshot_reloadSectionsWithIdentifiers(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("reloadSectionsWithIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  NSArray* list = ReadKnownSections(call, s, 0, "reloadSectionsWithIdentifiers");
  if (list == nil) return;
  [s reloadSectionsWithIdentifiers:list];
  call.ReturnUndefined();
}

static void Snapshot_appendItemsWithIdentifiers(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("appendItemsWithIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  const char* what = "appendItemsWithIdentifiers";
  NSArray* list = ReadNewItems(call, s, 0, what);
  if (list == nil) return;
  id section = nil;
  if (call.ArgCount() >= 2 && !call.IsNullOrUndefined(1)) {
    if (!call.IsObjectValue(call.Arg(1))) {
      call.ThrowTypeError("appendItemsWithIdentifiers: options must be an object");
      return;
    }
    if (call.HasField(1, "intoSectionWithIdentifier")) {
      nacre::JsValue secVal = call.Field(call.Arg(1), "intoSectionWithIdentifier");
      if (secVal.opaque != nullptr && call.DescribeValue(secVal) != "undefined" &&
          call.DescribeValue(secVal) != "null") {
        section = ReadIdentifierValue(call, secVal, what);
        if (section == nil) return;
      }
    }
  }
  if (section == nil) {
    if (s.numberOfSections == 0) {
      call.ThrowTypeError(
          "appendItemsWithIdentifiers: the snapshot has no sections; append a section first");
      return;
    }
    [s appendItemsWithIdentifiers:list];
  } else {
    if (!NeedSection(call, s, section, what)) return;
    [s appendItemsWithIdentifiers:list intoSectionWithIdentifier:section];
  }
  call.ReturnUndefined();
}

static void Snapshot_insertItemsWithIdentifiers(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("insertItemsWithIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  const char* what = "insertItemsWithIdentifiers";
  NSArray* list = ReadNewItems(call, s, 0, what);
  if (list == nil) return;
  AnchorSpec anchor;
  if (!ReadAnchorOption(call, 1, "beforeItemWithIdentifier", "afterItemWithIdentifier", what,
                        &anchor)) {
    return;
  }
  if (!NeedItem(call, s, anchor.identifier, what)) return;
  if (anchor.before) {
    [s insertItemsWithIdentifiers:list beforeItemWithIdentifier:anchor.identifier];
  } else {
    [s insertItemsWithIdentifiers:list afterItemWithIdentifier:anchor.identifier];
  }
  call.ReturnUndefined();
}

static void Snapshot_deleteItemsWithIdentifiers(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("deleteItemsWithIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  NSArray* list = ReadIdentifierList(call, 0, "deleteItemsWithIdentifiers", "item");
  if (list == nil) return;
  [s deleteItemsWithIdentifiers:PresentOnly(list, HasItem, s)];
  call.ReturnUndefined();
}

static void Snapshot_moveItemWithIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("moveItemWithIdentifier: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  const char* what = "moveItemWithIdentifier";
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  id item = ReadIdentifierValue(call, arg0, what);
  if (item == nil || !NeedItem(call, s, item, what)) return;
  AnchorSpec anchor;
  if (!ReadAnchorOption(call, 1, "beforeItemWithIdentifier", "afterItemWithIdentifier", what,
                        &anchor)) {
    return;
  }
  if (!NeedItem(call, s, anchor.identifier, what)) return;
  if ([item isEqual:anchor.identifier]) {
    call.ThrowTypeError("moveItemWithIdentifier: an item cannot be moved next to itself");
    return;
  }
  if (anchor.before) {
    [s moveItemWithIdentifier:item beforeItemWithIdentifier:anchor.identifier];
  } else {
    [s moveItemWithIdentifier:item afterItemWithIdentifier:anchor.identifier];
  }
  call.ReturnUndefined();
}

static void Snapshot_reloadItemsWithIdentifiers(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("reloadItemsWithIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  NSArray* list = ReadKnownItems(call, s, 0, "reloadItemsWithIdentifiers");
  if (list == nil) return;
  [s reloadItemsWithIdentifiers:list];
  call.ReturnUndefined();
}

static void Snapshot_reconfigureItemsWithIdentifiers(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("reconfigureItemsWithIdentifiers: Illegal invocation"); return; }
  Snapshot* s = (__bridge Snapshot*)raw;
  NSArray* list = ReadKnownItems(call, s, 0, "reconfigureItemsWithIdentifiers");
  if (list == nil) return;
  [s reconfigureItemsWithIdentifiers:list];
  call.ReturnUndefined();
}

// ---- UICollectionViewDiffableDataSource ----

static void DataSource_snapshot(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("snapshot: Illegal invocation"); return; }
  DataSource* ds = (__bridge DataSource*)raw;
  call.ReturnNative({NacreKeep([ds snapshot]), "NSDiffableDataSourceSnapshot"});
}

static void DataSource_applySnapshotWithCompletion(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("applySnapshot: Illegal invocation"); return; }
  void* snap_ptr = nullptr;
  if (!call.AsNative(0, "NSDiffableDataSourceSnapshot", false, "applySnapshot", &snap_ptr)) {
    return;
  }
  bool animating = true;
  if (!call.AsBool(1, &animating)) return;
  double blockId = 0;
  if (!call.AsDouble(2, "completion", &blockId)) return;
  const NSInteger completion = static_cast<NSInteger>(blockId);
  DataSource* ds = (__bridge DataSource*)raw;
  [ds applySnapshot:(__bridge Snapshot*)snap_ptr
      animatingDifferences:animating
                completion:^{
                  NacreCallBlockLater(completion, @"[]");
                }];
  call.ReturnUndefined();
}

static void DataSource_applySnapshotUsingReloadDataWithCompletion(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("applySnapshotUsingReloadData: Illegal invocation"); return; }
  void* snap_ptr = nullptr;
  if (!call.AsNative(0, "NSDiffableDataSourceSnapshot", false, "applySnapshotUsingReloadData",
                     &snap_ptr)) {
    return;
  }
  double blockId = 0;
  if (!call.AsDouble(1, "completion", &blockId)) return;
  const NSInteger completion = static_cast<NSInteger>(blockId);
  DataSource* ds = (__bridge DataSource*)raw;
  [ds applySnapshotUsingReloadData:(__bridge Snapshot*)snap_ptr
                        completion:^{
                          NacreCallBlockLater(completion, @"[]");
                        }];
  call.ReturnUndefined();
}

static void DataSource_provideCell(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) return;
  void* cell_ptr = nullptr;
  if (!call.AsNative(0, "UICollectionViewCell", false, "provideCell", &cell_ptr)) return;
  if (gRequest != nullptr) {
    gRequest->provided = (__bridge UICollectionViewCell*)cell_ptr;
  }
  call.ReturnUndefined();
}

static void DataSource_itemIdentifierForIndexPath(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("itemIdentifierForIndexPath: Illegal invocation"); return; }
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  NSIndexPath* path = ReadIndexPathValue(call, arg0, "itemIdentifierForIndexPath");
  if (path == nil) return;
  DataSource* ds = (__bridge DataSource*)raw;
  call.ReturnJson(EncodeJSON([ds itemIdentifierForIndexPath:path] ?: NSNull.null));
}

static void DataSource_indexPathForItemIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("indexPathForItemIdentifier: Illegal invocation"); return; }
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  id item = ReadIdentifierValue(call, arg0, "indexPathForItemIdentifier");
  if (item == nil) return;
  DataSource* ds = (__bridge DataSource*)raw;
  ReturnNSIndexPathOrNull(call, [ds indexPathForItemIdentifier:item]);
}

static void DataSource_sectionIdentifierForIndex(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("sectionIdentifierForIndex: Illegal invocation"); return; }
  double index_d = 0;
  if (!call.AsDouble(0, "index", &index_d)) return;
  const NSInteger index = static_cast<NSInteger>(std::trunc(index_d));
  DataSource* ds = (__bridge DataSource*)raw;
  id found = index < 0 ? nil : [ds sectionIdentifierForIndex:index];
  call.ReturnJson(EncodeJSON(found ?: NSNull.null));
}

static void DataSource_indexForSectionIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = call.SelfPtr();
  if (!raw) { call.ThrowTypeError("indexForSectionIdentifier: Illegal invocation"); return; }
  nacre::JsValue arg0 = call.ArgCount() > 0 ? call.Arg(0) : nacre::JsValue{nullptr};
  id sec = ReadIdentifierValue(call, arg0, "indexForSectionIdentifier");
  if (sec == nil) return;
  DataSource* ds = (__bridge DataSource*)raw;
  const NSInteger at = [ds indexForSectionIdentifier:sec];
  call.ReturnInt(at == NSNotFound ? -1 : static_cast<int64_t>(at));
}

}  // namespace

// ---- Constructors declared extern by NacreCollectionGen.mm ----

void NacreCollection_UICollectionLayoutListConfiguration_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1 || !call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError(EnumError(
        @"appearance",
        call.ArgCount() > 0 ? @(call.DescribeValue(call.Arg(0)).c_str()) : nil,
        NamesForCollectionListAppearance()));
    return;
  }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSString* s = NSStringFromUtf16(u16);
  UICollectionLayoutListAppearance appearance;
  if (!CollectionListAppearanceFromName(s, &appearance)) {
    call.ThrowTypeError(EnumError(@"appearance", s, NamesForCollectionListAppearance()));
    return;
  }
  UICollectionLayoutListConfiguration* cfg =
      [[UICollectionLayoutListConfiguration alloc] initWithAppearance:appearance];
  call.BindSelf({NacreKeep(cfg), "UICollectionLayoutListConfiguration"});
}

void NacreCollection_UICollectionView_Ctor(nacre::NativeCall& call, void*) {
  void* layout_ptr = nullptr;
  if (!call.AsNative(0, "UICollectionViewLayout", false, "UICollectionView", &layout_ptr)) {
    return;
  }
  UICollectionViewLayout* layout = (__bridge UICollectionViewLayout*)layout_ptr;
  UICollectionView* view = [[UICollectionView alloc] initWithFrame:CGRectZero
                                              collectionViewLayout:layout];
  call.BindSelf({NacreKeep(view), "UICollectionView"});
  call.Own("collectionViewLayout", call.Arg(0));
}

void NacreCollection_UICollectionViewDiffableDataSource_Ctor(nacre::NativeCall& call, void*) {
  void* view_ptr = nullptr;
  if (!call.AsNative(0, "UICollectionView", false, "UICollectionViewDiffableDataSource",
                     &view_ptr)) {
    return;
  }
  UICollectionView* view = (__bridge UICollectionView*)view_ptr;
  [view registerClass:UICollectionViewCell.class
      forCellWithReuseIdentifier:kNacreFallbackCellIdentifier];
  __block __weak DataSource* weakSource = nil;
  DataSource* source = [[UICollectionViewDiffableDataSource alloc]
      initWithCollectionView:view
                cellProvider:^UICollectionViewCell*(UICollectionView* collectionView,
                                                    NSIndexPath* indexPath,
                                                    id itemIdentifier) {
                  CellRequest request;
                  request.view = collectionView;
                  request.path = indexPath;
                  CellRequest* outer = gRequest;
                  gRequest = &request;
                  DataSource* strongSource = weakSource;
                  if (strongSource != nil) {
                    NSDictionary* fields = @{
                      @"section": @(indexPath.section),
                      @"item": @(indexPath.item),
                      @"id": itemIdentifier ?: NSNull.null,
                    };
                    NacreEmitEventSync(strongSource, "UICollectionViewDiffableDataSource",
                                       @"@cell", @(EncodeJSON(fields).c_str()));
                  }
                  gRequest = outer;
                  if (request.provided != nil) return request.provided;
                  UICollectionViewCell* blank = request.dequeued;
                  if (blank == nil) {
                    blank = [collectionView
                        dequeueReusableCellWithReuseIdentifier:kNacreFallbackCellIdentifier
                                                  forIndexPath:indexPath];
                  }
                  blank.contentConfiguration = nil;
                  return blank;
                }];
  weakSource = source;
  objc_setAssociatedObject(view, kNacreCollectionSourceKey, source,
                           OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  call.BindSelf({NacreKeep(source), "UICollectionViewDiffableDataSource"});
  call.OwnOn(call.Arg(0), "dataSource", call.Self());
}

}  // namespace nacre_bridge

@interface NacreCollectionBridgeRegistration : NSObject
@end
@implementation NacreCollectionBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;

  NacreExtendNativeClass(
      "UICollectionLayoutListConfiguration",
      {
          {"headerMode", ListConfig_headerMode_Get, ListConfig_headerMode_Set, nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UICollectionViewCell",
      {
          {"contentConfiguration", Cell_contentConfiguration_Get, Cell_contentConfiguration_Set,
           nullptr},
      },
      {}, {}, {});

  NacreExtendNativeClass(
      "UICollectionView",
      {
          {"collectionViewLayout", CollectionView_layout_Get, nullptr, nullptr},
          {"dataSource", CollectionView_dataSource_Get, nullptr, nullptr},
          {"visibleCells", CollectionView_visibleCells_Get, nullptr, nullptr},
          {"indexPathsForVisibleItems", CollectionView_indexPathsForVisibleItems_Get, nullptr,
           nullptr},
          {"indexPathsForSelectedItems", CollectionView_indexPathsForSelectedItems_Get, nullptr,
           nullptr},
      },
      {
          {"__registerClassNative", CollectionView_RegisterClassNative, nullptr},
          {"dequeueReusableCellWithReuseIdentifier", CollectionView_DequeueCell, nullptr},
          {"numberOfItemsInSection", CollectionView_NumberOfItemsInSection, nullptr},
          {"cellForItemAtIndexPath", CollectionView_CellForItemAtIndexPath, nullptr},
          {"indexPathForCell", CollectionView_IndexPathForCell, nullptr},
          {"indexPathForItemAtPoint", CollectionView_IndexPathForItemAtPoint, nullptr},
          {"selectItemAtIndexPath", CollectionView_SelectItem, nullptr},
          {"deselectItemAtIndexPath", CollectionView_DeselectItem, nullptr},
          {"scrollToItemAtIndexPath", CollectionView_ScrollToItem, nullptr},
      },
      {}, {});

  NacreExtendNativeClass(
      "NSDiffableDataSourceSnapshot",
      {
          {"sectionIdentifiers", Snapshot_sectionIdentifiers_Get, nullptr, nullptr},
          {"itemIdentifiers", Snapshot_itemIdentifiers_Get, nullptr, nullptr},
      },
      {
          {"numberOfItemsInSection", Snapshot_numberOfItemsInSection, nullptr},
          {"itemIdentifiersInSectionWithIdentifier", Snapshot_itemIdentifiersInSectionWithIdentifier,
           nullptr},
          {"sectionIdentifierForSectionContainingItemIdentifier",
           Snapshot_sectionIdentifierForSectionContainingItemIdentifier, nullptr},
          {"indexOfItemIdentifier", Snapshot_indexOfItemIdentifier, nullptr},
          {"indexOfSectionIdentifier", Snapshot_indexOfSectionIdentifier, nullptr},
          {"appendSectionsWithIdentifiers", Snapshot_appendSectionsWithIdentifiers, nullptr},
          {"insertSectionsWithIdentifiers", Snapshot_insertSectionsWithIdentifiers, nullptr},
          {"deleteSectionsWithIdentifiers", Snapshot_deleteSectionsWithIdentifiers, nullptr},
          {"moveSectionWithIdentifier", Snapshot_moveSectionWithIdentifier, nullptr},
          {"reloadSectionsWithIdentifiers", Snapshot_reloadSectionsWithIdentifiers, nullptr},
          {"appendItemsWithIdentifiers", Snapshot_appendItemsWithIdentifiers, nullptr},
          {"insertItemsWithIdentifiers", Snapshot_insertItemsWithIdentifiers, nullptr},
          {"deleteItemsWithIdentifiers", Snapshot_deleteItemsWithIdentifiers, nullptr},
          {"moveItemWithIdentifier", Snapshot_moveItemWithIdentifier, nullptr},
          {"reloadItemsWithIdentifiers", Snapshot_reloadItemsWithIdentifiers, nullptr},
          {"reconfigureItemsWithIdentifiers", Snapshot_reconfigureItemsWithIdentifiers, nullptr},
      },
      {}, {});

  NacreExtendNativeClass(
      "UICollectionViewDiffableDataSource", {},
      {
          {"snapshot", DataSource_snapshot, nullptr},
          {"__applySnapshot", DataSource_applySnapshotWithCompletion, nullptr},
          {"__applySnapshotUsingReloadData",
           DataSource_applySnapshotUsingReloadDataWithCompletion, nullptr},
          {"__provideCell", DataSource_provideCell, nullptr},
          {"itemIdentifierForIndexPath", DataSource_itemIdentifierForIndexPath, nullptr},
          {"indexPathForItemIdentifier", DataSource_indexPathForItemIdentifier, nullptr},
          {"sectionIdentifierForIndex", DataSource_sectionIdentifierForIndex, nullptr},
          {"indexForSectionIdentifier", DataSource_indexForSectionIdentifier, nullptr},
      },
      {}, {});

  NacreDomain d;
  d.name = "collection";
  d.classes = {UICollectionView.class};
  d.subscribe = CollectionSetSubscription;
  NacreRegisterDomain(d);
}
@end
