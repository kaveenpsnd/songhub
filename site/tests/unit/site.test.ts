import { describe, expect, it } from "vitest";
import { absoluteUrl, pageTitle, roundedCount } from "../../src/lib/site";

describe("absoluteUrl", () => {
  const site = "https://sinduhub.com";

  it("adds a trailing slash to page paths", () => {
    expect(absoluteUrl("/songs/sanda-eliya", site)).toBe("https://sinduhub.com/songs/sanda-eliya/");
    expect(absoluteUrl("/", site)).toBe("https://sinduhub.com/");
  });

  it("leaves file paths alone", () => {
    expect(absoluteUrl("/sitemap-index.xml", site)).toBe("https://sinduhub.com/sitemap-index.xml");
  });

  it("follows the configured domain", () => {
    expect(absoluteUrl("/a-z/", "https://dev.sinduhub.com")).toBe("https://dev.sinduhub.com/a-z/");
  });
});

describe("pageTitle", () => {
  it("is the site name on the home page", () => {
    expect(pageTitle()).toBe("SinduHub");
  });

  it("appends the site name", () => {
    expect(pageTitle("පිටුව හමු නොවීය")).toBe("පිටුව හමු නොවීය | SinduHub");
  });
});

describe("roundedCount", () => {
  it("rounds down to a round figure and marks it with a plus", () => {
    expect(roundedCount(10501)).toBe("10,000+");
    expect(roundedCount(3579)).toBe("3,500+");
    expect(roundedCount(842)).toBe("800+");
    expect(roundedCount(37)).toBe("30+");
  });

  it("shows the number as it is when it is already round or tiny", () => {
    expect(roundedCount(10000)).toBe("10,000");
    expect(roundedCount(7)).toBe("7");
    expect(roundedCount(0)).toBe("0");
  });
});
