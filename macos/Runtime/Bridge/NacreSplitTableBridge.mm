// Handwritten bridges for NSSplitView, NSTableColumn, NSTableRowView, NSTableView, and NSOutlineView on macOS.
#import "NacreBridge.h"
#import <objc/runtime.h>
#include <vector>

static const void* kNacreSplitDelegateKey = &kNacreSplitDelegateKey;
static const void* kNacreTableProxyKey = &kNacreTableProxyKey;
static const void* kNacreOutlineProxyKey = &kNacreOutlineProxyKey;

@interface NacreOutlineToken : NSObject
@property(nonatomic, readonly) NSInteger itemId;
- (instancetype)initWithItemId:(NSInteger)itemId;
@end

@implementation NacreOutlineToken
- (instancetype)initWithItemId:(NSInteger)itemId {
  if ((self = [super init])) _itemId = itemId;
  return self;
}
@end

@interface NacreSplitViewDelegateProxy : NSObject <NSSplitViewDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@end

@implementation NacreSplitViewDelegateProxy
- (void)splitViewWillResizeSubviews:(NSNotification*)note {
  if (![self.types containsObject:@"willresizesubviews"] || note.object == nil) return;
  nacre_bridge::NacreEmitEvent(note.object, "NSSplitView", @"willresizesubviews");
}
- (void)splitViewDidResizeSubviews:(NSNotification*)note {
  if (![self.types containsObject:@"didresizesubviews"] || note.object == nil) return;
  nacre_bridge::NacreEmitEvent(note.object, "NSSplitView", @"didresizesubviews");
}
@end

namespace {
struct TableSyncAnswer {
  bool hasValue = false;
  bool boolValue = false;
  double numberValue = 0.0;
  int64_t intValue = 0;
  void* ptrValue = nullptr;
};
std::vector<TableSyncAnswer>& AnswerStack() {
  static std::vector<TableSyncAnswer> stack;
  return stack;
}
}  // namespace

@interface NacreTableProxy : NSObject <NSTableViewDataSource, NSTableViewDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@property(nonatomic) NSInteger numberOfRowsId;
@property(nonatomic) NSInteger viewForColumnId;
@property(nonatomic) NSInteger rowViewId;
@property(nonatomic) NSInteger heightOfRowId;
@property(nonatomic) NSInteger isGroupRowId;
@property(nonatomic) NSInteger shouldSelectRowId;
@end

@implementation NacreTableProxy

- (NSInteger)numberOfRowsInTableView:(NSTableView*)tableView {
  (void)tableView;
  if (self.numberOfRowsId <= 0) return 0;
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.numberOfRowsId, @"[]");
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return ans.hasValue ? static_cast<NSInteger>(ans.numberValue) : 0;
}

- (nullable NSView*)tableView:(NSTableView*)tableView
           viewForTableColumn:(nullable NSTableColumn*)tableColumn
                          row:(NSInteger)row {
  if (self.viewForColumnId <= 0) return nil;
  NSInteger colIdx = tableColumn != nil ? [tableView.tableColumns indexOfObjectIdenticalTo:tableColumn] : NSNotFound;
  NSString* args = [NSString stringWithFormat:@"[%ld,%ld]",
                    colIdx == NSNotFound ? -1L : static_cast<long>(colIdx),
                    static_cast<long>(row)];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.viewForColumnId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  id obj = ans.hasValue && ans.ptrValue != nullptr ? (__bridge id)ans.ptrValue : nil;
  return [obj isKindOfClass:NSView.class] ? (NSView*)obj : nil;
}

- (nullable NSTableRowView*)tableView:(NSTableView*)tableView rowViewForRow:(NSInteger)row {
  (void)tableView;
  if (self.rowViewId <= 0) return nil;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>(row)];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.rowViewId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  id obj = ans.hasValue && ans.ptrValue != nullptr ? (__bridge id)ans.ptrValue : nil;
  return [obj isKindOfClass:NSTableRowView.class] ? (NSTableRowView*)obj : nil;
}

- (CGFloat)tableView:(NSTableView*)tableView heightOfRow:(NSInteger)row {
  if (self.heightOfRowId <= 0) return tableView.rowHeight;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>(row)];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.heightOfRowId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return (ans.hasValue && ans.numberValue > 0) ? ans.numberValue : tableView.rowHeight;
}

- (BOOL)tableView:(NSTableView*)tableView isGroupRow:(NSInteger)row {
  (void)tableView;
  if (self.isGroupRowId <= 0) return NO;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>(row)];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.isGroupRowId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return ans.hasValue ? (ans.boolValue ? YES : NO) : NO;
}

- (BOOL)tableView:(NSTableView*)tableView shouldSelectRow:(NSInteger)row {
  (void)tableView;
  if (self.shouldSelectRowId <= 0) return YES;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>(row)];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.shouldSelectRowId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return ans.hasValue ? (ans.boolValue ? YES : NO) : YES;
}

