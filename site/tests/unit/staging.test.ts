import { describe, expect, it } from "vitest";
import { isStaging } from "../../src/lib/staging";

describe("isStaging", () => {
  it("is off by default", () => {
    expect(isStaging({})).toBe(false);
    expect(isStaging({ SITE_STAGING: "" })).toBe(false);
    expect(isStaging({ SITE_STAGING: "0" })).toBe(false);
  });
  it("turns on for 1, true or yes", () => {
    for (const v of ["1", "true", "TRUE", "yes"]) expect(isStaging({ SITE_STAGING: v })).toBe(true);
  });
});
