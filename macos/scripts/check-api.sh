#!/usr/bin/env bash
# Checks three-way API consistency on macOS across:
#   1. macos/Runtime/Bridge/*.mm + macos/Runtime/NacreRuntime.mm (native registrations & events)
#   2. macos/Runtime/Builtin/parts/*.js (Application & JS wrappers)
#   3. packages/types/macos.d.ts + packages/types/macos/*.d.ts (TypeScript declarations)
set -euo pipefail
cd "$(dirname "$0")/../.."

python3 - <<'PY'
import glob, os, re, sys

problems = []
def fail(section, msg):
    problems.append(f'{section}: {msg}')

# 1. Every .d.ts under packages/types/macos/ must be referenced by packages/types/macos.d.ts.
entry = open('packages/types/macos.d.ts').read()
referenced = set(re.findall(r'path="\./macos/([^"]+\.d\.ts)"', entry))
on_disk = {os.path.basename(p) for p in glob.glob('packages/types/macos/*.d.ts')}
if referenced - on_disk:
    fail('macos.d.ts', f'references missing files: {sorted(referenced - on_disk)}')
if on_disk - referenced:
    fail('macos.d.ts', f'unreferenced files in packages/types/macos/: {sorted(on_disk - referenced)}')

# 2. Load native .mm, JS parts, and macOS .d.ts sources.
mm_files = sorted(glob.glob('macos/Runtime/**/*.mm', recursive=True))
mm_text = '\n'.join(open(f).read() for f in mm_files)
js_files = sorted(glob.glob('macos/Runtime/Builtin/parts/*.js'))
js_text = '\n'.join(open(f).read() for f in js_files)
dts_files = sorted(glob.glob('packages/types/macos/*.d.ts'))
dts_text = '\n'.join(open(f).read() for f in dts_files)

# 3. Extract declared classes and their instance/static members from packages/types/macos/*.d.ts.
dts_classes = {}
for m in re.finditer(r'declare class (\w+)(?:\s+extends\s+\w+)?\s*\{(.*?)^\}', dts_text, re.S | re.M):
    cls, body = m.group(1), m.group(2)
    inst_members = set()
    static_members = set()
    paren_depth = 0
    for line in body.splitlines():
        s = line.strip()
        if not s or s.startswith(('//', '/*', '*')):
            continue
        prev_depth = paren_depth
        paren_depth += s.count('(') - s.count(')')
        if prev_depth > 0:
            continue
        if s.startswith(('private constructor', 'protected constructor', 'constructor(', 'constructor;')):
            continue
        is_static = s.startswith('static ')
        if is_static:
            s = s[len('static '):].strip()
        if s.startswith('readonly '):
            s = s[len('readonly '):].strip()
        elif s.startswith(('get ', 'set ')):
            s = s[4:].strip()
        mm_id = re.match(r'^(\w+)\s*(?:<[^>]+>)?\s*[:(]', s)
        if not mm_id:
            continue
        name = mm_id.group(1)
        if is_static:
            static_members.add(name)
        else:
            inst_members.add(name)
    dts_classes[cls] = {'instance': inst_members, 'static': static_members}

# 4. Collect native classes and members registered via NacreRegisterNativeClass / NacreExtendNativeClass.
def braced_block(text, start):
    depth = 1
    i = start
    while i < len(text) and depth > 0:
        if text[i] == '{': depth += 1
        elif text[i] == '}': depth -= 1
        i += 1
    return text[start:i - 1]

native_classes = {}
def ensure_cls(name):
    return native_classes.setdefault(name, {'instance': set(), 'static': set()})

# Parse blocks in Nacre*Gen.mm and Nacre*Bridge.mm calling NacreRegisterNativeClass.
for m in re.finditer(r'nacre::NativeClassDef d;\s*(.*?)NacreRegisterNativeClass\(std::move\(d\)\)', mm_text, re.S):
    blk = m.group(1)
    nm = re.search(r'd\.name\s*=\s*"([^"]+)"', blk)
    if not nm:
        continue
    rec = ensure_cls(nm.group(1))
    for pat in (r'd\.properties\.push_back\(\{"([^"]+)"', r'd\.methods\.push_back\(\{"([^"]+)"'):
        for item in re.findall(pat, blk):
            if not item.startswith('__'):
                rec['instance'].add(item)
    for pat in (r'd\.static_properties\.push_back\(\{"([^"]+)"', r'd\.static_methods\.push_back\(\{"([^"]+)"'):
        for item in re.findall(pat, blk):
            if not item.startswith('__'):
                rec['static'].add(item)
    for field, bucket in (('properties', 'instance'), ('methods', 'instance'),
                          ('static_properties', 'static'), ('static_methods', 'static')):
        fm = re.search(rf'd\.{field}\s*=\s*\{{', blk)
        if fm:
            sub = braced_block(blk, fm.end())
            for item in re.findall(r'\{\s*"([^"]+)"', sub):
                if not item.startswith('__'):
                    rec[bucket].add(item)

