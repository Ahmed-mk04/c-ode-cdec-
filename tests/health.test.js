import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getHealth } from "../backend/src/controllers/healthController.js";

describe("health controller", () => {
  it("returns status ok with a timestamp", () => {
    const payload = {};
    const res = {
      status: () => res,
      json: (data) => {
        Object.assign(payload, data);
      },
    };

    getHealth({ originalUrl: "/api/health" }, res);

    assert.equal(payload.status, "ok");
    assert.ok(payload.timestamp, "timestamp should be present");
    assert.equal(typeof payload.timestamp, "string");
  });
});
