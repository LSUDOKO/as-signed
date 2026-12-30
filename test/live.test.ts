import { expect, it } from "vitest";
import { LAG, locking, ready } from "../src/check/live";

it("shows a changed fact at once and gives a missing one time to arrive", () => {
  expect(ready("same", 0)).toBe("done");
  expect(ready("number", 0)).toBe("show");
  expect(ready("opposite", 0)).toBe("show");
  expect(ready("missing", LAG - 1)).toBe("wait");
  expect(ready("condition", LAG + 1)).toBe("show");
});

it("passes a phrase on once, when it is final, and keeps a number the final text dropped", () => {
  const read = locking();
  const a = { id: "a", start: 0, end: 1, text: "The meeting" };
  expect(read([{ ...a, status: "final" }, { id: "b", start: 1, end: 4, text: "will be at 10 o'clock.", status: "tentative" }], 5)).toMatchObject([{ id: "a" }]);
  expect(read([{ ...a, status: "final" }, { id: "c", start: 1, end: 4, text: "If you can't come, please send", status: "final" }], 7)).toMatchObject([{ text: "will be at 10 o'clock." }, { id: "c" }]);
  expect(read([{ ...a, status: "final" }], 8)).toEqual([]);
});
