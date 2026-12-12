import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INDEXNOW_BATCH, INDEXNOW_KEY, indexNowPayloads } from "@/lib/indexnow";

describe("IndexNow", () => {
  it("serves the key file engines verify", () => {
    const file = readFileSync(new URL(`../../public/${INDEXNOW_KEY}.txt`, import.meta.url), "utf8");
    expect(file.trim()).toBe(INDEXNOW_KEY);
  });

  it("splits URLs into batches the protocol accepts", () => {
    const urls = Array.from({ length: INDEXNOW_BATCH + 5 }, (_, i) => `https://www.weather-now.app/p${i}`);
    const payloads = indexNowPayloads(urls);
    expect(payloads.map((p) => p.urlList.length)).toEqual([INDEXNOW_BATCH, 5]);
    expect(payloads[0]).toMatchObject({
      host: "www.weather-now.app",
      keyLocation: `https://www.weather-now.app/${INDEXNOW_KEY}.txt`,
    });
  });
});
