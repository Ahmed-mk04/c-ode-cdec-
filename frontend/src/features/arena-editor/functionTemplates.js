// Arena-only scaffolds for the three existing editor languages. Arrays are not
// yet supported by the Phase 01 scalar-only language registry.
export function functionTemplates(name, parameters) {
  const python = parameters.map(({ name: param, type }) => `${param}: ${type === "integer[]" ? "list[int]" : "int"}`).join(", ");
  const c = parameters.map(({ name: param, type }) => type === "integer[]" ? `const int ${param}[]` : `int ${param}`).join(", ") || "void";
  const cpp = parameters.map(({ name: param, type }) => type === "integer[]" ? `const std::vector<int>& ${param}` : `int ${param}`).join(", ");
  return {
    python: { signature: `def ${name}(${python}) -> int:`, body: "    # Write your solution here\n    pass", footer: "", helper: "" },
    c: { signature: `int ${name}(${c}) {`, body: "    /* Write your solution here */", footer: "}", helper: "" },
    cpp: { signature: `int ${name}(${cpp}) {`, body: "    // Write your solution here", footer: "}", helper: "#include <vector>\n" },
  };
}

export function functionDefinition(id) {
  if (id === "archive-count") return { name: "countArchive", parameters: [] };
  if (id === "night-shift") return { name: "longestGap", parameters: [{ name: "n", type: "integer" }, { name: "times", type: "integer[]" }] };
  return {
    name: id === "missing-log" ? "findMissing" : "solveCase",
    parameters: [
      { name: "n", type: "integer" },
      { name: id === "missing-log" ? "ids" : "values", type: "integer[]" },
    ],
  };
}

export function convertSample(id, sample) {
  const tokens = String(sample.input ?? "").trim().split(/\s+/).filter(Boolean).map(Number);
  let args;
  if (id === "archive-count") args = {};
  else if (id === "night-shift") args = { n: tokens.length, times: tokens };
  else args = { n: tokens[0], [id === "missing-log" ? "ids" : "values"]: tokens.slice(1) };
  return {
    ...sample,
    input: Object.entries(args).map(([name, value]) => `${name} = ${JSON.stringify(value)}`).join(", ") || "No arguments",
    output: String(sample.output ?? ""),
  };
}
