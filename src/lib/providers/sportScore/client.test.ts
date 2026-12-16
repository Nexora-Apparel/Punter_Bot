import { describe, expect, it, vi } from "vitest";
import { SportScoreClient } from "./client";
describe("SportScore public fixtures client", () => {
  it("requests fixtures without an API key", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({sport:"football",date:"2026-12-16",count:0,matches:[]}), {
      status:200,headers:{"content-type":"application/json"}
    })) as unknown as typeof fetch;
    const client = new SportScoreClient({fetcher});
    await client.getDayFixtures("2026-12-16",{status:"finished",competition:"nigeria-premier-league"});
    const [input,init] = (fetcher as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [URL,RequestInit];
    const url = new URL(String(input));
    expect(url.searchParams.get("date")).toBe("2026-12-16");
    expect(url.searchParams.get("competition")).toBe("nigeria-premier-league");
    expect(url.searchParams.get("status")).toBe("finished");
    expect(url.searchParams.get("limit")).toBe("200");
    expect(new Headers(init.headers).has("x-api-key")).toBe(false);
  });
  it("rejects invalid dates and malformed JSON envelopes", async () => {
    const client = new SportScoreClient({fetcher:vi.fn() as unknown as typeof fetch});
    await expect(client.getDayFixtures("16-12-2026")).rejects.toThrow(/YYYY-MM-DD/);
    const malformed = new SportScoreClient({fetcher:vi.fn(async () => new Response(JSON.stringify({matches:[]}),{status:200})) as unknown as typeof fetch});
    await expect(malformed.getDayFixtures("2026-12-16")).rejects.toThrow(/invalid daily fixtures/);
  });
  it("retries 429 responses using Retry-After", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("",{status:429,headers:{"retry-after":"1"}}))
      .mockResolvedValueOnce(new Response(JSON.stringify({sport:"football",date:"2026-12-16",count:0,matches:[]}),{status:200}));
    const sleep = vi.fn(async () => undefined);
    const client = new SportScoreClient({fetcher:fetcher as unknown as typeof fetch,sleep});
    await client.getDayFixtures("2026-12-16");
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(1000);
  });
});
