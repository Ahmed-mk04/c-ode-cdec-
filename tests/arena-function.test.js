import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { convertSample, functionDefinition, functionTemplates } from "../frontend/src/features/arena-editor/functionTemplates.js";
import { loadDraft, saveDraft } from "../frontend/src/features/arena-editor/drafts.js";

describe("Arena function scaffolds", () => {
  it("generates the missing-log signature and an incomplete body", () => {
    const definition = functionDefinition("missing-log");
    const templates = functionTemplates(definition.name, definition.parameters);
    assert.equal(templates.python.signature, "def findMissing(n: int, ids: list[int]) -> int:");
    for (const template of Object.values(templates)) {
      assert.match(template.body, /Write your solution here/);
      assert.doesNotMatch(template.body, /\breturn\b/);
      assert.doesNotMatch(template.signature, /stdin|scanf|main\(/);
    }
  });
  it("transforms samples into named function arguments", () => {
    assert.equal(convertSample("missing-log", { input: "5\n3 1 5 2", output: "4" }).input, "n = 5, ids = [3,1,5,2]");
    assert.equal(convertSample("night-shift", { input: "5 12 24 30", output: "12" }).input, "n = 4, times = [5,12,24,30]");
    assert.equal(convertSample("archive-count", { input: "", output: "4320" }).input, "No arguments");
  });
  it("preserves legacy drafts while saving independent function bodies", () => {
    const previous = globalThis.localStorage;
    const map = new Map([["code-arena:v1:missing-log:python", JSON.stringify({ code: "legacy program" })]]);
    globalThis.localStorage = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
    try {
      const fallback = functionTemplates("findMissing", functionDefinition("missing-log").parameters).python;
      const draft = loadDraft("missing-log", "python", fallback);
      assert.equal(draft.legacyCode, "legacy program");
      assert.equal(draft.code, `${fallback.signature}\n${fallback.body}`);
      const code = `${fallback.signature}\n    return 1\n\n# helper`;
      assert.equal(saveDraft({ ...draft, code }), true);
      assert.equal(loadDraft("missing-log", "python", fallback).code, code);
      assert.equal(JSON.parse(map.get("code-arena:v1:missing-log:python")).code, "legacy program");
    } finally { if (previous === undefined) delete globalThis.localStorage; else globalThis.localStorage = previous; }
  });
  it("preserves previous body and helper drafts during unified editor migration", () => {
    const previous = globalThis.localStorage;
    const old = JSON.stringify({ code: "    return 7", helper: "def helper():\n    return 2" });
    const map = new Map([["code-arena:function:v2:missing-log:python", old]]);
    globalThis.localStorage = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
    try {
      const fallback = functionTemplates("findMissing", functionDefinition("missing-log").parameters).python;
      const draft = loadDraft("missing-log", "python", fallback);
      assert.ok(draft.code.startsWith(`${fallback.signature}\n    return 7`));
      assert.ok(draft.code.includes("def helper():"));
      assert.equal(map.get("code-arena:function:v2:missing-log:python"), old);
    } finally { if (previous === undefined) delete globalThis.localStorage; else globalThis.localStorage = previous; }
  });
});
