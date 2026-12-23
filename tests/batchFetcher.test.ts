import { afterEach, describe, expect, it, vi } from "vitest";
import { batchFetch } from "../src/lib/batchFetcher";

afterEach(() => vi.unstubAllGlobals());

describe("batchFetch", () => {
  it("posts the requested search and reports completion", async () => {
    const results = { city: [] };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const progress = vi.fn();

    await expect(batchFetch(["city"], "16:9", 3, progress)).resolves.toEqual(results);
    expect(fetchMock).toHaveBeenCalledWith("/api/media/batch", expect.objectContaining({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ keywords: ["city"], orientation: "16:9", limit: 8 }),
    }));
    expect(progress).toHaveBeenCalledWith(1, 1);
  });

  it("throws when the media API responds with an error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(batchFetch(["city"])).rejects.toThrow("Media search failed (503)");
  });
});
