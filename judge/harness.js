// Turns "call solve(arg1, arg2)" into a small program per language. The
// contestant file is compiled on its own, so error line numbers stay correct.
import { cSignature, cppSignature } from '../frontend/src/features/admin/challenges/languages.js';
import { describeType } from '../frontend/src/features/admin/challenges/valueTypes.js';

export const JUDGE_LANGUAGES = ['python', 'c', 'cpp'];
const INT_MAX = 2147483647;

// C and C++ read a length-prefixed text form; no JSON parser is needed there.
function encode(value, { depth, scalar }) {
  if (depth) return `${value.length}\n${value.map((item) => encode(item, { depth: depth - 1, scalar })).join('')}`;
  if (scalar === 'string') return `${Buffer.byteLength(value)}\n${value}\n`;
  if (scalar === 'boolean') return `${value ? 1 : 0}\n`;
  if (scalar === 'integer' && Math.abs(value) > INT_MAX) throw new Error(`Test value ${value} does not fit a C int.`);
  return `${value}\n`;
}

const pythonHarness = (name) => `import importlib.util, json, sys, traceback
source, target = sys.argv[1], sys.argv[2]
with open(source, encoding="utf-8") as handle:
    arguments = json.load(handle)
sys.argv = ["solution.py"]
try:
    spec = importlib.util.spec_from_file_location("solution", "solution.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    answer = getattr(module, ${JSON.stringify(name)})(*arguments)
except SystemExit:
    print("Your program called exit() before returning an answer.", file=sys.stderr)
    sys.exit(1)
except BaseException as error:
    trace = error.__traceback__
    while trace and trace.tb_frame.f_code.co_filename != "solution.py":
        trace = trace.tb_next
    traceback.print_exception(type(error), error, trace)
    sys.exit(1)
sys.stdout.flush()
try:
    text = json.dumps(answer, allow_nan=False)
except (TypeError, ValueError) as error:
    print("The returned value cannot be read as an answer: " + str(error), file=sys.stderr)
    sys.exit(1)
with open(target, "w", encoding="utf-8") as handle:
    handle.write(text)
`;

const cPrelude = `#include <math.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static FILE *in, *out;
static void *room(size_t count, size_t size) { void *p = calloc(count ? count : 1, size); if (!p) exit(97); return p; }
static int read_integer(void) { int v = 0; if (fscanf(in, "%d", &v) != 1) exit(97); return v; }
static double read_number(void) { double v = 0; if (fscanf(in, "%lf", &v) != 1) exit(97); return v; }
static bool read_boolean(void) { return read_integer() != 0; }
static char *read_string(void) {
  int size = read_integer(); fgetc(in);
  char *text = (char *)room((size_t)size + 1, 1);
  if (size && fread(text, 1, (size_t)size, in) != (size_t)size) exit(97);
  return text;
}
static void write_integer(int v) { fprintf(out, "%d", v); }
static void write_number(double v) { if (isfinite(v)) fprintf(out, "%.17g", v); else fputs("null", out); }
static void write_boolean(bool v) { fputs(v ? "true" : "false", out); }
static void write_bytes(const char *text, size_t size) {
  fputc('"', out);
  for (size_t i = 0; i < size; i++) {
    unsigned char c = (unsigned char)text[i];
    if (c == '"' || c == '\\\\') { fputc('\\\\', out); fputc(c, out); }
    else if (c < 32) fprintf(out, "\\\\u%04x", c);
    else fputc(c, out);
  }
  fputc('"', out);
}
static void write_string(const char *text) { if (text) write_bytes(text, strlen(text)); else fputs("null", out); }
`;

