#!/usr/bin/env bash
# Checks that the same API agrees in three places:
#
#   Runtime/**/*.mm  dispatch tables      <- the truth, decides what the runtime can actually do
#                    (split-out capabilities live under Capabilities/ and are read together with the core)
#   Builtin/parts/   getters and methods  <- the bridge, what JS can touch
#   packages/types/  type declarations    <- the contract, what developers see
#                    (types of split-out capabilities are in their own package: packages/<capability package>/)
#
# While bindings are hand-written, the three have to be maintained separately, so something must
# keep them from drifting. Once bindgen generates all three from the SDK headers, they all become
# build products and this script can retire.
#
# Usage: bash ios/scripts/check-api.sh
# A non-zero exit code means a mismatch was found.
set -euo pipefail
cd "$(dirname "$0")/../.."

python3 - "$@" <<'PY'
import re, sys, glob

# The built-in script is split into several parts under Builtin/parts/ (each a function expression);
# here they are concatenated in file-name order and read as one. All the regexes below rely on
# indentation, and the indentation inside the parts is exactly as before the split (not a line of
# the body changed). The batch shared by both platforms (Web standards) is in core/builtin/parts/ at
# the repository root; the runtime merges the two places and runs them by file name, so they are
# read here merged by file name too
_part_files = sorted(glob.glob('ios/Runtime/Builtin/parts/*.js') + glob.glob('core/builtin/parts/*.js'),
                     key=lambda f: f.rsplit('/', 1)[-1])
if not _part_files:
    print('API three-way check: no parts under ios/Runtime/Builtin/parts/, check-api.sh needs updating')
    sys.exit(1)
# Split-out capabilities (ios/Capabilities/<capability>/) each bring their own parts and .mm. The
# three-way check reads them together with the core. Type definitions are still one package; once
# types are split by capability too, change this so each package is checked on its own.
_cap_part_files = sorted(glob.glob('ios/Capabilities/*/Builtin/parts/*.js'))
cap_js = '\n'.join(open(f).read() for f in _cap_part_files)
js  = '\n'.join(open(f).read() for f in _part_files) + '\n' + cap_js
# Capability exposure is split across several .mm files under Bridge/; concatenate them and read as
# one
NATIVE_FILES = (sorted(glob.glob('ios/Runtime/**/*.mm', recursive=True)) +
                sorted(glob.glob('ios/Capabilities/**/*.mm', recursive=True)))
mm  = '\n'.join(open(f).read() for f in NATIVE_FILES)
# Type definitions: the core's are in @nacrejs/types; each split-out capability brings its own, in
# its package (packages/<capability package>/, recognized by a nacre-ios.json with capability). Read
# together.
import json as _json, os as _os
_cap_dts = []
for _manifest in sorted(glob.glob('packages/*/nacre-ios.json')):
    if _json.load(open(_manifest)).get('capability'):
        _cap_dts += sorted(glob.glob(_os.path.dirname(_manifest) + '/**/*.d.ts', recursive=True))
if _cap_part_files and not _cap_dts:
    # There are split-out capabilities but no capability package types were found: that is not
    # "none", the lookup has broken
    print('API three-way check: ios/Capabilities/ has capabilities, but no capability package types were found under packages/, check-api.sh needs updating')
    sys.exit(1)
# Android's types (android.d.ts, android/) are another platform's and not read here
dts = '\n'.join(open(f).read()
                for f in sorted(glob.glob('packages/types/**/*.d.ts', recursive=True))
                if not (f == 'packages/types/android.d.ts' or f.startswith('packages/types/android/'))
                ) + ('\n' + '\n'.join(open(f).read() for f in _cap_dts) if _cap_dts else '')

problems = []
def complain(section, msg):
    problems.append(f'{section}: {msg}')

# Every place that "extracts a set of names from source" must be able to say "I have broken" instead
# of quietly returning an empty set. This bit once while splitting NacreProperties.mm:
# mm_block could not find the signature, returned an empty set, and a screen of false positives that
# looked like a real diff came out.
def extract(what, outer, text, inner, limit=None):
    m = re.search(outer, text, re.S)
    if m is None:
        complain('script', f'{what} not found, check-api.sh needs updating')
        return None
    names = set(re.findall(inner, m.group(1)))
    # Extracting too much is the same as extracting nothing: the extraction point has broken. This
    # bit once: the closing anchor of the color constant table changed from `]) {` to `];`, the
    # non-greedy match ran on to another `]) {` further down the file, swallowed the whole file, and
    # a screen of what looked like a real diff came out
    if limit is not None and len(names) > limit:
        complain('script',
                 f'{what} extracted {len(names)} names, far more than the expected {limit}; '
                 f'the closing anchor has probably stopped matching, check-api.sh needs updating')
        return None
    if not names:
        complain('script', f'{what} extracted nothing, check-api.sh needs updating')
        return None
    return names

def compare(label, a, b, side='d.ts'):
    """a or b is None when the extraction point has already reported its own failure; do not stack a bogus diff on top."""
    if a is None or b is None:
        return
    if a - b: complain(label, f'{side} is missing these values: {sorted(a - b)}')
    if b - a: complain(label, f'{side} has these extra values: {sorted(b - a)}')

# ---------------------------------------------------------------- tools
def braced_body(text, start):
    """Starting at start (right after a {), return the contents up to the matching closing brace."""
    depth, i = 1, start
    while depth and i < len(text):
        if text[i] == '{': depth += 1
        elif text[i] == '}': depth -= 1
        i += 1
    return text[start:i-1]

# Legacy UIColor constants in 16-color.js (empty once UIColor moves to NacreColorGen.mm)
JS_COLORS = set()
_cm = re.search(r"const COLOR_CONSTANTS = \[(.*?)\n  \];", js, re.S)
if _cm:
    JS_COLORS = set(re.findall(r"'(\w+)'", _cm.group(1)))

NATIVE_DIRECT_READ = set()
NATIVE_DIRECT_WRITE = set()
NATIVE_EXTEND_MEMBERS = set()

def _parse_init_entries(body):
    return re.findall(r'\{\s*"(\w+)"\s*,\s*([^,}]+)\s*,\s*([^,}]+)', body)

def _resolve_js_class_aliases(text):
    aliases = {}
    for var, cls in re.findall(r'\bconst\s+(\w+)\s*=\s*globalThis\.(\w+)\s*;', text):
        aliases[var] = cls
    return aliases

