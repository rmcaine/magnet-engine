import { describe, expect, it } from "vitest";
import { ownerErrorMessage, publicErrorMessage } from "./reports";

describe("no_public_posts messages", () => {
  it("tells the prospect what to paste instead", () => {
    expect(publicErrorMessage("no_public_posts")).toBe("We couldn't see any public posts on that profile. If your posts are set to Friends, paste your website or LinkedIn link instead.");
  });
  it("tells the owner the posts aren't public", () => {
    expect(ownerErrorMessage("no_public_posts")).toMatch(/no public posts/i);
  });
});

describe("site_blocked messages", () => {
  it("says the site's security blocked us and offers Facebook or LinkedIn, not 'nothing public'", () => {
    const message = publicErrorMessage("site_blocked");
    expect(message).toMatch(/security/i);
    expect(message).toMatch(/Facebook or LinkedIn/);
    expect(message).not.toMatch(/enough public information/);
  });
  it("tells the owner it was a bot filter", () => {
    expect(ownerErrorMessage("site_blocked")).toMatch(/bot filter/i);
  });
});