- (void)tableViewSelectionDidChange:(NSNotification*)note {
  if ([self.types containsObject:@"selectionchange"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSTableView", @"selectionchange");
}
- (void)tableViewSelectionIsChanging:(NSNotification*)note {
  if ([self.types containsObject:@"selectionchanging"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSTableView", @"selectionchanging");
}
- (void)tableViewColumnDidMove:(NSNotification*)note {
  if ([self.types containsObject:@"columnmove"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSTableView", @"columnmove");
}
- (void)tableViewColumnDidResize:(NSNotification*)note {
  if ([self.types containsObject:@"columnresize"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSTableView", @"columnresize");
}

@end

@interface NacreOutlineProxy : NSObject <NSOutlineViewDataSource, NSOutlineViewDelegate>
@property(nonatomic, strong) NSMutableSet<NSString*>* types;
@property(nonatomic, strong) NSMutableDictionary<NSNumber*, NacreOutlineToken*>* tokens;
@property(nonatomic) NSInteger numberOfChildrenId;
@property(nonatomic) NSInteger childOfItemId;
@property(nonatomic) NSInteger isItemExpandableId;
@property(nonatomic) NSInteger viewForColumnId;
@property(nonatomic) NSInteger rowViewId;
@property(nonatomic) NSInteger heightOfRowByItemId;
@property(nonatomic) NSInteger isGroupItemId;
@property(nonatomic) NSInteger shouldExpandItemId;
@property(nonatomic) NSInteger shouldCollapseItemId;
@end

@implementation NacreOutlineProxy

- (instancetype)init {
  if ((self = [super init])) {
    _types = [NSMutableSet set];
    _tokens = [NSMutableDictionary dictionary];
  }
  return self;
}

- (NacreOutlineToken*)tokenForId:(NSInteger)itemId {
  if (itemId <= 0) return nil;
  NSNumber* key = @(itemId);
  NacreOutlineToken* tok = self.tokens[key];
  if (tok == nil) {
    tok = [[NacreOutlineToken alloc] initWithItemId:itemId];
    self.tokens[key] = tok;
  }
  return tok;
}

+ (NSInteger)idOfItem:(id _Nullable)item {
  return [item isKindOfClass:NacreOutlineToken.class] ? ((NacreOutlineToken*)item).itemId : 0;
}

- (NSInteger)outlineView:(NSOutlineView*)outlineView numberOfChildrenOfItem:(nullable id)item {
  (void)outlineView;
  if (self.numberOfChildrenId <= 0) return 0;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>([NacreOutlineProxy idOfItem:item])];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.numberOfChildrenId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return ans.hasValue ? static_cast<NSInteger>(ans.numberValue) : 0;
}

- (id)outlineView:(NSOutlineView*)outlineView child:(NSInteger)index ofItem:(nullable id)item {
  (void)outlineView;
  if (self.childOfItemId <= 0) return [NSNull null];
  NSString* args = [NSString stringWithFormat:@"[%ld,%ld]", static_cast<long>(index),
                    static_cast<long>([NacreOutlineProxy idOfItem:item])];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.childOfItemId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  NacreOutlineToken* tok = ans.hasValue ? [self tokenForId:static_cast<NSInteger>(ans.intValue)] : nil;
  return tok ?: (id)[NSNull null];
}

- (BOOL)outlineView:(NSOutlineView*)outlineView isItemExpandable:(id)item {
  (void)outlineView;
  if (self.isItemExpandableId <= 0) return NO;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>([NacreOutlineProxy idOfItem:item])];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.isItemExpandableId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return ans.hasValue ? (ans.boolValue ? YES : NO) : NO;
}

- (nullable NSView*)outlineView:(NSOutlineView*)outlineView
             viewForTableColumn:(nullable NSTableColumn*)tableColumn
                           item:(id)item {
  if (self.viewForColumnId <= 0) return nil;
  NSInteger colIdx = tableColumn != nil ? [outlineView.tableColumns indexOfObjectIdenticalTo:tableColumn] : NSNotFound;
  NSString* args = [NSString stringWithFormat:@"[%ld,%ld]",
                    colIdx == NSNotFound ? -1L : static_cast<long>(colIdx),
                    static_cast<long>([NacreOutlineProxy idOfItem:item])];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.viewForColumnId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  id obj = ans.hasValue && ans.ptrValue != nullptr ? (__bridge id)ans.ptrValue : nil;
  return [obj isKindOfClass:NSView.class] ? (NSView*)obj : nil;
}

- (nullable NSTableRowView*)outlineView:(NSOutlineView*)outlineView rowViewForItem:(id)item {
  (void)outlineView;
  if (self.rowViewId <= 0) return nil;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>([NacreOutlineProxy idOfItem:item])];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.rowViewId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  id obj = ans.hasValue && ans.ptrValue != nullptr ? (__bridge id)ans.ptrValue : nil;
  return [obj isKindOfClass:NSTableRowView.class] ? (NSTableRowView*)obj : nil;
}

- (CGFloat)outlineView:(NSOutlineView*)outlineView heightOfRowByItem:(id)item {
  if (self.heightOfRowByItemId <= 0) return outlineView.rowHeight;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>([NacreOutlineProxy idOfItem:item])];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.heightOfRowByItemId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return (ans.hasValue && ans.numberValue > 0) ? ans.numberValue : outlineView.rowHeight;
}

- (BOOL)outlineView:(NSOutlineView*)outlineView isGroupItem:(id)item {
  (void)outlineView;
  if (self.isGroupItemId <= 0) return NO;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>([NacreOutlineProxy idOfItem:item])];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.isGroupItemId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return ans.hasValue ? (ans.boolValue ? YES : NO) : NO;
}

- (BOOL)outlineView:(NSOutlineView*)outlineView shouldExpandItem:(id)item {
  (void)outlineView;
  if (self.shouldExpandItemId <= 0) return YES;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>([NacreOutlineProxy idOfItem:item])];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.shouldExpandItemId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return ans.hasValue ? (ans.boolValue ? YES : NO) : YES;
}

- (BOOL)outlineView:(NSOutlineView*)outlineView shouldCollapseItem:(id)item {
  (void)outlineView;
  if (self.shouldCollapseItemId <= 0) return YES;
  NSString* args = [NSString stringWithFormat:@"[%ld]", static_cast<long>([NacreOutlineProxy idOfItem:item])];
  AnswerStack().push_back({});
  nacre_bridge::NacreCallBlock(self.shouldCollapseItemId, args);
  TableSyncAnswer ans = AnswerStack().back();
  AnswerStack().pop_back();
  return ans.hasValue ? (ans.boolValue ? YES : NO) : YES;
}

- (void)outlineViewSelectionDidChange:(NSNotification*)note {
  if ([self.types containsObject:@"selectionchange"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSOutlineView", @"selectionchange");
}
- (void)outlineViewSelectionIsChanging:(NSNotification*)note {
  if ([self.types containsObject:@"selectionchanging"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSOutlineView", @"selectionchanging");
}
- (void)outlineViewColumnDidMove:(NSNotification*)note {
  if ([self.types containsObject:@"columnmove"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSOutlineView", @"columnmove");
}
- (void)outlineViewColumnDidResize:(NSNotification*)note {
  if ([self.types containsObject:@"columnresize"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSOutlineView", @"columnresize");
}
- (void)outlineViewItemWillExpand:(NSNotification*)note {
  if ([self.types containsObject:@"itemwillexpand"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSOutlineView", @"itemwillexpand");
}
- (void)outlineViewItemDidExpand:(NSNotification*)note {
  if ([self.types containsObject:@"itemdidexpand"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSOutlineView", @"itemdidexpand");
}
- (void)outlineViewItemWillCollapse:(NSNotification*)note {
  if ([self.types containsObject:@"itemwillcollapse"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSOutlineView", @"itemwillcollapse");
}
- (void)outlineViewItemDidCollapse:(NSNotification*)note {
  if ([self.types containsObject:@"itemdidcollapse"] && note.object)
    nacre_bridge::NacreEmitEvent(note.object, "NSOutlineView", @"itemdidcollapse");
}

@end

namespace nacre_bridge {

static bool ReadOptionalRectFrame(nacre::NativeCall& call, const char* what, CGRect* out) {
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    *out = NSZeroRect;
    return true;
  }
  nacre::JsValue v = call.Arg(0);
  if (!call.IsObjectValue(v)) {
    call.ThrowTypeError(std::string(what) + " frame must be a CGRect");
    return false;
  }
  double x = 0, y = 0, w = 0, h = 0;
  if (!call.ReadDoubleField(v, "x", what, &x) ||
      !call.ReadDoubleField(v, "y", what, &y) ||
      !call.ReadDoubleField(v, "width", what, &w) ||
      !call.ReadDoubleField(v, "height", what, &h)) {
    return false;
  }
  *out = CGRectMake(x, y, w, h);
  return true;
}

void NacreTable_NSSplitView_Ctor(nacre::NativeCall& call, void*) {
  CGRect frame;
  if (!ReadOptionalRectFrame(call, "NSSplitView", &frame)) return;
  call.BindSelf({NacreKeep([[NSSplitView alloc] initWithFrame:frame]), "NSSplitView"});
}

void NacreTable_NSTableColumn_Ctor(nacre::NativeCall& call, void*) {
  if (call.ArgCount() < 1 || !call.IsStringValue(call.Arg(0))) {
    call.ThrowTypeError("new NSTableColumn requires an identifier string");
    return;
  }
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSTableColumn* col = [[NSTableColumn alloc] initWithIdentifier:NSStringFromUtf16(u16)];
  call.BindSelf({NacreKeep(col), "NSTableColumn"});
}

void NacreTable_NSTableRowView_Ctor(nacre::NativeCall& call, void*) {
  CGRect frame;
  if (!ReadOptionalRectFrame(call, "NSTableRowView", &frame)) return;
  call.BindSelf({NacreKeep([[NSTableRowView alloc] initWithFrame:frame]), "NSTableRowView"});
}

void NacreTable_NSTableView_Ctor(nacre::NativeCall& call, void*) {
  CGRect frame;
  if (!ReadOptionalRectFrame(call, "NSTableView", &frame)) return;
  call.BindSelf({NacreKeep([[NSTableView alloc] initWithFrame:frame]), "NSTableView"});
}

void NacreTable_NSOutlineView_Ctor(nacre::NativeCall& call, void*) {
  CGRect frame;
  if (!ReadOptionalRectFrame(call, "NSOutlineView", &frame)) return;
  call.BindSelf({NacreKeep([[NSOutlineView alloc] initWithFrame:frame]), "NSOutlineView"});
}

// ---- NSSplitView ----

static void SplitView_autosaveName_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "autosaveName");
  if (!raw) return;
  NSSplitViewAutosaveName name = ((__bridge NSSplitView*)raw).autosaveName;
  if (name == nil) call.ReturnNull();
  else call.ReturnUtf16(Utf16FromNSString(name));
}

static void SplitView_autosaveName_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "autosaveName");
  if (!raw) return;
  bool isNull = false;
  std::u16string u16;
  if (!call.AsUtf16OrNull(0, &isNull, &u16)) return;
  ((__bridge NSSplitView*)raw).autosaveName = isNull ? nil : NSStringFromUtf16(u16);
}

static void SplitView_arrangedSubviews_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "arrangedSubviews");
  if (!raw) return;
  NSArray<NSView*>* subs = ((__bridge NSSplitView*)raw).arrangedSubviews;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(subs.count);
  for (NSView* v in subs) refs.push_back({NacreKeep(v), ResponderClassName(v)});
  call.ReturnNativeArray(refs);
}

static void SplitView_addArrangedSubview(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "addArrangedSubview");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "NSView", false, "addArrangedSubview", &ptr)) return;
  [(__bridge NSSplitView*)raw addArrangedSubview:(__bridge NSView*)ptr];
  call.OwnOne("arrangedSubviews", call.Arg(0));
  call.ReturnUndefined();
}

static void SplitView_insertArrangedSubview(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "insertArrangedSubview");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "NSView", false, "insertArrangedSubview", &ptr)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "atIndex")) {
    call.ThrowTypeError("insertArrangedSubview requires { atIndex }");
    return;
  }
  double idxD = 0;
  if (!call.ReadDoubleField(call.Arg(1), "atIndex", "atIndex", &idxD)) return;
  [(__bridge NSSplitView*)raw insertArrangedSubview:(__bridge NSView*)ptr
                                            atIndex:static_cast<NSInteger>(idxD)];
  call.OwnOne("arrangedSubviews", call.Arg(0));
  call.ReturnUndefined();
}

static void SplitView_removeArrangedSubview(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "removeArrangedSubview");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNative(0, "NSView", false, "removeArrangedSubview", &ptr)) return;
  [(__bridge NSSplitView*)raw removeArrangedSubview:(__bridge NSView*)ptr];
  call.Disown("arrangedSubviews", call.Arg(0));
  call.ReturnUndefined();
}

static void SplitView_setPosition(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setPosition");
  if (!raw) return;
  double pos = 0;
  if (!call.AsDouble(0, "position", &pos)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "ofDividerAtIndex")) {
    call.ThrowTypeError("setPosition requires { ofDividerAtIndex }");
    return;
  }
  double idxD = 0;
  if (!call.ReadDoubleField(call.Arg(1), "ofDividerAtIndex", "ofDividerAtIndex", &idxD)) return;
  [(__bridge NSSplitView*)raw setPosition:pos ofDividerAtIndex:static_cast<NSInteger>(idxD)];
  call.ReturnUndefined();
}