def js_classes():
    """Members of each native class across JS parts and C++ NativeClassDef registrations."""
    out = {}
    aliases = _resolve_js_class_aliases(js)
    def ensure(name, base=None):
        if name not in out:
            out[name] = dict(base=base, read=set(), write=set(), methods=set(), statics=set())
        elif base and not out[name]['base']:
            out[name]['base'] = base
        return out[name]

    def scan_js_body(entry, b):
        gets = {n for n in re.findall(r'^\s{4}get (\w+)\(', b, re.M) if not n.startswith('__')}
        sets = {n for n in re.findall(r'^\s{4}set (\w+)\(', b, re.M) if not n.startswith('__')}
        meths = {n for s, n, a in re.findall(r'^\s{4}(static )?(?:async )?(\w+)\(([^)]*)\)\s*\{', b, re.M)
                 if n != 'constructor' and not n.startswith('__')} - gets - sets
        statics = ({n for n in re.findall(r'^\s{4}static (\w+)\(', b, re.M) if not n.startswith('__')} |
                   {n for n in re.findall(r'^\s{4}static get (\w+)\(', b, re.M) if not n.startswith('__')})
        entry['read'] |= gets
        entry['write'] |= sets
        entry['methods'] |= meths
        entry['statics'] |= statics

    for m in re.finditer(r"defineNativeClass\('(\w+)',\s*class\s+\w+(?:\s+extends\s+(\w+))?\s*\{", js):
        name, base = m.group(1), m.group(2)
        scan_js_body(ensure(name, base), braced_body(js, m.end()))

    # C++ NativeClassDef registrations in Nacre*Gen.mm, Bridge/*.mm, and Capabilities/**/*.mm
    for m in re.finditer(r'NacreRegisterNativeClass\((?:std::move\((\w+)\)|&(\w+))\);', mm):
        var = m.group(1) or m.group(2)
        start = mm.rfind(f'nacre::NativeClassDef {var}', 0, m.start())
        if start < 0: continue
        block = mm[start:m.start()]
        nm = re.search(rf'{var}\.name\s*=\s*"(\w+)";', block)
        if not nm: continue
        sm = re.search(rf'{var}\.super_name\s*=\s*"(\w+)";', block)
        entry = ensure(nm.group(1), sm.group(1) if sm else None)
        # Support both push_back({"prop", get, set, ...}) and initializer-list def.properties = { ... };
        for pm in re.finditer(rf'{var}\.(?:properties|props)\.push_back\(\s*\{{"(\w+)",\s*\w+,\s*(\w+)', block):
            p = pm.group(1)
            if p.startswith('__'): continue
            entry['read'].add(p)
            NATIVE_DIRECT_READ.add(p)
            if pm.group(2) != 'nullptr':
                entry['write'].add(p)
                NATIVE_DIRECT_WRITE.add(p)
        for im in re.finditer(rf'{var}\.(?:properties|props)\s*=\s*\{{', block):
            for p, _getter, setter in _parse_init_entries(braced_body(block, im.end())):
                if p.startswith('__'): continue
                entry['read'].add(p)
                NATIVE_DIRECT_READ.add(p)
                if setter.strip() != 'nullptr':
                    entry['write'].add(p)
                    NATIVE_DIRECT_WRITE.add(p)
        for mm2 in re.finditer(rf'{var}\.methods\.push_back\(\s*\{{"(\w+)",', block):
            if not mm2.group(1).startswith('__'): entry['methods'].add(mm2.group(1))
        for im in re.finditer(rf'{var}\.methods\s*=\s*\{{', block):
            for fn in re.findall(r'\{\s*"(\w+)"\s*,', braced_body(block, im.end())):
                if not fn.startswith('__'): entry['methods'].add(fn)
        for spm in re.finditer(rf'{var}\.static_properties\.push_back\(\s*\{{"(\w+)",', block):
            if not spm.group(1).startswith('__'): entry['statics'].add(spm.group(1))
        for im in re.finditer(rf'{var}\.static_properties\s*=\s*\{{', block):
            for sp in re.findall(r'\{\s*"(\w+)"\s*,', braced_body(block, im.end())):
                if not sp.startswith('__'): entry['statics'].add(sp)
        for smm in re.finditer(rf'{var}\.static_methods\.push_back\(\s*\{{"(\w+)",', block):
            if not smm.group(1).startswith('__'): entry['statics'].add(smm.group(1))
        for im in re.finditer(rf'{var}\.static_methods\s*=\s*\{{', block):
            for sm2 in re.findall(r'\{\s*"(\w+)"\s*,', braced_body(block, im.end())):
                if not sm2.startswith('__'): entry['statics'].add(sm2)

    # C++ NacreDdMatchBridge.mm reg("DDMatch...", { ... })
    for m in re.finditer(r'\breg\("(DDMatch\w+)",\s*\{', mm):
        entry = ensure(m.group(1), 'DDMatch')
        for p, _g, setter in _parse_init_entries(braced_body(mm, m.end())):
            if p.startswith('__'): continue
            entry['read'].add(p)
            NATIVE_DIRECT_READ.add(p)
            if setter.strip() != 'nullptr':
                entry['write'].add(p)
                NATIVE_DIRECT_WRITE.add(p)

    # C++ NacreExtendNativeClass("ClassName", {props}, {methods}, {staticProps}, {staticMethods})
    for m in re.finditer(r'(?:nacre_bridge::)?NacreExtendNativeClass\(\s*"(\w+)",', mm):
        cname = m.group(1)
        entry = ensure(cname)
        end = mm.find(');', m.end())
        if end < 0: continue
        call_src = mm[m.end():end]
        groups = []
        i = 0
        while i < len(call_src) and len(groups) < 4:
            if call_src[i] == '{':
                body = braced_body(call_src, i + 1)
                groups.append(body)
                i += len(body) + 2
            else:
                i += 1
        if len(groups) >= 1:
            for pm in re.finditer(r'\{"(\w+)"\s*,\s*[^,]+\s*,\s*([^,\s}]+)', groups[0]):
                p = pm.group(1)
                if p.startswith('__'): continue
                entry['read'].add(p)
                NATIVE_DIRECT_READ.add(p)
                NATIVE_EXTEND_MEMBERS.add((cname, p))
                if pm.group(2) != 'nullptr':
                    entry['write'].add(p)
                    NATIVE_DIRECT_WRITE.add(p)
        if len(groups) >= 2:
            for mm2 in re.finditer(r'\{"(\w+)",', groups[1]):
                if not mm2.group(1).startswith('__'): entry['methods'].add(mm2.group(1))
        if len(groups) >= 3:
            for spm in re.finditer(r'\{"(\w+)",', groups[2]):
                if not spm.group(1).startswith('__'): entry['statics'].add(spm.group(1))
        if len(groups) >= 4:
            for smm in re.finditer(r'\{"(\w+)",', groups[3]):
                if not smm.group(1).startswith('__'): entry['statics'].add(smm.group(1))

    # JS extendNativePrototype extensions & standalone static assignments
    for m in re.finditer(r"extendNativePrototype\((?:globalThis\.)?(\w+),\s*class(?:\s+(\w+))?\s*\{", js):
        name = m.group(2) or aliases.get(m.group(1), m.group(1))
        entry = ensure(name)
        b = braced_body(js, m.end())
        scan_js_body(entry, b)
        # Map class-body setters too even if written alongside native setters
        for p in re.findall(r'^\s{4}set (\w+)\(', b, re.M):
            if not p.startswith('__'): entry['write'].add(p)
    for var, prop in re.findall(r"define\(\s*(\w+)\.prototype,\s*'(\w+)'", js):
        cls = aliases.get(var, var)
        if cls in out and not prop.startswith('__'):
            out[cls]['methods'].add(prop)
    for var, prop in re.findall(r"define\((\w+),\s*'(\w+)'", js):
        cls = aliases.get(var, var)
        if cls in out and cls != 'globalThis' and not prop.startswith('__'):
            out[cls]['statics'].add(prop)
    for cls, meth in re.findall(r'^  (?:globalThis\.)?([A-Z]\w+)\.(\w+)\s*=\s*(?:async\s+)?function\b', js, re.M):
        cls = aliases.get(cls, cls)
        if cls in out and not meth.startswith('__'):
            out[cls]['statics'].add(meth)
    for m in re.finditer(r"new Proxy\(NativeDetector,\s*\{", js):
        pb = braced_body(js, m.end())
        for prop in re.findall(r"prop === '(\w+)'", pb):
            ensure('BarcodeDetector')['statics'].add(prop)
    for var, prop in re.findall(r'^\s{2,4}([A-Z]\w+)\.(\w+)\s*=\s*(?:async\s+)?function\b', js, re.M):
        cls = aliases.get(var, var)
        if cls in out and not prop.startswith('__'):
            out[cls]['statics'].add(prop)
    for var, prop in re.findall(r"^\s{2}Object\.defineProperty\((\w+),\s*'(\w+)',", js, re.M):
        cls = aliases.get(var, var)
        if cls in out and not prop.startswith('__'):
            out[cls]['statics'].add(prop)

    if JS_COLORS and 'UIColor' in out:
        out['UIColor']['statics'] |= JS_COLORS
    if not out:
        complain('script', 'not a single defineNativeClass could be parsed in nacre.js, '
                         'check-api.sh needs updating')
    return out

def dts_classes():
    """Members of each declare class in the d.ts."""
    out = {}
    avail_aliases = set(re.findall(r'declare var (\w+):\s*\(typeof _\1\)\s*\|\s*undefined;', dts))
    # A class name may be followed by generic parameters (NSLayoutAnchor<T>), and the base class may
    # have arguments too
    for m in re.finditer(
            r'declare class (\w+)(?:<[^{]*?>)?(?:\s+extends\s+(\w+)(?:<[^{]*?>)?)?\s*\{',
            dts):
        raw_name, base = m.group(1), m.group(2)
        name = raw_name[1:] if raw_name.startswith('_') and raw_name[1:] in avail_aliases else raw_name
        if base and base.startswith('_') and base[1:] in avail_aliases:
            base = base[1:]
        b = braced_body(dts, m.end())
        # Strip comments so words in comments are not taken for members
        b = re.sub(r'/\*.*?\*/', '', b, flags=re.S)
        b = re.sub(r'//[^\n]*', '', b)
        props = set(re.findall(r'^\s{2}(?:readonly )?(\w+)\??\s*:', b, re.M))
        ro    = set(re.findall(r'^\s{2}readonly (\w+)\??\s*:', b, re.M))
        # Properties that "accept wide, return narrow" are written as get/set pairs; whether
        # writable depends on having a set
        getters = set(re.findall(r'^\s{2}get (\w+)\(', b, re.M))
        setters = set(re.findall(r'^\s{2}set (\w+)\(', b, re.M))
        props |= getters | setters
        ro    |= getters - setters
        statics_prop = set(re.findall(r'^\s{2}static readonly (\w+)\s*[?:]', b, re.M))
        statics_meth = set(re.findall(r'^\s{2}static (\w+)\(', b, re.M))
        # A method name may be followed by generic parameters: dequeue…<Cell extends
        # UICollectionViewCell = …>(
        meths = (set(re.findall(r'^\s{2}(\w+)\??(?:<[^(\n]*>)?\(', b, re.M))
                 - statics_meth - getters - setters - {'constructor'})
        out[name] = dict(base=base, props=props, readonly=ro,
                         methods=meths, statics=statics_prop | statics_meth)
    if not out:
        complain('script', 'not a single declare class could be parsed in the d.ts, check-api.sh needs updating')
    return out

# ---------------------------------------------------------- 1. are all classes present
J, D = js_classes(), dts_classes()
TS_LIB_GLOBALS = {'Intl'}
# Non-native classes defined with class in nacre.js and injected into the global scope need
# declarations too
plain = set(re.findall(r"define\(globalThis,\s*'(\w+)'", js))
# Event classes are defined with ctx.defineEventClass('name', …), which attaches them to the
# global itself
EVENT_CLASSES = set(re.findall(r"defineEventClass\(\s*'(\w+)'", js))
# Event and EventTarget are installed directly by C++ Engine::InstallNativeEventAndTarget
_engine_cpp = open('core/engine/Engine.cpp').read()
_et_match = re.search(r'void InstallNativeEventAndTarget\([^)]*\)\s*\{', _engine_cpp)
ENGINE_CLASSES = (set(re.findall(r'ctx->Global\(\)->DefineOwnProperty\(\s*ctx,\s*V8Str\(\s*isolate,\s*"(\w+)"',
                                 braced_body(_engine_cpp, _et_match.end())))
                  if _et_match else set())
