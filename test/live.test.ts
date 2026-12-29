import { expect, it } from "vitest";
import { LAG, ready } from "../src/check/live";

it("shows a changed fact at once and gives a missing one time to arrive", () => {
  expect(ready("same", 0)).toBe("done");
  expect(ready("number", 0)).toBe("show");
  expect(ready("opposite", 0)).toBe("show");
  expect(ready("missing", LAG - 1)).toBe("wait");
  expect(ready("condition", LAG + 1)).toBe("show");
});