static void SplitView_holdingPriorityForSubviewAtIndex(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "holdingPriorityForSubviewAtIndex");
  if (!raw) return;
  int64_t idx = 0;
  if (!call.AsInt64(0, "subviewIndex", &idx)) return;
  call.ReturnNumber([(__bridge NSSplitView*)raw holdingPriorityForSubviewAtIndex:idx]);
}

static void SplitView_setHoldingPriority(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "setHoldingPriority");
  if (!raw) return;
  double prio = 0;
  if (!call.AsDouble(0, "priority", &prio)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "forSubviewAtIndex")) {
    call.ThrowTypeError("setHoldingPriority requires { forSubviewAtIndex }");
    return;
  }
  double idxD = 0;
  if (!call.ReadDoubleField(call.Arg(1), "forSubviewAtIndex", "forSubviewAtIndex", &idxD)) return;
  [(__bridge NSSplitView*)raw setHoldingPriority:static_cast<NSLayoutPriority>(prio)
                               forSubviewAtIndex:static_cast<NSInteger>(idxD)];
  call.ReturnUndefined();
}

// ---- NSTableColumn ----

static void TableColumn_identifier_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "identifier");
  if (!raw) return;
  call.ReturnUtf16(Utf16FromNSString(((__bridge NSTableColumn*)raw).identifier ?: @""));
}