if not ENGINE_CLASSES:
    complain('script', 'no Event / EventTarget extracted from core/engine/Engine.cpp, check-api.sh needs updating')
js_all = set(J) | {p for p in plain if p[0].isupper()} | EVENT_CLASSES | ENGINE_CLASSES
# If either parser came back empty the class comparison is meaningless; they have already reported
# their own failure
if J and D:
    # Intl's types come from TypeScript's bundled lib (part of the ES standard); our d.ts does not
    # and should not have them: declaring them again would conflict with the lib
    missing = js_all - set(D) - TS_LIB_GLOBALS
    extra = set(D) - js_all - TS_LIB_GLOBALS
    if missing: complain('classes', f'd.ts is missing these classes: {sorted(missing)}')
    if extra:   complain('classes', f'd.ts has these extra classes (not in nacre.js): {sorted(extra)}')

# Collect ancestors' members along the d.ts inheritance chain. A subclass redeclaring a method the
# parent already has to narrow its type (e.g. addEventListener overloads) is legitimate and should
# not be reported as "extra".
def inherited(name, key):
    seen, out = set(), set()
    base = D.get(name, {}).get('base')
    while base and base in D and base not in seen:
        seen.add(base)
        out |= D[base][key]
        base = D[base].get('base')
    return out

# Collect declaration-merged interface extensions separately (checked in section 10, also visible to subclasses).
_merged_props = {}
_merged_methods = {}
_js_aliases_top = _resolve_js_class_aliases(js)
for _m in re.finditer(r'^interface (\w+)\s*\{', dts, re.M):
    _name = _m.group(1)
    if _name not in D: continue
    _b = braced_body(dts, _m.end())
    _b = re.sub(r'/\*.*?\*/', '', _b, flags=re.S)
    _b = re.sub(r'//[^\n]*', '', _b)
    _mp = set(re.findall(r'^\s{2}(?:readonly )?(\w+)\??\s*:', _b, re.M))
    _mg = set(re.findall(r'^\s{2}get (\w+)\(', _b, re.M))
    _ms = set(re.findall(r'^\s{2}set (\w+)\(', _b, re.M))
    _mm = set(re.findall(r'^\s{2}(\w+)\??(?:<[^(\n]*>)?\(', _b, re.M)) - _mg - _ms
    _merged_props.setdefault(_name, set()).update(_mp | _mg | _ms)
    _merged_methods.setdefault(_name, set()).update(_mm)

def _all_dts_props(name):
    out = set(D[name]['props']) | _merged_props.get(name, set())
    seen, base = set(), D.get(name, {}).get('base')
    while base and base in D and base not in seen:
        seen.add(base)
        out |= D[base]['props'] | _merged_props.get(base, set())
        base = D[base].get('base')
    return out

def _all_dts_methods(name):
    out = set(D[name]['methods']) | _merged_methods.get(name, set())
    seen, base = set(), D.get(name, {}).get('base')
    while base and base in D and base not in seen:
        seen.add(base)
        out |= D[base]['methods'] | _merged_methods.get(base, set())
        base = D[base].get('base')
    return out

# ---------------------------------------------- 2. do the members of each class match
for name in sorted(set(J) & set(D)):
    j, d = J[name], D[name]
    if j['base'] and d['base'] and j['base'] != d['base']:
        complain(name, f"inheritance differs: nacre.js has {j['base']}, d.ts has {d['base']}")

    js_members = j['read'] | j['write']
    only_js  = js_members - _all_dts_props(name)
    only_dts = d['props'] - js_members - d['statics'] - inherited(name, 'props')
    if only_js:  complain(name, f'd.ts is missing these properties: {sorted(only_js)}')
    if only_dts: complain(name, f'd.ts has these extra properties: {sorted(only_dts)}')

    # Read-only / read-write must agree: if d.ts marks it readonly, nacre.js must not have a setter
    for p in sorted(js_members & d['props']):
        js_ro, dts_ro = p not in j['write'], p in d['readonly']
        if js_ro != dts_ro:
            complain(name, f'{p} writability differs: '
                           f"nacre.js {'read-only' if js_ro else 'read-write'}, "
                           f"d.ts {'read-only' if dts_ro else 'read-write'}")

    only_js_m  = j['methods'] - j['statics'] - _all_dts_methods(name)
    only_dts_m = (d['methods'] - (j['methods'] | j['read'] | j['write'])
                  - inherited(name, 'methods'))
    if only_js_m:  complain(name, f'd.ts is missing these methods: {sorted(only_js_m)}')
    if only_dts_m: complain(name, f'd.ts has these extra methods: {sorted(only_dts_m)}')

    # When the color constant table can't be extracted, comparing UIColor's static members is
    # meaningless: the extraction point has already reported its own failure, and 39 more lines here
    # would be noise
    if not (name == 'UIColor' and JS_COLORS is None):
        only_js_s  = j['statics'] - d['statics']
        only_dts_s = d['statics'] - j['statics']
        if only_js_s:  complain(name, f'd.ts is missing these static members: {sorted(only_js_s)}')
        if only_dts_s: complain(name, f'd.ts has these extra static members: {sorted(only_dts_s)}')

# ------------------------------------------------- 3. UIColor's color constants
compare('UIColor', J.get('UIColor', {}).get('statics', set()) or JS_COLORS,
        D.get('UIColor', {}).get('statics', set()))

# -------------------------------------- 4. enum values: d.ts against the native layer
# The name <-> value mapping can only live in the native layer (the values follow the ABI), so the
# native layer is the truth and d.ts is the copy that follows it.
def mm_enum(macro):
    return extract(f'the native NACRE_ENUM_MAP({macro})',
                   r'NACRE_ENUM_MAP\(%s,[^,]+,(.*?)\)\n\n' % macro, mm, r'@"(\w+)":')

def dts_union(name):
    # Names may contain hyphens or dots: web view event names follow Electron, anim keypaths use dots
    return extract(f'{name} in the d.ts', r'type %s =\s*(.*?);' % name, dts, r"'([\w.-]+)'")

for macro, tsname in [('TextAlignment', 'NSTextAlignment'),
                      ('LineBreakMode', 'NSLineBreakMode'),
                      ('ContentMode', 'UIViewContentMode'),
                      ('BaselineAdjustment', 'UIBaselineAdjustment'),
                      ('ImageOrientation', 'UIImageOrientation'),
                      ('ImageRenderingMode', 'UIImageRenderingMode'),
                      ('ImageResizingMode', 'UIImageResizingMode'),
                      ('LayoutRelation', 'NSLayoutRelation'),
                      ('LayoutAttribute', 'NSLayoutAttribute'),
                      ('LayoutConstraintAxis', 'UILayoutConstraintAxis'),
                      ('ControlEvent', 'UIControlEventType'),
                      ('ControlHorizontalAlignment', 'UIControlContentHorizontalAlignment'),
                      ('ControlVerticalAlignment', 'UIControlContentVerticalAlignment'),
                      ('ButtonType', 'UIButtonType'),
                      ('ButtonRole', 'UIButtonRole'),
                      ('StackDistribution', 'UIStackViewDistribution'),
                      ('ModalPresentationStyle', 'UIModalPresentationStyle'),
                      ('ModalTransitionStyle', 'UIModalTransitionStyle'),
                      ('UserInterfaceStyle', 'UIUserInterfaceStyle'),
                      ('UserInterfaceSizeClass', 'UIUserInterfaceSizeClass'),
                      ('AccessibilityContrast', 'UIAccessibilityContrast'),
                      ('TraitLayoutDirection', 'UITraitEnvironmentLayoutDirection'),
                      ('IndicatorStyle', 'UIScrollViewIndicatorStyle'),
                      ('ContentInsetAdjustmentBehavior',
                       'UIScrollViewContentInsetAdjustmentBehavior'),
                      ('WebNavigationType', 'WebNavigationType'),
                      ('KeychainAccessible', 'KeychainAccessible')]:
    compare(tsname, mm_enum(macro), dts_union(tsname))

for tsname, outer, inner in [
    ('UIGestureRecognizerState', r'GestureNativeUIGestureRecognizerStateMap\(void\)(.*?)\n\}', r'map\[@"(\w+)"\]'),
    ('UIUserInterfaceIdiom', r'DeviceEnvUIUserInterfaceIdiomMap\(void\)(.*?)\n\}', r'map\[@"(\w+)"\]'),
    ('UITabBarMinimizeBehavior', r'TabBarMinimizeBehaviorTable\(void\)(.*?)\n\}', r't\[@"(\w+)"\]'),
    ('UIBarButtonSystemItem', r'BarButtonSystemItemTable\(void\)(.*?)\n\}', r'(?<=@")(\w+)(?=":|"\])'),
    ('UIImpactFeedbackStyle', r'ParseImpactFeedbackStyle\([^)]*\)\s*\{(.*?)\n\}', r'@"(\w+)":'),
    ('UINotificationFeedbackType', r'ParseNotificationFeedbackType\([^)]*\)\s*\{(.*?)\n\}', r'@"(\w+)":'),
]:
    compare(tsname, extract(f'the native {tsname} table', outer, mm, inner), dts_union(tsname))

# Bitmasks use another macro: one value maps to a set of names
compare('CACornerMask',
        extract('the native CornerMask mask table',
                r'NACRE_MASK_MAP\(CornerMask,[^,]+,(.*?)\)\n\n', mm, r'@"(\w+)":'),
        dts_union('CACornerMask'))

