import { expect, it } from "vitest";

import { distTag } from "./publish";

it("tags a prerelease with its name and a stable version as latest", () => {
  expect(distTag("1.0.0-beta.0")).toBe("beta");
  expect(distTag("1.0.0-rc.12")).toBe("rc");
  expect(distTag("1.0.0")).toBe("latest");
});