static void TableColumn_identifier_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "identifier");
  if (!raw) return;
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  ((__bridge NSTableColumn*)raw).identifier = NSStringFromUtf16(u16);
}

// ---- NSTableView ----

static NacreTableProxy* EnsureTableProxy(NSTableView* tv) {
  NacreTableProxy* p = objc_getAssociatedObject(tv, kNacreTableProxyKey);
  if (p == nil) {
    p = [NacreTableProxy new];
    p.types = [NSMutableSet set];
    objc_setAssociatedObject(tv, kNacreTableProxyKey, p, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return p;
}

static NacreOutlineProxy* EnsureOutlineProxy(NSOutlineView* ov) {
  NacreOutlineProxy* p = objc_getAssociatedObject(ov, kNacreOutlineProxyKey);
  if (p == nil) {
    p = [NacreOutlineProxy new];
    objc_setAssociatedObject(ov, kNacreOutlineProxyKey, p, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
  }
  return p;
}

static void TableView_headerView_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "headerView");
  if (!raw) return;
  NSTableHeaderView* hv = ((__bridge NSTableView*)raw).headerView;
  if (hv == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(hv), ResponderClassName(hv)});
}

static void TableView_headerView_Set(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "headerView");
  if (!raw) return;
  void* ptr = nullptr;
  if (!call.AsNativeSetter(0, "NSView", true, "headerView", &ptr)) return;
  NSView* v = (__bridge NSView*)ptr;
  if (v != nil && ![v isKindOfClass:NSTableHeaderView.class]) {
    call.ThrowTypeError("headerView must be an NSTableHeaderView or null");
    return;
  }
  ((__bridge NSTableView*)raw).headerView = (NSTableHeaderView*)v;
}