# Picking corners of a rounded rect. allCorners is not included (its value is ~0, not the four bits
# OR-ed together), so both the native table and the d.ts union have only four
compare('UIRectCorner',
        extract('the native RectCorner mask table',
                r'NACRE_MASK_MAP\(RectCorner,[^,]+,(.*?)\)\n\n', mm, r'@"(\w+)":'),
        dts_union('UIRectCorner'))

# UIControlState's normal is 0: not in the mask table, but in d.ts; add it before comparing
state = extract('the native ControlState mask table',
                r'NACRE_MASK_MAP\(ControlState,[^,]+,(.*?)\)\n\n', mm, r'@"(\w+)":')
compare('UIControlStateName', (state | {'normal'}) if state else None,
        dts_union('UIControlStateName'))

# Enums whose values are NSString constants use NACRE_STRING_ENUM_MAP; they are checked in one
# table-driven loop
for tsname, macro in [('CALayerCornerCurve', 'CornerCurve'),
                      ('CAGradientLayerType', 'GradientType'),
                      ('CAShapeLayerFillRule', 'FillRule'),
                      ('CAShapeLayerLineCap', 'LineCap'),
                      ('CAShapeLayerLineJoin', 'LineJoin'),
                      ('CAMediaTimingFillMode', 'FillMode'),
                      ('CAMediaTimingFunctionName', 'TimingFunctionName'),
                      ('CAAnimationCalculationMode', 'CalculationMode'),
                      ('CAAnimationRotationMode', 'RotationMode')]:
    compare(tsname,
            extract(f'the native {macro} string enum table',
                    rf'NACRE_STRING_ENUM_MAP\({macro},(.*?)\)\n\n', mm,
                    r'@\[\s*@"(\w+)"'),
            dts_union(tsname))

# These tables don't use the macros. pairs is an **ordered array** (reverse lookup needs a
# deterministic answer), table is a dictionary (looked up by name only, never reversed), so the
# inner regexes differ.
for tsname, outer, inner in [
    ('UIFontWeight', r'FontWeightTable\(void\).*?@\{(.*?)\};', r'@"(\w+)":'),
    ('UIFontTextStyle', r'TextStylePairs\(void\).*?pairs = @\[(.*?)\];',
     r'@\[\s*@"(\w+)"'),
    ('CAAnimationEventType',
     r'AnimationEventNamesList\(void\).*?names = @\[(.*?)\];', r'@"(\w+)"'),
    # Animatable properties. Native is a dictionary (looked up by name, never reversed), so the
    # inner regex differs from pairs
    ('CAAnimationKeyPath', r'AnimKeyPathTable\(void\).*?table = @\{(.*?)\};',
     r'@"([\w.]+)"\s*:'),
    ('UILayoutPriorityName', r'LayoutPriorityTable\(void\).*?@\{(.*?)\};',
     r'@"(\w+)":'),
    # leading==top, trailing==bottom: one value, two names, so the implementation uses ordered
    # pairs. The aliases are writable too; check them together
    ('UIStackViewAlignment', r'StackAlignmentPairs\(void\).*?pairs = @\[(.*?)\];',
     r'@\[\s*@"(\w+)"'),
    ('UIKeyboardAppearance', r'KeyboardAppearancePairs\(void\).*?pairs = @\[(.*?)\];',
     r'@\[\s*@"(\w+)"'),
    ('UIScrollViewDecelerationRate',
     r'DecelerationRatePairs\(void\).*?pairs = @\[(.*?)\];', r'@\[\s*@"(\w+)"'),
    # Scroll event names: a table in native, a union in d.ts; they must match exactly
    ('UIScrollViewEventType',
     r'ScrollEventNamesList\(void\).*?names = @\[(.*?)\];', r'@"(\w+)"'),
    ('UINavigationControllerEventType',
     r'NavEventNamesList\(void\).*?names = @\[(.*?)\];', r'@"(\w+)"'),
    # Text size categories: string constants in native, a table listed by hand
    ('UIContentSizeCategory',
     r'ContentSizeCategoryPairs\(void\).*?pairs = @\[(.*?)\];', r'@\[\s*@"(\w+)"'),
    ('UITabBarControllerEventType',
     r'TabEventNamesList\(void\).*?names = @\[(.*?)\];', r'@"(\w+)"'),
    ('UIBarButtonItemEventType',
     r'BarButtonEventNamesList\(void\).*?names = @\[(.*?)\];', r'@"(\w+)"'),
    ('UIPresentationEventType',
     r'PresentationEventNamesList\(void\).*?names = @\[(.*?)\];', r'@"(\w+)"'),
    # Kinds of data clearStorageData can clear: in native a dictionary of "name -> system data type"
    ('SessionStorageType', r'SessionStorageTable\(void\).*?table = @\{(.*?)\};',
     r'@"(\w+)":'),
    # Web view event names contain hyphens, so the inner regex differs from other event tables
    ('WebContentsEventType',
     r'WebContentsEventNamesList\(void\).*?names = @\[(.*?)\];', r'@"([\w-]+)"'),
    ('UIBarButtonItemStyle',
     r'BarButtonItemStylePairs\(void\)(.*?)\n\}', r'@\[\s*@"(\w+)"'),
]:
    compare(tsname, extract(f'the native {tsname} table', outer, mm, inner), dts_union(tsname))

# The tables above are hand-written: registered one by one as (macro name, type name in d.ts).
# Registered domains (NacreRegisterDomain) do not edit this script, so macros not in the table are
# checked automatically here:
#
#   NACRE_ENUM_MAP(name, ObjCType, …) / NACRE_MASK_MAP(name, ObjCType, …)
#       the union type in d.ts defaults to the same name as the ObjC type
#   NACRE_STRING_ENUM_MAP(name, …)
#       the macro has no type name, so mark it with a line in the .mm
#
#   // nacre:enum-type name = type name in d.ts    when the names differ, or for a string enum
#   // nacre:enum-type name = -                     not exposed to JS, not checked
#
# Without this section, a dozen or more enums of the first batch of registered domains had nobody
# checking native against d.ts.
def macro_args(kind, macro):
    """The full text inside NACRE_xxx_MAP(macro, ...), taken by matching parentheses."""
    m = re.search(r'^%s\(%s,' % (kind, macro), mm, re.M)
    if m is None: return None
    i = mm.index('(', m.start()); depth, j = 0, i
    while j < len(mm):
        if mm[j] == '(': depth += 1
        elif mm[j] == ')':
            depth -= 1
            if depth == 0: return mm[i + 1:j]
        j += 1
    return None

_script = open('ios/scripts/check-api.sh').read()
# Macro names that appear in the hand-written tables: both forms ('macro', 'Ts') and ('Ts', 'macro')
# are collected
_hand = set(re.findall(r"\('(\w+)',\s*'(\w+)'\)", _script))
_hand = {a for a, b in _hand} | {b for a, b in _hand} | {'CornerMask', 'RectCorner', 'ControlState'}
_marks = dict(re.findall(r'//\s*nacre:enum-type\s+(\w+)\s*=\s*(\S+)', mm))
_auto = 0
for _kind, _macro, _objc in re.findall(
        r'^(NACRE_(?:ENUM|MASK|STRING_ENUM)_MAP)\((\w+),\s*(\w*)', mm, re.M):
    if _macro in _hand: continue
    _ts = _marks.get(_macro) or (_objc if _kind != 'NACRE_STRING_ENUM_MAP' else None)
    if _ts == '-': continue
    if _ts is None:
        complain('enums', f'{_kind}({_macro}) is a string enum and the macro has no type name; in the .mm, add a line '
                         f'// nacre:enum-type {_macro} = <type name in the d.ts> (write - if it is not exposed to JS)')
        continue
    if not re.search(r'^type %s =' % _ts, dts, re.M):
        complain('enums', f'{_kind}({_macro}, {_objc}): there is no type {_ts} in the d.ts; if the name differs, add a line in the '
                         f'.mm: // nacre:enum-type {_macro} = <type name in the d.ts>'
                         f' (write - if it is not exposed to JS)')
        continue
    _args = macro_args(_kind, _macro)
    _inner = r'@\[\s*@"(\w+)"' if _kind == 'NACRE_STRING_ENUM_MAP' else r'@"(\w+)":'
    _names = set(re.findall(_inner, _args)) if _args else set()
    if not _names:
        complain('script', f'no values extracted from {_kind}({_macro}), check-api.sh needs updating')
        continue
    _auto += 1
    compare(_ts, _names, dts_union(_ts))

# ----------------------------------- 5. property reads/writes in nacre.js against the native layer
# Object properties have two paths: ownership edges use nativeGetOwned / nativeSetOwned (which
# record a holding relationship on the JS side), back edges use nativeGetObject / nativeSetObject.
# Both count.
def js_calls(fn, required=True):
    names = set(re.findall(r"\b%s\(this, '(\w+)'" % fn, js))
    if not names and required:
        complain('script', f"no {fn}(this, ...) calls found in nacre.js, check-api.sh needs updating")
        return None
    return names

def js_union(*fns, required_any=True):
    """Union of several getters. If any required getter is missing when all are optional, return set()."""
    out = set()
    for fn in fns:
        names = js_calls(fn, required=not required_any)
        if names is None:
            return None
        out |= names
    if required_any and not out:
        complain('script', f"no {fns}(this, ...) calls found in nacre.js, check-api.sh needs updating")
        return None
    return out