const cTypes = { integer: 'int', number: 'double', boolean: 'bool', string: 'char *' };
function cHarness(definition) {
  const lines = [];
  const call = [];
  definition.parameters.forEach(({ type }, index) => {
    const { depth, scalar } = describeType(type);
    const base = cTypes[scalar];
    const name = `a${index}`;
    if (!depth) lines.push(`${base} ${name} = read_${scalar}();`);
    else if (depth === 1) lines.push(`int ${name}_n = read_integer(); ${base} *${name} = (${base} *)room(${name}_n, sizeof *${name});`,
      `for (int i = 0; i < ${name}_n; i++) ${name}[i] = read_${scalar}();`);
    else lines.push(`int ${name}_n = read_integer(); ${base} **${name} = (${base} **)room(${name}_n, sizeof *${name}); int *${name}_c = (int *)room(${name}_n, sizeof(int));`,
      `for (int i = 0; i < ${name}_n; i++) { ${name}_c[i] = read_integer(); ${name}[i] = (${base} *)room(${name}_c[i], sizeof **${name}); for (int j = 0; j < ${name}_c[i]; j++) ${name}[i][j] = read_${scalar}(); }`);
    call.push(name, ...(depth ? [`${name}_n`] : []), ...(depth > 1 ? [`${name}_c`] : []));
  });
  const { depth, scalar } = describeType(definition.returnType);
  const base = depth || scalar !== 'string' ? cTypes[scalar] : 'const char *';
  if (depth) { lines.push('int size = 0;'); call.push('&size'); }
  if (depth > 1) { lines.push('int *columns = NULL;'); call.push('&columns'); }
  lines.push(`${base} ${'*'.repeat(depth)}answer = ${definition.name}(${call.join(', ')});`, 'fflush(stdout);', 'out = fopen(argv[2], "wb"); if (!out) return 97;');
  const items = (target, count, index, body) => `fputc('[', out); for (int ${index} = 0; ${index} < ${count}; ${index}++) { if (${index}) fputc(',', out); ${body(`${target}[${index}]`)} } fputc(']', out);`;
  const write = (value) => `write_${scalar}(${value});`;
  if (!depth) lines.push(write('answer'));
  else lines.push(`if (size < 0 || (size > 0 && (!answer${depth > 1 ? ' || !columns' : ''}))) fputs("null", out); else { ${
    depth === 1 ? items('answer', 'size', 'i', write) : items('answer', 'size', 'i', (row) => items(row, 'columns[i]', 'j', write))} }`);
  return `${cPrelude}\n${cSignature(definition)};\n\nint main(int argc, char **argv) {\n  if (argc < 3 || !(in = fopen(argv[1], "rb"))) return 97;\n  ${lines.join('\n  ')}\n  return fclose(out) ? 97 : 0;\n}\n`;
}

const cppHelpers = `#include <string>
#include <vector>
static void read_value(int &v) { v = read_integer(); }
static void read_value(double &v) { v = read_number(); }
static void read_value(bool &v) { v = read_boolean(); }
static void read_value(std::string &v) {
  int size = read_integer(); fgetc(in); v.resize((size_t)size);
  if (size && fread(&v[0], 1, (size_t)size, in) != (size_t)size) exit(97);
}
template <class T> static void read_value(std::vector<T> &v) {
  int size = read_integer(); v.clear();
  for (int i = 0; i < size; i++) { T item; read_value(item); v.push_back(item); }
}
static void write_value(int v) { write_integer(v); }
static void write_value(double v) { write_number(v); }
static void write_value(bool v) { write_boolean(v); }
static void write_value(const std::string &v) { write_bytes(v.data(), v.size()); }
template <class T> static void write_value(const std::vector<T> &v) {
  fputc('[', out);
  for (size_t i = 0; i < v.size(); i++) { if (i) fputc(',', out); T item = v[i]; write_value(item); }
  fputc(']', out);
}
`;
function cppHarness(definition) {
  const types = definition.parameters.map(({ type }) => {
    const { depth, scalar } = describeType(type);
    const base = { integer: 'int', number: 'double', boolean: 'bool', string: 'std::string' }[scalar];
    return `${'std::vector<'.repeat(depth)}${base}${'>'.repeat(depth)}`;
  });
  return `${cPrelude}${cppHelpers}\n${cppSignature(definition)};\n\nint main(int argc, char **argv) {
  if (argc < 3 || !(in = fopen(argv[1], "rb"))) return 97;
  ${types.map((type, index) => `${type} a${index}; read_value(a${index});`).join('\n  ')}
  auto answer = ${definition.name}(${types.map((_, index) => `a${index}`).join(', ')});
  fflush(stdout); out = fopen(argv[2], "wb"); if (!out) return 97;
  write_value(answer);
  return fclose(out) ? 97 : 0;
}
`;
}

export function buildProgram({ definition, language, code, tests }) {
  const shapes = definition.parameters.map(({ type }) => describeType(type));
  if (language === 'python') return {
    files: { 'solution.py': code, 'harness.py': pythonHarness(definition.name) },
    compile: [['python3', '-I', '-c', 'import sys, traceback\ntry:\n    compile(open("solution.py", encoding="utf-8").read(), "solution.py", "exec")\nexcept (SyntaxError, ValueError) as error:\n    traceback.print_exception(type(error), error, None)\n    sys.exit(1)']],
    run: ['python3', '-I', 'harness.py'],
    tests: tests.map(({ args }) => JSON.stringify(args)),
  };
  const compiled = { c: ['gcc', '-std=gnu17', 'c', cHarness], cpp: ['g++', '-std=gnu++17', 'cpp', cppHarness] }[language];
  if (!compiled) throw new Error(`Unsupported judge language: ${language}`);
  const [compiler, standard, extension, harness] = compiled;
  const flags = [standard, '-O2', '-w'];
  return {
    files: { [`solution.${extension}`]: code, [`harness.${extension}`]: harness(definition) },
    // Contestant file first: its mistakes are reported before any link error.
    compile: [[compiler, ...flags, '-c', `solution.${extension}`, '-o', 'solution.o'],
      [compiler, ...flags, `harness.${extension}`, 'solution.o', '-o', 'solution', '-lm']],
    run: ['./solution'],
    tests: tests.map(({ args }) => args.map((value, index) => encode(value, shapes[index])).join('')),
  };
}