static void TableView_tableColumns_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "tableColumns");
  if (!raw) return;
  NSArray<NSTableColumn*>* cols = ((__bridge NSTableView*)raw).tableColumns;
  std::vector<nacre::NativeObjectRef> refs;
  refs.reserve(cols.count);
  for (NSTableColumn* c in cols) refs.push_back({NacreKeep(c), "NSTableColumn"});
  call.ReturnNativeArray(refs);
}

static void IndexSetToDoubleArray(NSIndexSet* set, nacre::NativeCall& call) {
  std::vector<double> out;
  out.reserve(set.count);
  for (NSUInteger idx = set.firstIndex; idx != NSNotFound; idx = [set indexGreaterThanIndex:idx]) {
    out.push_back(static_cast<double>(idx));
  }
  call.ReturnDoubleArray(out);
}

static void TableView_selectedRows_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "selectedRows");
  if (!raw) return;
  IndexSetToDoubleArray(((__bridge NSTableView*)raw).selectedRowIndexes, call);
}

static void TableView_selectedColumns_Get(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "selectedColumns");
  if (!raw) return;
  IndexSetToDoubleArray(((__bridge NSTableView*)raw).selectedColumnIndexes, call);
}

static void TableView_tableColumnWithIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "tableColumnWithIdentifier");
  if (!raw) return;
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSTableColumn* col = [(__bridge NSTableView*)raw tableColumnWithIdentifier:NSStringFromUtf16(u16)];
  if (col == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(col), "NSTableColumn"});
}

static void TableView_moveColumn(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "moveColumn");
  if (!raw) return;
  int64_t fromCol = 0;
  if (!call.AsInt64(0, "columnIndex", &fromCol)) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "toColumn")) {
    call.ThrowTypeError("moveColumn requires { toColumn }");
    return;
  }
  double toColD = 0;
  if (!call.ReadDoubleField(call.Arg(1), "toColumn", "toColumn", &toColD)) return;
  [(__bridge NSTableView*)raw moveColumn:fromCol toColumn:static_cast<NSInteger>(toColD)];
  call.ReturnUndefined();
}

static void TableView_makeViewWithIdentifier(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "makeViewWithIdentifier");
  if (!raw) return;
  std::u16string u16;
  if (!call.AsUtf16(0, &u16)) return;
  NSView* v = [(__bridge NSTableView*)raw makeViewWithIdentifier:NSStringFromUtf16(u16) owner:nil];
  if (v == nil) call.ReturnNull();
  else call.ReturnNative({NacreKeep(v), ResponderClassName(v)});
}

static NSIndexSet* ReadIndexSetArg(nacre::NativeCall& call, int index, const char* what, bool* ok) {
  *ok = false;
  bool isNull = false;
  std::vector<double> vals;
  if (!call.AsDoubleArray(index, what, false, &isNull, &vals)) return nil;
  NSMutableIndexSet* set = [NSMutableIndexSet indexSet];
  for (double d : vals) {
    if (d >= 0) [set addIndex:static_cast<NSUInteger>(d)];
  }
  *ok = true;
  return [set copy];
}

static void TableView_selectRowIndexes(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "selectRowIndexes");
  if (!raw) return;
  bool ok = false;
  NSIndexSet* set = ReadIndexSetArg(call, 0, "indexes", &ok);
  if (!ok) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "byExtendingSelection")) {
    call.ThrowTypeError("selectRowIndexes requires { byExtendingSelection }");
    return;
  }
  bool extend = false;
  if (!call.ReadBoolField(call.Arg(1), "byExtendingSelection", false, &extend)) return;
  [(__bridge NSTableView*)raw selectRowIndexes:set byExtendingSelection:extend ? YES : NO];
  call.ReturnUndefined();
}

static void TableView_deselectAll(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "deselectAll");
  if (!raw) return;
  void* senderPtr = nullptr;
  if (call.ArgCount() > 0 && !call.IsNullOrUndefined(0)) {
    if (!call.AsNative(0, "NSObject", true, "deselectAll", &senderPtr)) return;
  }
  [(__bridge NSTableView*)raw deselectAll:(__bridge id)senderPtr];
  call.ReturnUndefined();
}