def mm_bodies(sig_pattern):
    """Collect the bodies of all functions matching the signature regex and join them for scanning.

    Property dispatch is split by capability domain into a set of functions in NacreProps*.mm,
    such as Read<Domain>Property / Write<Domain>Property, so this cannot accept just one signature.
    The dispatchers themselves (ReadNativeProperty and the like) also match the regex, but their
    bodies contain no property names, so scanning them does not change the result.

    Functions of registered domains (NacreRegisterDomain) are static: they are not declared in the
    internal header, so the signatures below all allow a leading static."""
    out = []
    for m in re.finditer(sig_pattern, mm, re.M):
        i = m.start()
        out.append(mm[i:mm.index('\n}\n', i)])
    if not out:
        complain('script', f'no function matches {sig_pattern}; the script needs updating after the split')
    return '\n'.join(out)

pairs = [
    ('scalar read', js_union('nativeGet'),
     set(re.findall(r'isEqualToString:@"(\w+)"',
                    mm_bodies(r'^(?:static )?id Read\w+Property\(id object, NSString\* key\)')))),
    ('scalar write', js_union('nativeSet'),
     set(re.findall(r'isEqualToString:@"(\w+)"',
                    mm_bodies(r'^(?:static )?BOOL Write\w+Property\(id object, NSString\* key')))),
    # Anchors are a separate function in the mm (12 on UIView, 10 on UILayoutGuide, names
    # overlapping), and on the JS side go through anchorOf. Merge both, otherwise nobody checks
    # these 12 names.
    ('object read',
     js_union('nativeGetObject', 'nativeGetOwned', 'anchorOf'),
     set(re.findall(r'name == "(\w+)"',
                    mm_bodies(r'^(?:static )?nacre::NativeObjectRef Read\w+ObjectProperty\('))) |
     set(re.findall(r'name == "(\w+)"',
                    mm_bodies(r'^nacre::NativeObjectRef AnchorNamed')))),
    ('object write', js_union('nativeSetObject', 'nativeSetOwned'),
     set(re.findall(r'name == "(\w+)"',
                    mm_bodies(r'^(?:static )?(?:void|bool) Write\w+ObjectProperty\(')))),
]
for label, a, b in pairs:
    # Either side being empty means some extraction point has broken (it has already reported
    # itself); reporting a hundred-plus name diffs here would only drown the real line
    if not a or not b:
        continue
    direct = NATIVE_DIRECT_WRITE if 'write' in label else NATIVE_DIRECT_READ
    # This section is the other way round: the native layer is the truth, and nacre.js is what is
    # missing (properties already moved to C++ NativeClassDef stay valid if a legacy handler remains
    # for unmigrated subclasses or cleanup in later batches)
    if a - b: complain(label, f'in nacre.js but not in the native layer: {sorted(a - b)}')
    if b - a - direct: complain(label, f'in the native layer but not in nacre.js: {sorted(b - a - direct)}')

# ------------------------------- 6. methods that hand an object to native must record an ownership
# edge
#
# UIButton's setImage:forState: and its two siblings slipped through once: things stored per state
# are neither a parent-child edge nor a property, so they fell between the two nets of ownOne and
# nativeSetOwned, and it was confirmed that after GC reading back gave a brand-new wrapper. That was
# found only by going through every method by hand, so the criterion is fixed here.
#
# The truth is in the native layer: if a selector's branch uses a helper that takes an object
# argument, it takes an object.
#
# args.object( takes an object argument directly, without a helper. Without it in this table, the
# addAnimation:forKey:, addToRunLoop:forMode: and appendPath: branches went unchecked.
OBJ_ARG_HELPERS = re.compile(r'\b(?:objectArg|viewArg|optionalViewArg|guideArg|colorArg|imageArg|vcArg|layerArg|gestureArg|optionalControllerArg)\s*\(|\bargs\.object\s*\(')
# kSyncStack is the dedicated form for the navigation stack edge: it runs ownAll over the whole
# level from the native truth, so calling it counts as recording the edge
OWN_MARKERS = re.compile(
    r'\b(?:own|ownOne|ownAll|disown|nativeSetOwned|nativeSetObjectArray)\s*\('
    r'|\[kSyncStack\]\(\)')

def branch_body(text, start):
    """From the selector test, find the { that follows and take the branch body by matching braces.
    It does not cut at "up to the next branch" because ...Arg lambdas are defined between branches,
    and those definitions contain objectArg(, which would make the previous branch look like it takes an object."""
    i = text.find('{', start)
    if i < 0: return None
    depth, j = 0, i
    while j < len(text):
        if text[j] == '{': depth += 1
        elif text[j] == '}':
            depth -= 1
            if depth == 0: return text[i:j]
        j += 1
    return None

obj_arg_sels = set()
_branches = 0
# Branches are written two ways: ObjC strings with [sel isEqualToString:@"…"], and name == "…"
# (std::string) on the channel that returns object arrays. The latter only matches names with a
# colon; property names are compared this way too, without a colon.
for m in re.finditer(r'\[sel isEqualToString:@"([^"]+)"\]|\bname == "([^"]*:[^"]*)"', mm):
    _branches += 1
    body = branch_body(mm, m.end())
    if body is not None and OBJ_ARG_HELPERS.search(body):
        obj_arg_sels.add(m.group(1) or m.group(2))
if _branches == 0:
    complain('script', 'no selector branches found in the dispatch tables, check-api.sh needs updating')
    obj_arg_sels = None
elif not obj_arg_sels:
    complain('script', 'no selectors that take object arguments were extracted, check-api.sh needs updating')
    obj_arg_sels = None

# nacre.js side: cut out each method body by its 4-space indentation (the indentation in this file
# is consistent)
def js_methods(text):
    out, lines = [], text.split('\n')
    i = 0
    while i < len(lines):
        # Methods written on one line: appendPath(path) { nativeCall(…); }. Matching only the
        # multi-line form "line ends with {" would skip these one-liners entirely
        if re.match(r'^    (?:get |set |static )?[A-Za-z_$\[][^;]*\)\s*\{.*\}\s*$', lines[i]):
            out.append(lines[i])
        elif re.match(r'^    (?:get |set |static )?[A-Za-z_$\[][^;]*\{\s*$', lines[i]):
            body, i = [lines[i]], i + 1
            while i < len(lines) and lines[i] != '    }':
                body.append(lines[i]); i += 1
            out.append('\n'.join(body))
        i += 1
    return out

JS_METHODS = js_methods(js)
if not JS_METHODS:
    complain('script', 'could not split the method bodies out of nacre.js, check-api.sh needs updating')
    JS_METHODS = None

# Methods that take an object but **do not establish a hold** are registered here. Each must be able
# to say why.
OWNERSHIP_EXEMPT = {
    # Read-only, no hold
    'convertPoint:toView:', 'convertPoint:fromView:',
    'convertRect:toView:', 'convertRect:fromView:',
    'isDescendantOfView:',
    # The argument is already its own subview; the holding edge was recorded at addSubview
    'bringSubviewToFront:', 'sendSubviewToBack:',
    # Only a notice "you are about to change parent controller"; the hold is established by
    # addChildViewController:
    'willMoveToParentViewController:', 'didMoveToParentViewController:',
}

# Registered domains do not edit this table: they mark a line in place in their own .mm
#     // nacre:ownership-exempt removeFoo: -- releases a hold rather than establishing one
# The reason is required (there must be text after the selector following the colon). That way
# binding a group of classes never touches this script.
_marked = re.findall(r'//\s*nacre:ownership-exempt\s+(\S+)[ \t]*(.*)', mm)
for _sel, _why in _marked:
    if not _why.strip(' —-:：'):
        complain('ownership', f'nacre:ownership-exempt {_sel} gives no reason')
OWNERSHIP_EXEMPT = OWNERSHIP_EXEMPT | {_sel for _sel, _ in _marked}

if obj_arg_sels and JS_METHODS:
    seen = set()
    for body in JS_METHODS:
        # \s*: arguments written across lines (nativeCallObjectArray(⏎ this, '…') must match too
        sels = set(re.findall(r"nativeCall(?:Void|Object|ObjectArray)?\(\s*this,\s*'([^']+)'", body))
        hit = (sels & obj_arg_sels) - OWNERSHIP_EXEMPT
        if not hit: continue
        seen |= hit
        if not OWN_MARKERS.search(body):
            complain('ownership',
                     f'{sorted(hit)} hands objects to native, but the method body has no own / ownOne / '
                     f'ownAll / nativeSetOwned; if it really keeps no reference, add it to OWNERSHIP_EXEMPT')
    # Not a single match means the regex on the nacre.js side has broken. Without reporting it, this
    # section would "pass" forever: exactly the silent failure extract() was meant to prevent
    if not seen:
        complain('script', 'not a single selector that takes objects matched in nacre.js, check-api.sh needs updating')
    stale = OWNERSHIP_EXEMPT - obj_arg_sels
    if stale:
        complain('ownership', f'these entries in OWNERSHIP_EXEMPT no longer take object arguments, remove them: {sorted(stale)}')

