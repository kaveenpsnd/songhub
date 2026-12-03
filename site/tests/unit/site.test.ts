import { describe, expect, it } from "vitest";
import { absoluteUrl, pageTitle } from "../../src/lib/site";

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