static void TableView_reloadDataForRowIndexes(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "reloadDataForRowIndexes");
  if (!raw) return;
  bool ok = false;
  NSIndexSet* rows = ReadIndexSetArg(call, 0, "rowIndexes", &ok);
  if (!ok) return;
  if (call.ArgCount() < 2 || !call.HasField(1, "columnIndexes")) {
    call.ThrowTypeError("reloadDataForRowIndexes requires { columnIndexes }");
    return;
  }
  nacre::JsValue colsVal = call.Field(call.Arg(1), "columnIndexes");
  double lenD = 0;
  if (!call.IsObjectValue(colsVal) || !call.ReadDoubleField(colsVal, "length", "columnIndexes.length", &lenD)) {
    call.ThrowTypeError("columnIndexes must be an array of numbers");
    return;
  }
  NSMutableIndexSet* cols = [NSMutableIndexSet indexSet];
  for (size_t i = 0; i < static_cast<size_t>(lenD); i++) {
    char buf[32];
    snprintf(buf, sizeof(buf), "%zu", i);
    double idxD = 0;
    if (!call.AsDoubleValue(call.Field(colsVal, buf), "columnIndex", &idxD)) return;
    if (idxD >= 0) [cols addIndex:static_cast<NSUInteger>(idxD)];
  }
  [(__bridge NSTableView*)raw reloadDataForRowIndexes:rows columnIndexes:cols];
  call.ReturnUndefined();
}

static void TableView_noteHeightOfRowsWithIndexesChanged(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "noteHeightOfRowsWithIndexesChanged");
  if (!raw) return;
  bool ok = false;
  NSIndexSet* rows = ReadIndexSetArg(call, 0, "rowIndexes", &ok);
  if (!ok) return;
  [(__bridge NSTableView*)raw noteHeightOfRowsWithIndexesChanged:rows];
  call.ReturnUndefined();
}

static void TableView_syncReturn(nacre::NativeCall& call, void*) {
  if (AnswerStack().empty()) { call.ReturnUndefined(); return; }
  TableSyncAnswer& ans = AnswerStack().back();
  ans.hasValue = true;
  if (call.ArgCount() == 0 || call.IsNullOrUndefined(0)) {
    ans.ptrValue = nullptr;
    ans.boolValue = false;
    ans.numberValue = 0;
    ans.intValue = 0;
  } else {
    nacre::JsValue v = call.Arg(0);
    if (call.IsBoolValue(v)) {
      bool b = false;
      call.AsBool(0, &b);
      ans.boolValue = b;
    } else if (call.IsNumberValue(v)) {
      double d = 0;
      call.AsDoubleValue(v, "callback result", &d);
      ans.numberValue = d;
      ans.intValue = static_cast<int64_t>(d);
    } else {
      ans.ptrValue = call.RawNativePtr(v);
    }
  }
  call.ReturnUndefined();
}

static void TableView_setDataSourceIds(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__setDataSourceIds");
  if (!raw) return;
  NSTableView* tv = (__bridge NSTableView*)raw;
  NacreTableProxy* p = EnsureTableProxy(tv);
  if (call.ArgCount() < 6) { call.ReturnUndefined(); return; }
  int64_t ids[6] = {};
  for (int i = 0; i < 6; i++) {
    if (!call.AsInt64(i, "callbackId", &ids[i])) return;
  }
  p.numberOfRowsId = static_cast<NSInteger>(ids[0]);
  p.viewForColumnId = static_cast<NSInteger>(ids[1]);
  p.rowViewId = static_cast<NSInteger>(ids[2]);
  p.heightOfRowId = static_cast<NSInteger>(ids[3]);
  p.isGroupRowId = static_cast<NSInteger>(ids[4]);
  p.shouldSelectRowId = static_cast<NSInteger>(ids[5]);
  if (ids[0] > 0) {
    tv.dataSource = p;
    tv.delegate = p;
  } else {
    if (tv.dataSource == p) tv.dataSource = nil;
    if (tv.delegate == p) tv.delegate = nil;
  }
  call.ReturnUndefined();
}

static void TableView_setDataSource(nacre::NativeCall& call, void*) {
  // Handled by 27-table.js wrapper; fallback guard when invoked raw.
  (void)call;
  call.ReturnUndefined();
}

// ---- NSOutlineView ----

static id OutlineTokenFromArg(nacre::NativeCall& call, NSOutlineView* ov, int index) {
  if (call.ArgCount() <= index || call.IsNullOrUndefined(index)) return nil;
  int64_t itemId = 0;
  if (!call.AsInt64(index, "itemId", &itemId) || itemId <= 0) return nil;
  return [EnsureOutlineProxy(ov) tokenForId:static_cast<NSInteger>(itemId)];
}

static void OutlineView_expandItemToken(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__expandItemToken");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  id item = OutlineTokenFromArg(call, ov, 0);
  bool expandChildren = false;
  call.AsBool(1, &expandChildren);
  [ov expandItem:item expandChildren:expandChildren ? YES : NO];
  call.ReturnUndefined();
}

static void OutlineView_collapseItemToken(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__collapseItemToken");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  id item = OutlineTokenFromArg(call, ov, 0);
  bool collapseChildren = false;
  call.AsBool(1, &collapseChildren);
  [ov collapseItem:item collapseChildren:collapseChildren ? YES : NO];
  call.ReturnUndefined();
}

static void OutlineView_reloadItemToken(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__reloadItemToken");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  id item = OutlineTokenFromArg(call, ov, 0);
  bool reloadChildren = false;
  call.AsBool(1, &reloadChildren);
  [ov reloadItem:item reloadChildren:reloadChildren ? YES : NO];
  call.ReturnUndefined();
}