# ----------------------- 7. the native layer must not call xxxValue directly on values from JS
#
# This is how a crash reported in trial use happened: { atIndex: undefined } became null through
# JSON, native got NSNull, called integerValue on it, and the process died. There were 122 places
# written the same way.
#
# Rule: all type conversion happens on the JS side; native only validates. Numbers are read through
# NACRE_NUM / NACRE_INT / NACRE_BOOL (on a wrong type they report an error and return from the
# enclosing function); places with no error channel use SafeNumber. This keeps bare calls from
# creeping back.
RAW_VALUE = re.compile(
    r'\[\s*(?:value|(?:arg|valueArg|scalar)\(\d+\)|args\.value\(\d+\)|args\[[^\]]+\]'
    r'|args\.values\.\w+|\w+\[@"\w+"\])\s+'
    r'(?:double|float|integer|unsignedInteger|int|unsignedInt|long|longLong|bool)Value\]')
_macro_uses = len(re.findall(r'\bNACRE_(?:NUM|INT|BOOL)\(', mm))
if _macro_uses == 0:
    # None of the macros are used: the premise of this section has changed (the macros were
    # renamed); without reporting it, it would "pass" forever
    complain('script', 'no NACRE_NUM / NACRE_INT / NACRE_BOOL found anywhere, check-api.sh needs updating')
else:
    raw = sorted(set(m.group(0) for m in RAW_VALUE.finditer(mm)))
    if raw:
        complain('arguments', f'the native layer reads numbers straight from values JS passed; use NACRE_NUM / NACRE_INT / '
                         f'NACRE_BOOL or SafeNumber instead: {raw}')

# ----------------------- 8. does the privacy manifest match the symbols in the binary
#
# Apple does not let a third-party SDK rely on the host app's manifest to report which required
# reason APIs it uses, so the framework ships its own PrivacyInfo.xcprivacy.
#
# This section **scans the binary**, not the source, because "what is used" is a fact produced by
# linking:
# _mach_absolute_time and _fstat both come from V8's libv8_libbase.a; we did not write a single line
# of it. The source doesn't show it.
#
# Two scans: C functions and ObjC class and constant symbols go through nm; ObjC properties and
# methods do not appear in nm at all (a call only produces objc_msgSend and a selector string), so
# they go through the __objc_methname section.
import plistlib, subprocess

PRIVACY_MANIFEST = 'ios/Runtime/PrivacyInfo.xcprivacy'

# Copied from Apple's NSPrivacyAccessedAPIType page (developer.apple.com ->
# bundleresources/app-privacy-configuration/nsprivacyaccessedapitypes/
# nsprivacyaccessedapitype). **Apple says plainly that this table will change**, so after switching
# V8, adding a system framework, or Apple updating the docs, come back and check this again.
PRIVACY_APIS = {
    'NSPrivacyAccessedAPICategoryFileTimestamp': (
        ['_NSFileCreationDate', '_NSFileModificationDate',
         '_NSURLContentModificationDateKey', '_NSURLCreationDateKey',
         '_stat', '_fstat', '_fstatat', '_lstat'],
        ['fileModificationDate']),
    'NSPrivacyAccessedAPICategorySystemBootTime': (
        ['_mach_absolute_time'], ['systemUptime']),
    'NSPrivacyAccessedAPICategoryDiskSpace': (
        ['_NSFileSystemFreeSize', '_NSFileSystemSize',
         '_NSURLVolumeAvailableCapacityKey',
         '_NSURLVolumeAvailableCapacityForImportantUsageKey',
         '_NSURLVolumeAvailableCapacityForOpportunisticUsageKey',
         '_NSURLVolumeTotalCapacityKey',
         '_statfs', '_statvfs', '_fstatfs', '_fstatvfs'], []),
    'NSPrivacyAccessedAPICategoryActiveKeyboards': ([], ['activeInputModes']),
    'NSPrivacyAccessedAPICategoryUserDefaults': (
        ['_OBJC_CLASS_$_NSUserDefaults'], []),
}

# Apple counts the getattrlist group under both FileTimestamp and DiskSpace, and the symbol alone
# cannot tell which purpose it serves, so it is not classified automatically; a hit is raised for a
# person to look at.
PRIVACY_AMBIGUOUS = ['_getattrlist', '_getattrlistbulk', '_fgetattrlist',
                     '_getattrlistat']

def framework_binary():
    # Any build product will do, as long as it is this framework. If there is none, skip this
    # section
    for pat in ('packages/ios/Nacre.xcframework/*/Nacre.framework/Nacre',
                'acceptance/ios/build/Build/Products/*/Nacre.framework/Nacre',
                'examples/*/ios/build/Build/Products/*/Nacre.framework/Nacre'):
        hits = sorted(glob.glob(pat))
        if hits:
            return hits[0]
    return None

privacy_note = ''
try:
    with open(PRIVACY_MANIFEST, 'rb') as f:
        declared = {e['NSPrivacyAccessedAPIType']
                    for e in plistlib.load(f).get('NSPrivacyAccessedAPITypes', [])}
except Exception as e:
    complain('privacy manifest', f'cannot read {PRIVACY_MANIFEST}: {e}')
    declared = None

binary = framework_binary() if declared is not None else None
if declared is None:
    pass
elif binary is None:
    privacy_note = ', privacy manifest not checked (no build output)'
else:
    syms = set(subprocess.run(['nm', '-u', binary],
                              capture_output=True, text=True).stdout.split())
    sels = set()
    methname = subprocess.run(
        ['otool', '-v', '-s', '__TEXT', '__objc_methname', binary],
        capture_output=True, text=True).stdout
    for line in methname.splitlines()[2:]:
        parts = line.split(None, 1)
        if len(parts) == 2:
            sels.add(parts[1].strip())
    # Each of the two scans must be able to say "I have broken": an empty set does not mean "uses
    # nothing", it means the output format of nm / otool changed, and comparing further only gives a
    # screen of false positives
    if not syms:
        complain('script', f'nm extracted no undefined symbols from {binary}, check-api.sh needs updating')
    elif not sels:
        complain('script', 'no selectors extracted from __objc_methname, check-api.sh needs updating')
    else:
        used = set()
        for cat, (want_syms, want_sels) in PRIVACY_APIS.items():
            hit = sorted((set(want_syms) & syms) | (set(want_sels) & sels))
            if hit:
                used.add(cat)
                if cat not in declared:
                    complain('privacy manifest',
                             f'the binary has {hit}, which falls under {cat}, '
                             f'but {PRIVACY_MANIFEST} does not declare it')
        for cat in sorted(declared - used):
            complain('privacy manifest',
                     f'{PRIVACY_MANIFEST} declares {cat}, but none of its symbols is in the binary: '
                     f'either that use is gone and the declaration should be removed, or the symbol table in this section of check-api.sh needs more entries')
        amb = sorted(set(PRIVACY_AMBIGUOUS) & syms)
        if amb:
            complain('privacy manifest',
                     f'{amb} count as both FileTimestamp and DiskSpace; the symbols alone cannot tell which, check by hand')
        privacy_note = f', privacy manifest {len(used)} categories'

# ----------------------- 9. handing an object over as a raw pointer must go through NacreKeep
#
# With `{(__bridge void*)view.backgroundColor, "UIColor"}`, __bridge does not transfer ownership;
# ARC may release that temporary as soon as the statement ends, and what is handed over is a
# dangling pointer. **It never crashes in Debug and always crashes in Release**, and acceptance used
# to run only Debug, so it sat in the shipped xcframework for a long time, with 137 places in the
# repository written this way.
#
# Relying on memory does not work: in Debug everything is fine, and nothing signals that it is
# wrong.
_keeps = len(re.findall(r'\bNacreKeep\(', mm))
if _keeps == 0:
    # Not used anywhere means the helper was renamed; without reporting it, this section would
    # "pass" forever
    complain('script', 'no NacreKeep found anywhere, check-api.sh needs updating')
else:
    for f in NATIVE_FILES:
        for n, line in enumerate(open(f).read().split('\n'), 1):
            if re.search(r'\(\s*__bridge\s+void\s*\*\s*\)', line) and not line.lstrip().startswith('//'):
                complain('raw pointer', f'{f}:{n} uses (__bridge void*); the object may be released before it is handed over, '
                                   f'use NacreKeep(...) instead')

# ----------------------- 10. properties capability packages attach to core objects
#
# A split-out capability adds properties to core objects (application.keychain) with
# Object.defineProperty(Application.prototype, 'keychain', …) in its own part; on the type side it
# is declaration merging with interface Application { readonly keychain: … }.
#
# This is a new kind of API surface: it is not in any class body, so the earlier sections that check
# by class **cannot see it at all**: JS attaching it without a type declaration, or the reverse,
# would not be reported. So it is checked separately.
_core_classes = set(D) | {p for p in plain if p[0].isupper()}
_js_aliases = _resolve_js_class_aliases(js)
# Registered domains in the core add members to existing classes the same way (attached from their
# own part) or via NacreExtendNativeClass in C++.
_js_ext = set()
for _var, _prop in re.findall(r"Object\.defineProperty\(\s*(\w+)\.prototype,\s*'(\w+)'", js):
    _cls = _js_aliases.get(_var, _var)
    _js_ext.add((_cls, _prop))
_dts_ext = set()
for _m in re.finditer(r'^interface (\w+)\s*\{', dts, re.M):
    # Only interfaces with the same name as a class: that is declaration merging; options objects do
    # not count
    if _m.group(1) not in _core_classes: continue
    _b = braced_body(dts, _m.end())
    _b = re.sub(r'/\*.*?\*/', '', _b, flags=re.S)
    _b = re.sub(r'//[^\n]*', '', _b)
    # Two forms: name: T (optionally readonly), and get name(): T / set name(v: U) when read and
    # write types differ (structs and colors are like this: reads give the class itself or a string,
    # writes accept something wider)
    for _plain, _accessor in re.findall(r'^\s{2}(?:(?:readonly )?(\w+)\??\s*:|(?:get|set) (\w+)\s*\()', _b, re.M):
        _dts_ext.add((_m.group(1), _plain or _accessor))
