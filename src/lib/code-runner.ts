export interface CodeTestCase {
  id: number;
  arr: readonly number[];
  target: number;
  expected: number;
}

export interface CodeTestCaseResult {
  id: number;
  arr: readonly number[];
  target: number;
  expected: number;
  actual: string;
  passed: boolean;
}

export interface CodeRunOutcome {
  ok: boolean;
  timedOut?: boolean;
  error?: string;
  results: CodeTestCaseResult[];
  passedCount: number;
  totalCount: number;
}

export const SECTION_F_TEST_CASES: readonly CodeTestCase[] = [
  {
    id: 1,
    arr: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    expected: 5,
  },
  {
    id: 2,
    arr: [2, 5, 9, 14, 18, 21, 27],
    target: 2,
    expected: 0,
  },
  {
    id: 3,
    arr: [2, 5, 9, 14, 18, 21, 27],
    target: 27,
    expected: 6,
  },
  {
    id: 4,
    arr: [1, 4, 7, 10, 13],
    target: 6,
    expected: -1,
  },
  {
    id: 5,
    arr: [],
    target: 9,
    expected: -1,
  },
  {
    id: 6,
    arr: [8],
    target: 8,
    expected: 0,
  },
] as const;

export const CODE_LAB_STARTER = `function binarySearch(arr, target) {
  // Return the 0-based index of target, or -1 if not found
  
}`;

const EXECUTION_TIMEOUT_MS = 1000;

const WORKER_SOURCE = `
"use strict";
var BLOCKED_WORKER_APIS = [
  "fetch",
  "XMLHttpRequest",
  "importScripts",
  "WebSocket",
  "EventSource"
];
for (var i = 0; i < BLOCKED_WORKER_APIS.length; i++) {
  var apiName = BLOCKED_WORKER_APIS[i];
  try {
    Object.defineProperty(self, apiName, {
      value: undefined,
      writable: false,
      configurable: false
    });
  } catch (e) {
    try {
      self[apiName] = undefined;
    } catch (ignored) {}
  }
}

self.onmessage = function (event) {
  var payload = event.data || {};
  var code = String(payload.code || "");
  var cases = Array.isArray(payload.cases) ? payload.cases : [];

  try {
    var factory = new Function(
      "fetch",
      "XMLHttpRequest",
      "importScripts",
      "WebSocket",
      "EventSource",
      code + "\\n; return typeof binarySearch === 'function' ? binarySearch : null;"
    );
    var fn = factory(undefined, undefined, undefined, undefined, undefined);
    if (typeof fn !== "function") {
      self.postMessage({
        ok: false,
        error: "Please define a function named binarySearch(arr, target)."
      });
      return;
    }

    var results = cases.map(function (tc) {
      var inputCopy = tc.arr.slice();
      var actualVal = fn(inputCopy, tc.target);
      var formatted;
      if (actualVal === undefined) {
        formatted = "undefined";
      } else if (typeof actualVal === "number") {
        formatted = Object.is(actualVal, -0) ? "0" : String(actualVal);
      } else {
        try {
          formatted = JSON.stringify(actualVal);
        } catch (e) {
          formatted = String(actualVal);
        }
      }
      return {
        id: tc.id,
        arr: tc.arr,
        target: tc.target,
        expected: tc.expected,
        actual: formatted,
        passed: actualVal === tc.expected
      };
    });

    self.postMessage({ ok: true, results: results });
  } catch (err) {
    self.postMessage({
      ok: false,
      error: err && err.message ? String(err.message) : String(err)
    });
  }
};
`;

/**
 * Executes user-supplied JavaScript strictly client-side inside an isolated
 * Blob Web Worker with shadowed/disabled network and import APIs (`fetch`,
 * `XMLHttpRequest`, `importScripts`, `WebSocket`, `EventSource`) and a hard
 * 1000ms termination timeout. Never executes user code on the server.
 */
export function runBinarySearchTests(code: string): Promise<CodeRunOutcome> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return Promise.resolve({
      ok: false,
      error: "Browser Web Workers are unavailable in this environment.",
      results: [],
      passedCount: 0,
      totalCount: SECTION_F_TEST_CASES.length,
    });
  }

  return new Promise((resolve) => {
    const blob = new Blob([WORKER_SOURCE], { type: "application/javascript" });
    const workerUrl = URL.createObjectURL(blob);
    const worker = new Worker(workerUrl);

    let settled = false;

    const cleanup = () => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        timedOut: true,
        error:
          "Timed out (possible infinite loop — check your low/high boundary updates)",
        results: [],
        passedCount: 0,
        totalCount: SECTION_F_TEST_CASES.length,
      });
    }, EXECUTION_TIMEOUT_MS);

    worker.onmessage = (event: MessageEvent<{
      ok: boolean;
      results?: CodeTestCaseResult[];
      error?: string;
    }>) => {
      if (settled) return;
      settled = true;
      cleanup();

      const msg = event.data;
      if (!msg?.ok || !Array.isArray(msg.results)) {
        resolve({
          ok: false,
          error: msg?.error ?? "Execution failed.",
          results: [],
          passedCount: 0,
          totalCount: SECTION_F_TEST_CASES.length,
        });
        return;
      }

      const passedCount = msg.results.filter((r) => r.passed).length;
      resolve({
        ok: true,
        results: msg.results,
        passedCount,
        totalCount: msg.results.length,
      });
    };

    worker.onerror = (event: ErrorEvent) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        ok: false,
        error: event.message || "Syntax or runtime error in your JavaScript.",
        results: [],
        passedCount: 0,
        totalCount: SECTION_F_TEST_CASES.length,
      });
    };

    worker.postMessage({
      code,
      cases: SECTION_F_TEST_CASES,
    });
  });
}