static void OutlineView_isItemExpandedToken(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__isItemExpandedToken");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  id item = OutlineTokenFromArg(call, ov, 0);
  call.ReturnBool([ov isItemExpanded:item] == YES);
}

static void OutlineView_parentForItemToken(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__parentForItemToken");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  id item = OutlineTokenFromArg(call, ov, 0);
  id parent = item != nil ? [ov parentForItem:item] : nil;
  call.ReturnInt(static_cast<int64_t>([NacreOutlineProxy idOfItem:parent]));
}

static void OutlineView_childIndexForItemToken(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__childIndexForItemToken");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  id item = OutlineTokenFromArg(call, ov, 0);
  call.ReturnInt(item != nil ? [ov childIndexForItem:item] : -1);
}

static void OutlineView_itemAtRowToken(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__itemAtRowToken");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  int64_t row = 0;
  if (!call.AsInt64(0, "row", &row)) return;
  id item = [ov itemAtRow:row];
  call.ReturnInt(static_cast<int64_t>([NacreOutlineProxy idOfItem:item]));
}

static void OutlineView_rowForItemToken(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__rowForItemToken");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  id item = OutlineTokenFromArg(call, ov, 0);
  call.ReturnInt(item != nil ? [ov rowForItem:item] : -1);
}

static void OutlineView_levelForItemToken(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__levelForItemToken");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  id item = OutlineTokenFromArg(call, ov, 0);
  call.ReturnInt(item != nil ? [ov levelForItem:item] : -1);
}

static void OutlineView_levelForRow(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "levelForRow");
  if (!raw) return;
  int64_t row = 0;
  if (!call.AsInt64(0, "row", &row)) return;
  call.ReturnInt([(__bridge NSOutlineView*)raw levelForRow:row]);
}

static void OutlineView_setOutlineDataSourceIds(nacre::NativeCall& call, void*) {
  auto* raw = RequireBridgeSelf(call, "__setOutlineDataSourceIds");
  if (!raw) return;
  NSOutlineView* ov = (__bridge NSOutlineView*)raw;
  NacreOutlineProxy* p = EnsureOutlineProxy(ov);
  if (call.ArgCount() < 9) { call.ReturnUndefined(); return; }
  int64_t ids[9] = {};
  for (int i = 0; i < 9; i++) {
    if (!call.AsInt64(i, "callbackId", &ids[i])) return;
  }
  p.numberOfChildrenId = static_cast<NSInteger>(ids[0]);
  p.childOfItemId = static_cast<NSInteger>(ids[1]);
  p.isItemExpandableId = static_cast<NSInteger>(ids[2]);
  p.viewForColumnId = static_cast<NSInteger>(ids[3]);
  p.rowViewId = static_cast<NSInteger>(ids[4]);
  p.heightOfRowByItemId = static_cast<NSInteger>(ids[5]);
  p.isGroupItemId = static_cast<NSInteger>(ids[6]);
  p.shouldExpandItemId = static_cast<NSInteger>(ids[7]);
  p.shouldCollapseItemId = static_cast<NSInteger>(ids[8]);
  if (ids[0] > 0) {
    ov.dataSource = p;
    ov.delegate = p;
  } else {
    if (ov.dataSource == p) ov.dataSource = nil;
    if (ov.delegate == p) ov.delegate = nil;
  }
  call.ReturnUndefined();
}

static void OutlineView_setOutlineDataSource(nacre::NativeCall& call, void*) {
  (void)call;
  call.ReturnUndefined();
}

static void OutlineView_StubMethod(nacre::NativeCall& call, void*) {
  call.ReturnUndefined();
}

// ---- Events subscribe ----

static NacreSubscribed SplitTableSubscribe(id object, NSString* type, BOOL on, std::string* error) {
  (void)error;
  if ([object isKindOfClass:NSSplitView.class]) {
    if (![type isEqualToString:@"willresizesubviews"] &&
        ![type isEqualToString:@"didresizesubviews"]) {
      return NacreSubscribed::UnknownEvent;
    }
    NSSplitView* sv = (NSSplitView*)object;
    NacreSplitViewDelegateProxy* p = objc_getAssociatedObject(sv, kNacreSplitDelegateKey);
    if (p == nil && on) {
      p = [NacreSplitViewDelegateProxy new];
      p.types = [NSMutableSet set];
      sv.delegate = p;
      objc_setAssociatedObject(sv, kNacreSplitDelegateKey, p, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    }
    if (p != nil) {
      if (on) [p.types addObject:type];
      else [p.types removeObject:type];
    }
    return NacreSubscribed::Handled;
  }
  if ([object isKindOfClass:NSOutlineView.class]) {
    static NSSet<NSString*>* known;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
      known = [NSSet setWithObjects:@"selectionchange", @"selectionchanging", @"columnmove",
                                    @"columnresize", @"itemwillexpand", @"itemdidexpand",
                                    @"itemwillcollapse", @"itemdidcollapse", nil];
    });
    if (![known containsObject:type]) return NacreSubscribed::UnknownEvent;
    NSOutlineView* ov = (NSOutlineView*)object;
    NacreOutlineProxy* p = EnsureOutlineProxy(ov);
    if (ov.delegate == nil) ov.delegate = p;
    if (on) [p.types addObject:type];
    else [p.types removeObject:type];
    return NacreSubscribed::Handled;
  }
  if ([object isKindOfClass:NSTableView.class]) {
    static NSSet<NSString*>* known;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
      known = [NSSet setWithObjects:@"selectionchange", @"selectionchanging", @"columnmove",
                                    @"columnresize", nil];
    });
    if (![known containsObject:type]) return NacreSubscribed::UnknownEvent;
    NSTableView* tv = (NSTableView*)object;
    NacreTableProxy* p = EnsureTableProxy(tv);
    if (tv.delegate == nil) tv.delegate = p;
    if (on) [p.types addObject:type];
    else [p.types removeObject:type];
    return NacreSubscribed::Handled;
  }
  return NacreSubscribed::NotMine;
}

}  // namespace nacre_bridge

