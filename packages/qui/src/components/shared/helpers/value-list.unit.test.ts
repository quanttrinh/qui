import { expect, it } from "vitest";

import { valueList } from "./value-list";

it("reads one value or an array, and treats an empty string as no value", () => {
  expect(valueList("a")).toEqual(["a"]);
  expect(valueList("")).toEqual([]);
  expect(valueList(["a", "b"])).toEqual(["a", "b"]);
  expect(valueList(undefined)).toBeUndefined();
});
