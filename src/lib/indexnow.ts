import { SITE_URL } from "@/lib/routes";

/**
 * IndexNow (Bing, Seznam, Yandex, Naver…): engines verify the key at
 * `${SITE_URL}/${INDEXNOW_KEY}.txt` (public/), so it is public by design.
 */
export const INDEXNOW_KEY = "ee5d338aa20060d2899c5aee7f2f55b1";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
/** The protocol's limit of URLs per request. */
export const INDEXNOW_BATCH = 10_000;

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

/** Request bodies for `urls`, split into batches the protocol accepts. */
export function indexNowPayloads(urls: string[]): IndexNowPayload[] {
  const host = new URL(SITE_URL).host;
  const payloads: IndexNowPayload[] = [];
  for (let i = 0; i < urls.length; i += INDEXNOW_BATCH) {
    payloads.push({
      host,
      key: INDEXNOW_KEY,
      keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
      urlList: urls.slice(i, i + INDEXNOW_BATCH),
    });
  }
  return payloads;
}