if _cap_part_files and not _js_ext and not _dts_ext:
    # There are capability packages but neither side extracted anything: not "none", the regex of
    # this section has broken
    complain('script', 'no properties that capability packages attach to core objects were extracted, check-api.sh needs updating')
_class_declared_ext = {(c, p) for (c, p) in _js_ext if c in D and p in D[c]['props']}
for _cls, _prop in sorted(_js_ext - _dts_ext - _class_declared_ext):
    complain('attached properties', f'a part attaches {_prop} to {_cls}, but the d.ts has no matching '
                       f'interface {_cls} {{ {_prop} }}')
for _cls, _prop in sorted(_dts_ext - _js_ext - NATIVE_EXTEND_MEMBERS):
    complain('attached properties', f'the d.ts adds {_prop} to {_cls} through declaration merging, but no part attaches it')

# ----------------------- 11. every name a built-in script takes from ctx must have been put
#
# Built-in scripts are parts run in file-name order, sharing one ctx object: earlier ones put
# internal functions on it, later ones take them. Taking a name nobody put does not fail on the
# spot: it gives undefined, and only throws when user code reaches the line that uses it. Renaming,
# reordering files and splitting out capability packages make this easy to miss, and acceptance
# can't find it if it never reaches that line. This section runs nothing, it only reads the source
# and checks:
#   - taken at load time (the leading const { … } = ctx, and ctx.xxx at the top level of a part):
#     must have been put by a part ordered before it
#   - taken at call time (ctx.xxx inside a function): it is enough that any part put it, since by then
#     all parts have run
#   - the same name must not be put once each by two parts: the later one silently overwrites the earlier
# Capability packages' parts are ordered after all of the core's parts.
_core_parts = _part_files
_pack_parts = _cap_part_files

def _strip_js(text):
    """Strip comments. ctx inside strings is left alone: the regexes below only look at the shape of the code"""
    text = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), text, flags=re.S)
    return re.sub(r'(^|[^:\'"`])//[^\n]*', lambda m: m.group(1), text)

def _ctx_names(path):
    """Which names this part puts on ctx, which it reads at load time, and which it reads at call time"""
    text = _strip_js(open(path).read())
    provides, eager, lazy = set(), set(), set()
    # put: Object.assign(ctx, { a, b: expression, … })
    for m in re.finditer(r'Object\.assign\(ctx,\s*\{', text):
        body = braced_body(text, m.end())
        depth = 0
        token = ''
        for ch in body + ',':
            if ch in '({[': depth += 1
            elif ch in ')}]': depth -= 1
            if ch == ',' and depth == 0:
                name = re.match(r'\s*(\w+)\s*(?::|$)', token)
                if name: provides.add(name.group(1))
                token = ''
            else:
                token += ch
    # put: ctx.xxx = …
    for m in re.finditer(r'\bctx\.(\w+)\s*=(?!=)', text):
        provides.add(m.group(1))
    # take: const { a, b: alias } = ctx;
    for m in re.finditer(r'\{([^{}]*)\}\s*=\s*ctx\s*;', text):
        for item in m.group(1).split(','):
            name = re.match(r'\s*(\w+)', item)
            if name: eager.add(name.group(1))
    # take: ctx.xxx (not an assignment). At the top level of a part (two-space indent, no => before
    # it) it counts as taken at load time, otherwise taken at call time
    for line in text.split('\n'):
        for m in re.finditer(r'\bctx\.(\w+)\b(?!\s*=(?!=))', line):
            if re.match(r'\s*Object\.assign\(ctx', line): continue
            outer = re.match(r'  \S', line) is not None and '=>' not in line[:m.start()]
            (eager if outer else lazy).add(m.group(1))
    return provides, eager, lazy

_parts = [(f, 'core') for f in _core_parts] + [(f, 'pack') for f in _pack_parts]
_info = [(f, kind) + _ctx_names(f) for f, kind in _parts]
_all_provided = {}
for f, kind, provides, eager, lazy in _info:
    for name in provides:
        _all_provided.setdefault(name, []).append(f)
_total_eager = sum(len(e) for _, _, _, e, _ in _info)
if not _core_parts:
    complain('script', 'no built-in script parts found, check-api.sh needs updating')
elif not _all_provided or not _total_eager:
    # There are parts, but no "put" or "take" was extracted: the regex of this section no longer
    # matches; it is not really empty
    complain('script', 'could not extract the names that parts pass to each other through ctx (%d put, %d read), '
                     'check-api.sh needs updating' % (len(_all_provided), _total_eager))
else:
    _short = lambda f: f.replace('ios/Runtime/Builtin/', '').replace('core/builtin/', '').replace('ios/Capabilities/', '').replace('/Builtin/parts/', '/')
    for name, files in sorted(_all_provided.items()):
        if len(files) > 1:
            complain('ctx', f'{name} is put {len(files)} times: '
                            + ', '.join(_short(f) for f in files) + '. The later one overwrites the earlier one')
    _seen = set()
    for f, kind, provides, eager, lazy in _info:
        for name in sorted(eager - _seen - provides):
            where = _all_provided.get(name)
            if where:
                complain('ctx', f'{_short(f)} reads ctx.{name} at load time, but it is only put by '
                                f'{_short(where[0])}, which comes later')
            else:
                complain('ctx', f'{_short(f)} reads ctx.{name}, but no part puts it')
        for name in sorted(lazy - set(_all_provided)):
            complain('ctx', f'{_short(f)} uses ctx.{name}, but no part puts it')
        _seen |= provides
    ctx_note = f', {len(_all_provided)} names on ctx'

# ------------------- 12. the event class native names when emitting must exist in the built-in
# scripts
# Which class an event uses is written only once, on the native side (eventClass of
# NacreEmitEvent…, emitEvent:…eventClass:). If it is wrong, the runtime only logs a warning and
# dispatches a plain Event, losing the fields, so it is caught here
_native_event_classes = set(re.findall(r'(?:NacreEmitEvent\w*\([^;]*?"|eventClass\s*:\s*")([A-Z]\w*Event)"', mm))
if not _native_event_classes:
    complain('event classes', 'no event class names extracted from the native layer, check-api.sh needs updating')
elif not EVENT_CLASSES:
    complain('event classes', 'no defineEventClass extracted from the built-in scripts, check-api.sh needs updating')
else:
    _unknown = _native_event_classes - EVENT_CLASSES
    if _unknown:
        complain('event classes', f'native code names these event classes when it dispatches events, but the built-in scripts do not define them: {sorted(_unknown)}')

# ------------- 13. built-in scripts don't use dispatchEvent / addEventListener /
# removeEventListener on an object
# The same as in browsers: an event the runtime dispatches itself, or a listener it registers
# itself, does not go through those methods on the object. A subclass can override them and code
# can replace them on one object (signal.dispatchEvent = …); the runtime's own events and listeners
# must keep working either way, so the built-in scripts use ctx.dispatchEventOn,
# ctx.addEventListenerOn and ctx.removeEventListenerOn, which call the methods EventTarget.prototype
# had when the built-in scripts loaded. obj.dispatchEvent(...) works and passes every test that
# doesn't override the method, so it is checked here. Any .dispatchEvent (and the other two) counts,
# called or not: EventTarget.prototype.addEventListener.call(…) reads the prototype at call time,
# after code may have replaced it there. super.dispatchEvent(...) is allowed; code in
# template literals is skipped (the page side of the web view runs in the web page). The rules are
# the same as Android's android/scripts/check-event-calls.mjs
def _event_call_code(text):
    """Strip comments and template literals, keeping line numbers"""
    blank = lambda m: re.sub(r'[^\n]', ' ', m.group(0))
    text = re.sub(r'/\*.*?\*/', blank, text, flags=re.S)
    text = re.sub(r'(^|[^:\'"`\\])(//[^\n]*)', lambda m: m.group(1) + ' ' * len(m.group(2)), text, flags=re.M)
    return re.sub(r'`(?:\\[\s\S]|[^`\\])*`', blank, text)

for _f in _part_files + _cap_part_files:
    for _i, _line in enumerate(_event_call_code(open(_f).read()).split('\n'), 1):
        for _m in re.finditer(r'(\bsuper\s*)?\.\s*(dispatchEvent|addEventListener|removeEventListener)\b', _line):
            if _m.group(1):
                continue
            complain('event calls', f'{_f}:{_i} uses .{_m.group(2)}; use ctx.{_m.group(2)}On(target, …) so '
                                    'an override or replacement of the method doesn\'t intercept the runtime')

# ------------- 14. bindgen events manifests <-> d.ts EventMap <-> native sync events
# Every bindgen domain manifest's `events` / `eventClasses` must validate cleanly, match its
# generated `.d.ts` EventMap & listener overloads, and account for all non-internal public
# `NacreEmitEventSync` / `NacreEmitEventForAnswer` calls in the native runtime.
_manifest_dir = 'ios/scripts/bindgen/domains'
_manifest_files = sorted(glob.glob(_manifest_dir + '/*.json'))
_manifest_events = {}       # (cls, ev) -> spec
_manifest_sync_seen = set() # (cls, ev) seen in native sync calls
_valid_dispatches = {'async', 'sync-now', 'sync-cancel', 'sync-answer'}
_valid_on_prevent = {'returnFalse', 'returnNil', 'custom'}

