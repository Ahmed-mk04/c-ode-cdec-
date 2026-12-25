import { describeType, TYPES } from './valueTypes.js';

// Template availability is not execution support: the judge owns that decision.
const entries = [
  ['c', 'C', 'int', 'const char *', 'bool'],
  ['cpp', 'C++', 'int', 'std::string', 'bool'],
  ['python', 'Python 3', 'int', 'str', 'bool'],
  ['java', 'Java', 'int', 'String', 'boolean'],
  ['javascript', 'JavaScript', 'number', 'string', 'boolean'],
  ['typescript', 'TypeScript', 'number', 'string', 'boolean'],
  ['csharp', 'C#', 'int', 'string', 'bool'],
  ['go', 'Go', 'int', 'string', 'bool'],
  ['rust', 'Rust', 'i64', 'String', 'bool'],
  ['kotlin', 'Kotlin', 'Long', 'String', 'Boolean'],
  ['swift', 'Swift', 'Int', 'String', 'Bool'],
  ['ruby', 'Ruby', null, null, null],
  ['php', 'PHP', 'int', 'string', 'bool'],
  ['dart', 'Dart', 'int', 'String', 'bool'],
  ['scala', 'Scala', 'Long', 'String', 'Boolean'],
  ['racket', 'Racket', null, null, null],
  ['erlang', 'Erlang', null, null, null],
  ['elixir', 'Elixir', null, null, null],
  ['haskell', 'Haskell', 'Integer', 'String', 'Bool'],
  ['ocaml', 'OCaml', 'int', 'string', 'bool'],
];

export { TYPES };
// Decimal type of each language, then how it writes "a list of T".
const collections = {
  c: ['double', null], cpp: ['double', (t) => `std::vector<${t}>`], python: ['float', (t) => `list[${t}]`],
  java: ['double', (t) => `${t}[]`], javascript: ['number', (t) => `${t}[]`], typescript: ['number', (t) => `${t}[]`],
  csharp: ['double', (t) => `${t}[]`], go: ['float64', (t) => `[]${t}`], rust: ['f64', (t) => `Vec<${t}>`],
  kotlin: ['Double', (t) => `List<${t}>`], swift: ['Double', (t) => `[${t}]`], php: ['float', () => 'array'],
  dart: ['double', (t) => `List<${t}>`], scala: ['Double', (t) => `List[${t}]`], haskell: ['Double', (t) => `[${t}]`],
  ocaml: ['float', (t) => `${t} list`],
};
function typeName(lang, type) {
  if (lang.types[type] !== undefined) return lang.types[type];
  const [decimal, list] = collections[lang.id] ?? [null, null];
  const { depth, scalar } = describeType(type);
  let name = scalar === 'number' ? decimal : lang.types[scalar];
  for (let level = 0; list && level < depth; level += 1) name = list(name);
  return name;
}

