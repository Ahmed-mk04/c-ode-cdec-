// Frontend-only execution simulator for the Arena preview.
//
// Everything here is deterministic mock data. It never runs contestant code.
// The UI only consumes the structured results, so a secure execution API can
// replace these functions without changing the Arena components.

export const verdictLabels = {
  accepted: "Accepted",
  "wrong-answer": "Wrong Answer",
  "compilation-error": "Compilation Error",
  "runtime-error": "Runtime Error",
  "time-limit-exceeded": "Time Limit Exceeded",
  "memory-limit-exceeded": "Memory Limit Exceeded",
};

const hiddenTestCount = 5;
const placeholder = /\bTODO\b|Write your solution here/i;
const outputCall = /print\s*\(|printf\s*\(|std::cout\s*<<|(?<![:\w])cout\s*<</;

const faults = [
  {
    verdict: "time-limit-exceeded",
    message: "Time limit exceeded: process killed after 2.00 s.",
    pattern: /\bwhile\s*\(\s*(?:true|1)\s*\)|\bfor\s*\(\s*;\s*;\s*\)|\bwhile\s+True\b/,
  },
  {
    verdict: "memory-limit-exceeded",
    message: "Memory limit exceeded: allocation above the 256 MB limit.",
    pattern: /\b(?:malloc|calloc|realloc)\s*\(\s*\d{8,}|\bnew\s+\w+\s*\[\s*\d{8,}\s*\]|\[\s*\d{8,}\s*\]/,
  },
  {
    verdict: "runtime-error",
    message: "Runtime error: process terminated with a non-zero exit status.",
    pattern: /\bthrow\s+|\braise\s+\w+|\babort\s*\(\s*\)|\bexit\s*\(\s*1\s*\)/,
  },
];

export function solutionCommand(language) {
  return language === "python" ? "python3 solution.py" : "./solution";
}

function fingerprint(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
}

function metrics(code, verdict) {
  if (verdict === "time-limit-exceeded") return { duration: 2, memory: 18 };
  if (verdict === "memory-limit-exceeded") return { duration: 0.84, memory: 256 };
  const hash = fingerprint(code);
  return { duration: 0.02 + (hash % 80) / 1000, memory: 4 + (hash % 12) };
}

function stripNonCode(code) {
  return code
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
}

// Compilation is simulated by a bracket balance check for C and C++.
function compilationFault(code, language) {
  if (language === "python") return null;
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const character of stripNonCode(code)) {
    if ("([{".includes(character)) stack.push(character);
    else if (pairs[character]) {
      if (stack.pop() !== pairs[character]) {
        return "error: unexpected closing bracket before end of input";
      }
    }
  }
  return stack.length > 0 ? "error: expected a closing bracket before end of input" : null;
}

function executionFault(code) {
  return faults.find(({ pattern }) => pattern.test(code)) ?? null;
}

function isComplete(code) {
  return outputCall.test(code) && !placeholder.test(code);
}

const normalize = (value) => (value ?? "").replace(/\r\n/g, "\n").trim();

function sampleOutput(problem, stdin) {
  const input = normalize(stdin);
  const samples = [...(problem.examples ?? []), ...(problem.publicTests ?? [])];
  return samples.find((sample) => normalize(sample.input) === input)?.output ?? "";
}

function failResult(mode, verdict, message, code) {
  return {
    mode,
    verdict,
    stdout: "",
    stderr: message,
    tests: [],
    ...metrics(code, verdict),
  };
}

function stripPythonNoise(code) {
  // Remove comments and string literals so input() calls in prose are not counted.
  return code
    .replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, '""')
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""')
    .replace(/#.*$/gm, "");
}

function inputRequestCount(code, language, problem) {
  if (language === "python") {
    const source = stripPythonNoise(code);
    const calls = source.match(/(?<![\w.])input\s*\(/g)?.length ?? 0;
    const lineReads = source.match(/\.readline\s*\(/g)?.length ?? 0;
    return calls + lineReads;
  }
  if (!/\b(?:scanf|getline|fgets|getchar|read)\s*\(|\b(?:std::)?cin\s*>>/.test(code)) return 0;
  const sample = problem.publicTests?.[0]?.input ?? problem.examples?.[0]?.input ?? "";
  return Math.max(1, normalize(sample).split("\n").length);
}

// Interactive execution is modelled as a small session state machine so the
// terminal never owns execution details. A real service can implement the same
// start()/send() contract (resolving each step against an execution endpoint).
export function createInteractiveSession({ problem, language, code }) {
  const compileError = compilationFault(code, language);
  const fault = compileError
    ? { verdict: "compilation-error", message: compileError }
    : executionFault(code);
  const required = fault ? 0 : inputRequestCount(code, language, problem);
  const sessionMetrics = metrics(code, fault?.verdict ?? "finished");
  const lines = [];

  function finish() {
    const events = [];
    if (fault) {
      events.push({ type: "stderr", text: fault.message });
      events.push({
        type: "exit",
        code: fault.verdict === "runtime-error" ? 1 : null,
        ...sessionMetrics,
      });
      return { state: "finished", events };
    }
    const stdout = isComplete(code) ? sampleOutput(problem, lines.join("\n")) : "";
    if (stdout) events.push({ type: "stdout", text: stdout });
    events.push({ type: "exit", code: 0, ...sessionMetrics });
    return { state: "finished", events };
  }

  return {
    start() {
      return required > 0 ? { state: "waiting", events: [] } : finish();
    },
    send(line) {
      lines.push(line ?? "");
      return lines.length < required ? { state: "waiting", events: [] } : finish();
    },
  };
}

export function runPublicTests({ problem, language, code }) {
  const compileError = compilationFault(code, language);
  if (compileError) return failResult("public", "compilation-error", compileError, code);
  const fault = executionFault(code);
  if (fault) return failResult("public", fault.verdict, fault.message, code);
  const complete = isComplete(code);
  const tests = problem.publicTests.map((test, index) => ({
    name: `Public test ${index + 1}`,
    input: test.input,
    expected: test.output,
    output: complete ? test.output : "",
    passed: complete,
  }));
  return {
    mode: "public",
    verdict: "finished",
    stdout: "",
    stderr: "",
    tests,
    ...metrics(code, "finished"),
  };
}

export function submitSolution({ problem, language, code }) {
  const compileError = compilationFault(code, language);
  const fault = compileError
    ? { verdict: "compilation-error", message: compileError }
    : executionFault(code);
  const complete = isComplete(code);
  const passedPublic = complete && !fault;
  const publicTests = problem.publicTests.map((test, index) => ({
    name: `Public test ${index + 1}`,
    hidden: false,
    passed: passedPublic,
  }));
  const hiddenTests = Array.from({ length: hiddenTestCount }, (_, index) => ({
    name: `Hidden test ${index + 1}`,
    hidden: true,
    passed: complete && !fault,
  }));
  const verdict = fault?.verdict ?? (complete ? "accepted" : "wrong-answer");
  return {
    verdict,
    stderr: fault?.message ?? "",
    publicTests,
    hiddenTests,
    passed: [...publicTests, ...hiddenTests].filter((test) => test.passed).length,
    total: publicTests.length + hiddenTests.length,
    ...metrics(code, verdict),
  };
}