for _mf in _manifest_files:
    _mname = _os.path.splitext(_os.path.basename(_mf))[0]
    _m = _json.load(open(_mf))
    _mclasses = set(_m.get('classes') or [])
    _mdts_path = f'packages/types/ios/{_mname}.d.ts'
    _mdts = open(_mdts_path).read() if _os.path.exists(_mdts_path) else ''

    for _ec_name, _ec_spec in (_m.get('eventClasses') or {}).items():
        if not re.search(rf'\bdeclare class {_ec_name}\b', _mdts):
            complain('events', f'{_mdts_path} is missing declared event class {_ec_name} from {_mf}')
        if _ec_name not in EVENT_CLASSES:
            complain('events', f'{_ec_name} declared in {_mf} is not defined via ctx.defineEventClass in builtin scripts')

    for _cls, _ev_cfg in (_m.get('events') or {}).items():
        if _cls not in _mclasses:
            complain('events', f'{_mf}: events.{_cls} references unknown class')
            continue
        _map_name = _ev_cfg.get('mapName') or f'{_cls}EventMap'
        _cls_m = re.search(rf'\bdeclare class _?{_cls}\b[^{{]*\{{(.*?)\n\}}', _mdts, re.S)
        if _cls_m is None or f'keyof {_map_name}' not in _cls_m.group(1):
            complain('events', f'{_mdts_path}: class {_cls} is missing addEventListener<K extends keyof {_map_name}>')
        if _ev_cfg.get('externalMap') is True:
            continue
        _types = _ev_cfg.get('types')
        if not isinstance(_types, dict):
            complain('events', f'{_mf}: events.{_cls}.types must be an object')
            continue

        _map_m = re.search(rf'\binterface {_map_name}\b[^{{]*\{{(.*?)\n\}}', _mdts, re.S)
        _dts_entries = {}
        if _map_m is None:
            complain('events', f'{_mdts_path}: missing interface {_map_name} declared in {_mf}')
        else:
            for _em in re.finditer(r"'([^']+)'\s*:\s*([A-Za-z_]\w*)\s*;", _map_m.group(1)):
                _dts_entries[_em.group(1)] = _em.group(2)

        for _ev_name, _ev_spec in _types.items():
            _disp = (_ev_spec or {}).get('dispatch')
            if _disp not in _valid_dispatches:
                complain('events', f'{_mf}: events.{_cls}.types.{_ev_name} has invalid dispatch {_disp!r}')
                continue
            if _disp == 'sync-cancel':
                if not (_ev_spec.get('delegate') or '').strip():
                    complain('events', f'{_mf}: {_cls}.{_ev_name} (sync-cancel) missing delegate')
                if _ev_spec.get('onPrevent') not in _valid_on_prevent:
                    complain('events', f'{_mf}: {_cls}.{_ev_name} (sync-cancel) invalid onPrevent {_ev_spec.get("onPrevent")!r}')
                if 'answerField' in _ev_spec:
                    complain('events', f'{_mf}: {_cls}.{_ev_name} (sync-cancel) must not set answerField')
            elif _disp == 'sync-answer':
                if not (_ev_spec.get('delegate') or '').strip():
                    complain('events', f'{_mf}: {_cls}.{_ev_name} (sync-answer) missing delegate')
                if not (_ev_spec.get('answerField') or '').strip():
                    complain('events', f'{_mf}: {_cls}.{_ev_name} (sync-answer) missing answerField')
                if 'onPrevent' in _ev_spec:
                    complain('events', f'{_mf}: {_cls}.{_ev_name} (sync-answer) must not set onPrevent')
            else:
                if 'onPrevent' in _ev_spec or 'answerField' in _ev_spec:
                    complain('events', f'{_mf}: {_cls}.{_ev_name} ({_disp}) must not set onPrevent/answerField')

            _expected_ec = _ev_spec.get('event') or 'Event'
            _manifest_events[(_cls, _ev_name)] = _ev_spec
            if _map_m is not None:
                if _ev_name not in _dts_entries:
                    complain('events', f'{_mdts_path}: {_map_name} is missing {_ev_name!r} from {_mf}')
                elif _dts_entries[_ev_name] != _expected_ec:
                    complain('events', f'{_mdts_path}: {_map_name}[{_ev_name!r}] is {_dts_entries[_ev_name]}, manifest expects {_expected_ec}')

        if _map_m is not None:
            _extra_dts_ev = set(_dts_entries) - set(_types)
            if _extra_dts_ev:
                complain('events', f'{_mdts_path}: {_map_name} has extra events not in {_mf}: {sorted(_extra_dts_ev)}')

def _split_call_args(text, open_paren_idx):
    args, buf = [], []
    depth = 1
    i = open_paren_idx + 1
    in_str = None
    while i < len(text) and depth > 0:
        ch = text[i]
        if in_str:
            buf.append(ch)
            if ch == '\\' and i + 1 < len(text):
                i += 1
                buf.append(text[i])
            elif ch == in_str:
                in_str = None
        else:
            if ch in ('"', "'"):
                in_str = ch
                buf.append(ch)
            elif ch in ('(', '[', '{'):
                depth += 1
                buf.append(ch)
            elif ch in (')', ']', '}'):
                depth -= 1
                if depth == 0:
                    args.append(''.join(buf).strip())
                    break
                buf.append(ch)
            elif ch == ',' and depth == 1:
                args.append(''.join(buf).strip())
                buf = []
            else:
                buf.append(ch)
        i += 1
    return args

def _verify_sync_event_claim(fname, cls_expr, ev_name, expected_dispatch):
    if ev_name.startswith('@'):
        return
    cls_m = re.fullmatch(r'"(\w+)"', cls_expr)
    if cls_m:
        cls_name = cls_m.group(1)
        spec = _manifest_events.get((cls_name, ev_name))
        if spec is None or spec.get('dispatch') != expected_dispatch:
            complain('sync events', f'{fname}: {cls_name} fires {ev_name!r} ({expected_dispatch}) without matching manifest entry')
        else:
            _manifest_sync_seen.add((cls_name, ev_name))
        return
    matches = [(c, s) for (c, e), s in _manifest_events.items() if e == ev_name and s.get('dispatch') == expected_dispatch]
    if not matches:
        complain('sync events', f'{fname}: fires {ev_name!r} ({expected_dispatch}) without any matching manifest entry')
    else:
        for c, _ in matches:
            _manifest_sync_seen.add((c, ev_name))

_native_sync_skip = {
    'NacreExtension.h', 'NacreBridge.h', 'NacreRegistry.mm', 'NacreRuntime.mm',
    'NacreWebView.mm', 'NacreWebSession.mm', 'NacreWebScript.mm',
}
for _nf in NATIVE_FILES:
    _base = _os.path.basename(_nf)
    if _base in _native_sync_skip or not _nf.endswith('.mm'):
        continue
    _ntext = open(_nf).read()
    for _cm in re.finditer(r'\b(NacreEmitEventSync|NacreEmitEventForAnswer)\(', _ntext):
        _fn = _cm.group(1)
        _expected_disp = 'sync-cancel' if _fn == 'NacreEmitEventSync' else 'sync-answer'
        _args = _split_call_args(_ntext, _cm.end() - 1)
        if len(_args) < 3:
            complain('sync events', f'{_nf}: could not parse {_fn} arguments')
            continue
        _cls_expr, _type_expr = _args[1], _args[2]
        _lit = re.fullmatch(r'@"([^"]+)"', _type_expr)
        if _lit:
            _verify_sync_event_claim(_nf, _cls_expr, _lit.group(1), _expected_disp)
            continue
        # Helper method pattern (e.g. - (BOOL)ask:(NSString*)type ...) within the enclosing @implementation
        _impl_start = _ntext.rfind('@implementation', 0, _cm.start())
        _impl_end = _ntext.find('@end', _cm.end())
        if _impl_start >= 0 and _impl_end > _cm.end() and re.fullmatch(r'[A-Za-z_]\w*', _type_expr):
            _impl_body = _ntext[_impl_start:_impl_end]
            _ask_calls = re.findall(r'\[\s*self\s+ask\s*:\s*@"([^"]+)"', _impl_body)
            if _ask_calls:
                for _ev_name in _ask_calls:
                    _verify_sync_event_claim(_nf, _cls_expr, _ev_name, _expected_disp)
                continue
        complain('sync events', f'{_nf}: {_fn} uses dynamic type expression {_type_expr!r} without literal @"..." or [self ask:@"..."] callers')

for (_cls, _ev), _spec in sorted(_manifest_events.items()):
    if _spec.get('dispatch') in ('sync-cancel', 'sync-answer') and (_cls, _ev) not in _manifest_sync_seen:
        complain('sync events', f'{_cls}.{_ev} is marked {_spec["dispatch"]} in manifest, but no native NacreEmitEventSync/ForAnswer call emits it')

# ------------------------------------------------------------------ report
if problems:
    print('API three-way check: %d inconsistencies found\n' % len(problems))
    for p in problems:
        print('  ✗', p)
    sys.exit(1)

print('API three-way check: consistent')
print(f'  {len(J)} classes, {len(JS_COLORS or [])} color constants, '
      f'scalar read/write {len(pairs[0][1])}/{len(pairs[1][1])}, '
      f'object read/write {len(pairs[2][1])}/{len(pairs[3][1])}{privacy_note}'
      f"{globals().get('ctx_note', '')}")
PY