// C has no list type: every array travels with its size, as in most C judges.
const cScalars = { integer: 'int', number: 'double', string: 'char *', boolean: 'bool' };
const cArray = ({ scalar, depth }) => `${cScalars[scalar]}${scalar === 'string' ? '' : ' '}${'*'.repeat(depth)}`;
export function cSignature(definition) {
  const parameters = definition.parameters.flatMap(({ name, type }) => {
    const shape = describeType(type);
    if (!shape.depth) return [`${shape.scalar === 'string' ? 'const char *' : cScalars[shape.scalar]} ${name}`];
    return [`${cArray(shape)}${name}`, `int ${name}Size`, ...(shape.depth > 1 ? [`int *${name}ColSize`] : [])];
  });
  const result = describeType(definition.returnType);
  if (result.depth) parameters.push('int *returnSize', ...(result.depth > 1 ? ['int **returnColumnSizes'] : []));
  const names = parameters.map((item) => item.match(/(\w+)$/)[1]);
  if (new Set(names).size !== names.length) throw new Error('A C parameter name conflicts with a generated size name.');
  const type = result.depth ? cArray(result) : `${result.scalar === 'string' ? 'const char *' : cScalars[result.scalar]} `;
  return `${type}${definition.name}(${parameters.join(', ') || 'void'})`;
}
function cNotes(definition) {
  const notes = definition.parameters.filter(({ type }) => describeType(type).depth).map(({ name, type }) =>
    `// ${name}Size is the number of items in ${name}${describeType(type).depth > 1 ? `, ${name}ColSize[i] the length of row i` : ''}.`);
  const { depth } = describeType(definition.returnType);
  if (depth) notes.push(`// Store the number of returned items in *returnSize${depth > 1 ? ' and each row length in *returnColumnSizes' : ''}; use malloc.`);
  return notes.length ? `${notes.join('\n')}\n` : '';
}
export function cppSignature(definition) {
  const lang = LANGUAGES.find((item) => item.id === 'cpp');
  const parameters = definition.parameters.map(({ name, type }) =>
    `${typeName(lang, type)}${describeType(type).depth ? '&' : ''} ${name}`);
  return `${typeName(lang, definition.returnType)} ${definition.name}(${parameters.join(', ')})`;
}
export const LANGUAGES = entries.map(([id, label, integer, string, boolean]) => ({
  id, label, types: { integer, string, boolean }, templateAvailable: true,
  executionSupported: false, enabled: false, compilerVersion: null,
  executionLimits: null, defaultLanguage: false,
}));
const keywords = new Set(('abstract after alias and as assert associatedtype async auto await begin bool boolean break byte case catch chan char class cond const continue convenience crate data debugger decimal defer def default del delegate delete deriving do double dyn elif else end enum except export extends extern false fallthrough final finally fileprivate fixed float fn for foreach from fun func function global go goto if implements impl import in inline inout instance instanceof int interface internal is lambda let lock long map match mod module move mut namespace native new nil nonlocal not null object of open operator or out override package params pass private protected pub public qualified query raise range readonly receive rec ref register restrict return sbyte sealed select self short signed sizeof static string struct subscript super switch synchronized then this throw throws trait transient true try type typedef typeof uint ulong unchecked union unsafe unsigned ushort use using val var virtual void volatile weak when where while with yield').split(' '));
export function validIdentifier(value) {
  return typeof value === 'string' && /^[a-z][a-zA-Z0-9_]*$/.test(value) && !keywords.has(value);
}
export function generateStarter(definition, languageId) {
  const lang = LANGUAGES.find((item) => item.id === languageId);
  if (!lang) throw new Error('Unknown language.');
  if (!definition || !validIdentifier(definition.name)) throw new Error('Use a portable function identifier starting with a lowercase letter.');
  if (!Array.isArray(definition.parameters) || !definition.parameters.every((p) => validIdentifier(p?.name)) || new Set(definition.parameters.map((p) => p.name)).size !== definition.parameters.length) throw new Error('Parameter names must be unique portable identifiers.');
  const types = [...definition.parameters.map((p) => p.type), definition.returnType];
  if (types.some((type) => !TYPES.includes(type))) throw new Error(`Unsupported type mapping for ${lang.label}. Supported types: ${TYPES.join(', ')}.`);
  const p = definition.parameters;
  const n = definition.name;
  const t = (type) => typeName(lang, type);
  const hasLists = types.some((type) => describeType(type).depth);
  const typed = (joiner = ' ') => p.map((item) => `${t(item.type)}${joiner}${item.name}`).join(', ');
  const after = () => p.map((item) => `${item.name}: ${t(item.type)}`).join(', ');
  const names = p.map((item) => item.name).join(', ');
  const r = t(definition.returnType);
  switch (languageId) {
    case 'c': return `#include <stdbool.h>\n${hasLists ? '#include <stdlib.h>\n' : ''}\n${cNotes(definition)}${cSignature(definition)} {\n    // TODO: implement\n}\n`;
    case 'cpp': return `#include <string>\n${hasLists ? '#include <vector>\n' : ''}\n${cppSignature(definition)} {\n    // TODO: implement\n}\n`;
    case 'python': return `def ${n}(${after()}) -> ${r}:\n    # TODO: implement\n    pass\n`;
    case 'java': return `class Solution {\n    public ${r} ${n}(${typed()}) {\n        // TODO: implement\n        throw new UnsupportedOperationException();\n    }\n}\n`;
    case 'javascript': return `function ${n}(${names}) {\n    // TODO: implement\n}\n`;
    case 'typescript': return `function ${n}(${after()}): ${r} {\n    // TODO: implement\n    throw new Error("Not implemented");\n}\n`;
    case 'csharp': return `public class Solution {\n    public ${r} ${n}(${typed()}) {\n        // TODO: implement\n        throw new System.NotImplementedException();\n    }\n}\n`;
    case 'go': return `package solution\n\nfunc ${n}(${p.map((item) => `${item.name} ${t(item.type)}`).join(', ')}) ${r} {\n    // TODO: implement\n    panic("not implemented")\n}\n`;
    case 'rust': return `fn ${n}(${after()}) -> ${r} {\n    todo!()\n}\n`;
    case 'kotlin': return `fun ${n}(${after()}): ${r} {\n    TODO("implement")\n}\n`;
    case 'swift': return `func ${n}(${p.map((item) => `_ ${item.name}: ${t(item.type)}`).join(', ')}) -> ${r} {\n    fatalError("Not implemented")\n}\n`;
    case 'ruby': return `def ${n}(${names})\n  # TODO: implement\n  raise NotImplementedError\nend\n`;
    case 'php': return `<?php\nfunction ${n}(${p.map((item) => `${t(item.type)} $${item.name}`).join(', ')}): ${r} {\n    throw new Exception("Not implemented");\n}\n`;
    case 'dart': return `${r} ${n}(${typed()}) {\n  throw UnimplementedError();\n}\n`;
    case 'scala': return `object Solution {\n  def ${n}(${after()}): ${r} = ???\n}\n`;
    case 'racket': return `#lang racket\n(define (${n}${names ? ` ${p.map((item) => item.name).join(' ')}` : ''})\n  (error "not implemented"))\n`;
    case 'erlang': return `-module(solution).\n-export([${n}/${p.length}]).\n${n}(${p.map((item) => `_${item.name}`).join(', ')}) ->\n    erlang:error(not_implemented).\n`;
    case 'elixir': return `defmodule Solution do\n  def ${n}(${names}) do\n    raise "not implemented"\n  end\nend\n`;
    case 'haskell': return `${n} :: ${[...p.map((item) => t(item.type)), r].join(' -> ')}\n${n}${names ? ` ${p.map((item) => item.name).join(' ')}` : ''} = error "not implemented"\n`;
    case 'ocaml': return `let ${n}${names ? ` ${p.map((item) => `(${item.name}: ${t(item.type)})`).join(' ')}` : ' ()'} : ${r} =\n  failwith "not implemented"\n`;
    default: throw new Error('Template unavailable.');
  }
}