@interface NacreSplitTableBridgeRegistration : NSObject
@end
@implementation NacreSplitTableBridgeRegistration
+ (void)load {
  using namespace nacre_bridge;
  NacreExtendNativeClass(
      "NSSplitView",
      {
          {"autosaveName", SplitView_autosaveName_Get, SplitView_autosaveName_Set, nullptr},
          {"arrangedSubviews", SplitView_arrangedSubviews_Get, nullptr, nullptr},
      },
      {
          {"addArrangedSubview", SplitView_addArrangedSubview, nullptr},
          {"insertArrangedSubview", SplitView_insertArrangedSubview, nullptr},
          {"removeArrangedSubview", SplitView_removeArrangedSubview, nullptr},
          {"setPosition", SplitView_setPosition, nullptr},
          {"holdingPriorityForSubviewAtIndex", SplitView_holdingPriorityForSubviewAtIndex, nullptr},
          {"setHoldingPriority", SplitView_setHoldingPriority, nullptr},
      });

  NacreExtendNativeClass(
      "NSTableColumn",
      {{"identifier", TableColumn_identifier_Get, TableColumn_identifier_Set, nullptr}},
      {});

  NacreExtendNativeClass(
      "NSTableView",
      {
          {"headerView", TableView_headerView_Get, TableView_headerView_Set, nullptr},
          {"tableColumns", TableView_tableColumns_Get, nullptr, nullptr},
          {"selectedRows", TableView_selectedRows_Get, nullptr, nullptr},
          {"selectedColumns", TableView_selectedColumns_Get, nullptr, nullptr},
      },
      {
          {"tableColumnWithIdentifier", TableView_tableColumnWithIdentifier, nullptr},
          {"moveColumn", TableView_moveColumn, nullptr},
          {"makeViewWithIdentifier", TableView_makeViewWithIdentifier, nullptr},
          {"selectRowIndexes", TableView_selectRowIndexes, nullptr},
          {"deselectAll", TableView_deselectAll, nullptr},
          {"reloadDataForRowIndexes", TableView_reloadDataForRowIndexes, nullptr},
          {"noteHeightOfRowsWithIndexesChanged", TableView_noteHeightOfRowsWithIndexesChanged, nullptr},
          {"setDataSource", TableView_setDataSource, nullptr},
          {"__syncReturn", TableView_syncReturn, nullptr},
          {"__setDataSourceIds", TableView_setDataSourceIds, nullptr},
      });

  NacreExtendNativeClass(
      "NSOutlineView", {},
      {
          {"expandItem", OutlineView_StubMethod, nullptr},
          {"collapseItem", OutlineView_StubMethod, nullptr},
          {"reloadItem", OutlineView_StubMethod, nullptr},
          {"isItemExpanded", OutlineView_StubMethod, nullptr},
          {"parentForItem", OutlineView_StubMethod, nullptr},
          {"childIndexForItem", OutlineView_StubMethod, nullptr},
          {"itemAtRow", OutlineView_StubMethod, nullptr},
          {"rowForItem", OutlineView_StubMethod, nullptr},
          {"levelForItem", OutlineView_StubMethod, nullptr},
          {"levelForRow", OutlineView_levelForRow, nullptr},
          {"setOutlineDataSource", OutlineView_setOutlineDataSource, nullptr},
          {"__expandItemToken", OutlineView_expandItemToken, nullptr},
          {"__collapseItemToken", OutlineView_collapseItemToken, nullptr},
          {"__reloadItemToken", OutlineView_reloadItemToken, nullptr},
          {"__isItemExpandedToken", OutlineView_isItemExpandedToken, nullptr},
          {"__parentForItemToken", OutlineView_parentForItemToken, nullptr},
          {"__childIndexForItemToken", OutlineView_childIndexForItemToken, nullptr},
          {"__itemAtRowToken", OutlineView_itemAtRowToken, nullptr},
          {"__rowForItemToken", OutlineView_rowForItemToken, nullptr},
          {"__levelForItemToken", OutlineView_levelForItemToken, nullptr},
          {"__setOutlineDataSourceIds", OutlineView_setOutlineDataSourceIds, nullptr},
      });

  NacreDomain d;
  d.name = "split_table";
  d.classes = {NSSplitView.class, NSTableView.class, NSOutlineView.class};
  d.subscribe = SplitTableSubscribe;
  NacreRegisterDomain(d);
}
@end
