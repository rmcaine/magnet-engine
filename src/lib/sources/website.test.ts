import { beforeEach, describe, expect, it, vi } from "vitest";

const safeFetch = vi.fn();
vi.mock("../safe-fetch", async (importOriginal) => ({ ...(await importOriginal<typeof import("../safe-fetch")>()), safeFetch: (...a: unknown[]) => safeFetch(...a) }));

const { readWebsite } = await import("./website");
const { HONEST_UA } = await import("../safe-fetch");

const realHome = `<title>Replace Your Salary</title><p>${"How to replace a paycheck with income you build yourself. ".repeat(40)}</p>`;
const page = (body: string, status = 200) => ({ status, finalUrl: "https://site.example/", contentType: "text/html; charset=UTF-8", body });
const reset = () => Object.assign(new Error("socket hang up"), { code: "ECONNRESET" });

beforeEach(() => safeFetch.mockReset());

describe("readWebsite when a site's security gets in the way", () => {
  it("retries once under an honest name after a dropped connection, and reads the page", async () => {
    safeFetch.mockRejectedValueOnce(reset()).mockResolvedValue(page(realHome));
    const evidence = await readWebsite("https://site.example/");
    expect(safeFetch).toHaveBeenCalledTimes(2);
    expect(safeFetch.mock.calls[1][1]).toMatchObject({ headers: { "user-agent": HONEST_UA } });
    expect(evidence.blocked).toBeFalsy();
    expect(evidence.strength).toBe("rich");
  });

  it("marks the evidence blocked when both tries hit a challenge page", async () => {
    const sg = '<meta http-equiv="refresh" content="0;/.well-known/sgcaptcha/?r=%2F">';
    safeFetch.mockResolvedValue(page(sg, 202));
    const evidence = await readWebsite("https://site.example/");
    expect(safeFetch).toHaveBeenCalledTimes(2);
    expect(evidence.blocked).toBe(true);
    expect(evidence.strength).toBe("none");
    expect(evidence.blocks).toHaveLength(0);
  });

  it("does not retry or call it blocked when the site simply times out", async () => {
    // What AbortSignal.timeout() throws inside safeFetch.
    safeFetch.mockRejectedValueOnce(new DOMException("The operation was aborted due to timeout", "TimeoutError"));
    const evidence = await readWebsite("https://site.example/");
    expect(safeFetch).toHaveBeenCalledTimes(1);
    expect(evidence.blocked).toBeFalsy();
    expect(evidence.strength).toBe("none");
  });

  it("reads a normal site in one request with the usual headers", async () => {
    safeFetch.mockResolvedValue(page(realHome));
    const evidence = await readWebsite("https://site.example/");
    expect(safeFetch).toHaveBeenCalledTimes(1);
    expect(safeFetch.mock.calls[0][1]).toMatchObject({ headers: undefined });
    expect(evidence.strength).toBe("rich");
  });
});