# Parse NacreExtendNativeClass("Cls", props, methods, [staticProps, staticMethods])
def parse_arglist(text, start):
    args = []
    depth = 1
    cur = []
    i = start
    in_str = False
    esc = False
    while i < len(text) and depth > 0:
        ch = text[i]
        if in_str:
            cur.append(ch)
            if esc: esc = False
            elif ch == '\\': esc = True
            elif ch == '"': in_str = False
        else:
            if ch == '"':
                in_str = True
                cur.append(ch)
            elif ch in '({':
                depth += 1
                cur.append(ch)
            elif ch in ')}':
                depth -= 1
                if depth == 0:
                    args.append(''.join(cur).strip())
                    break
                cur.append(ch)
            elif ch == ',' and depth == 1:
                args.append(''.join(cur).strip())
                cur = []
            else:
                cur.append(ch)
        i += 1
    return args

for m in re.finditer(r'NacreExtendNativeClass\s*\(', mm_text):
    args = parse_arglist(mm_text, m.end())
    if not args:
        continue
    cm = re.match(r'^"([^"]+)"$', args[0])
    if not cm:
        continue
    rec = ensure_cls(cm.group(1))
    for idx, bucket in ((1, 'instance'), (2, 'instance'), (3, 'static'), (4, 'static')):
        if idx < len(args):
            for item in re.findall(r'\{\s*"([^"]+)"', args[idx]):
                if not item.startswith('__'):
                    rec[bucket].add(item)

for cls, rec in sorted(native_classes.items()):
    if cls not in dts_classes:
        fail('native->d.ts', f'native class {cls} is not declared in packages/types/macos/*.d.ts')
        continue
    dcls = dts_classes[cls]
    missing_inst = rec['instance'] - dcls['instance']
    missing_stat = rec['static'] - dcls['static']
    if missing_inst:
        fail(cls, f'native instance members missing in d.ts: {sorted(missing_inst)}')
    if missing_stat:
        fail(cls, f'native static members missing in d.ts: {sorted(missing_stat)}')

# 5. Application parity between 21-application.js, NacreRuntime.mm, NacreAppBridge.mm, and application.d.ts.
app_dts = dts_classes.get('Application')
if not app_dts:
    fail('Application', 'Application not declared in application.d.ts')
else:
    app_js = open('macos/Runtime/Builtin/parts/21-application.js').read()
    m_cls = re.search(r'class Application extends EventTarget \{(.*?)\n  \}', app_js, re.S)
    if not m_cls:
        fail('Application', 'class Application not found in 21-application.js')
    else:
        body = m_cls.group(1)
        js_members = set(re.findall(r'^    (?:(?:get|set) )?(\w+)\(', body, re.M)) - {'constructor'}
        # nativeModules is declared in nacre.d.ts; everything else is in application.d.ts
        dts_members = app_dts['instance'] - {'addEventListener', 'removeEventListener'}
        if js_members - dts_members:
            fail('Application', f'JS members missing in application.d.ts: {sorted(js_members - dts_members)}')
        if dts_members - js_members:
            fail('Application', f'application.d.ts members missing in JS: {sorted(dts_members - js_members)}')

# 6. Check ApplicationEventMap in application.d.ts matches NacreRuntime.mm + 21-application.js.
runtime_mm = open('macos/Runtime/NacreRuntime.mm').read()
notif_map = re.search(r'NSDictionary<NSNotificationName, NSString\*>\* map = \@\{(.*?)\};', runtime_mm, re.S)
if not notif_map:
    fail('ApplicationEvents', 'notification map not found in NacreRuntime.mm')
else:
    ev_runtime = set(re.findall(r':\s*\@"([a-z]+)"', notif_map.group(1)))
    ev_runtime.update({'applicationshouldterminate', 'applicationshouldhandlereopen', 'effectiveappearancechange', 'openurl', 'error', 'unhandledrejection', 'rejectionhandled'})
    ev_dts_block = re.search(r'interface ApplicationEventMap \{(.*?)\}', dts_text, re.S)
    if not ev_dts_block:
        fail('ApplicationEvents', 'ApplicationEventMap not found in application.d.ts')
    else:
        ev_dts = set(re.findall(r"'([^']+)'\s*:", ev_dts_block.group(1)))
        if ev_runtime != ev_dts:
            fail('ApplicationEvents', f'mismatch runtime={sorted(ev_runtime)} vs d.ts={sorted(ev_dts)}')

# 7. Ensure no iOS/Android platform leaks appear in macOS JS runtime code.
for path in js_files:
    txt = '\n'.join(l for l in open(path).read().splitlines() if not l.lstrip().startswith('//'))
    for forbidden in ('UIView', 'UIWindow', 'UIApplication', 'UILabel', 'UIButton'):
        if re.search(rf'\b{forbidden}\b', txt):
            fail('isolation', f'forbidden iOS symbol {forbidden} in {path}')

if problems:
    print(f'macOS API check: {len(problems)} problem(s)')
    for p in problems:
        print('  ✗', p)
    sys.exit(1)

print(f'macOS API check: OK ({len(native_classes)} native classes, {len(dts_classes)} declared classes)')
PY
