// Read the hand-written type definitions (packages/types and each capability package's .d.ts) to
// get "what exists in JS now".
//
// Of the three hand-written artifacts the type definitions are the easiest to read, and
// check-api.sh guarantees their symbols match the other two (the native dispatch table, the
// built-in scripts), so they stand in for the hand-written result.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// TypeScript is a devDependency of acceptance, its version pinned in its package.json
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const ts = createRequire(path.join(REPO, 'acceptance', 'package.json'))('typescript');

const has = (node, kind) => (node.modifiers || []).some((m) => m.kind === kind);
const nameOf = (node) => (node.name && (node.name.text ?? node.name.escapedText)) || null;

/**
 * @param {string[]} files .d.ts files
 * @returns {{ classes: Map<string, any>, enums: Map<string, string[]> }}
 */
export function readHandwritten(files) {
  const classes = new Map();
  const enums = new Map();
  const shapes = new Map();   // interfaces and object type aliases: name -> its keys, used when options are written as a reference
  const pending = [];
  const interfaces = [];      // kept for last: one with the same name as a class is declaration merging, its members go into that class

  for (const file of files) {
    const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
    const visit = (statements) => {
      for (const node of statements) {
        if (ts.isModuleDeclaration(node) && node.body && node.body.statements) visit(node.body.statements);
        else if (ts.isClassDeclaration(node)) readClass(node, file);
        else if (ts.isInterfaceDeclaration(node)) {
          shapes.set(nameOf(node), keysOf(node.members));
          interfaces.push(node);
        }
        else if (ts.isTypeAliasDeclaration(node)) readAlias(node);
      }
    };
    visit(source.statements);
  }
  // Adding members to an existing class is declaration merging in the types: interface UILabel {
  // attributedText: … }. These members belong to that class; without merging them, "which members
  // of this class are hand-written" would be undercounted
  for (const node of interfaces) {
    const entry = classes.get(nameOf(node));
    if (entry) readMembers(node.members, entry);
  }
  for (const [method, ref] of pending) method.options = shapes.get(ref) || [];
  return { classes, enums };

  function keysOf(members) {
    return members.filter((m) => ts.isPropertySignature(m)).map(nameOf).filter(Boolean);
  }

  function readAlias(node) {
    if (ts.isTypeLiteralNode(node.type)) { shapes.set(nameOf(node), keysOf(node.type.members)); return; }
    const parts = ts.isUnionTypeNode(node.type) ? node.type.types : [node.type];
    const values = parts.map((p) => (ts.isLiteralTypeNode(p) && ts.isStringLiteral(p.literal) ? p.literal.text : null));
    if (values.length > 0 && values.every((v) => v !== null)) enums.set(nameOf(node), values);
  }

  function readMembers(list, entry) {
    const setters = new Set();
    for (const member of list) {
      const name = nameOf(member);
      const isStatic = has(member, ts.SyntaxKind.StaticKeyword);
      if (ts.isConstructorDeclaration(member)) entry.hasConstructor = true;
      else if (ts.isPropertyDeclaration(member) || ts.isPropertySignature(member)) {
        entry.properties.set(name, { readonly: has(member, ts.SyntaxKind.ReadonlyKeyword), static: isStatic });
      } else if (ts.isGetAccessorDeclaration(member)) {
        if (!entry.properties.has(name)) entry.properties.set(name, { readonly: true, static: isStatic });
      } else if (ts.isSetAccessorDeclaration(member)) setters.add(name);
      else if (ts.isMethodDeclaration(member) || ts.isMethodSignature(member)) {
        // Several signatures with the same name (overloads) merge into one: the union of the
        // options keys
        const method = entry.methods.get(name) || { static: isStatic, options: [] };
        const last = member.parameters[member.parameters.length - 1];
        if (last && last.type && ts.isTypeLiteralNode(last.type)) {
          for (const key of keysOf(last.type.members)) if (!method.options.includes(key)) method.options.push(key);
        } else if (last && last.type && ts.isTypeReferenceNode(last.type) && /options/i.test(nameOf(last) || '')) {
          pending.push([method, last.type.typeName.getText()]);
        }
        entry.methods.set(name, method);
      }
    }
    for (const name of setters) if (entry.properties.has(name)) entry.properties.get(name).readonly = false;
  }

  function readClass(node, file) {
    const heritage = (node.heritageClauses || []).find((h) => h.token === ts.SyntaxKind.ExtendsKeyword);
    const entry = { name: nameOf(node), file: path.basename(file),
                    super: heritage ? heritage.types[0].expression.getText() : null,
                    properties: new Map(), methods: new Map(), hasConstructor: false };
    readMembers(node.members, entry);
    classes.set(entry.name, entry);
  }
}
