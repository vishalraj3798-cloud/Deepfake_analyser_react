import { VERDICTS } from "./constants";

// Share links need no database: the result is packed into the URL after "#".
const b64enc = (str) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(str)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const b64dec = (b64) => {
  b64 = b64.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) b64 += "=";
  return new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
};

export function buildShareUrl(s) {
  const e = s.exif || {};
  const payload = {
    // GPS location is deliberately NOT included, for privacy
    n: s.name,
    v: s.verdict,
    c: s.confidence,
    i: s.indicators,
    s: s.summary,
    t: s.timestamp,
    e: {
      hasExif: !!e.hasExif,
      camera: e.camera || null,
      software: e.software || null,
      dateTaken: e.dateTaken || null,
      note: e.note || "",
    },
  };
  return location.href.split("#")[0] + "#share=" + b64enc(JSON.stringify(payload));
}

// Never trust a share link: validate everything. Throws if it is broken.
export function parseShare(raw) {
  const p = JSON.parse(b64dec(raw));
  return {
    name: String(p.n || "Shared scan"),
    verdict: VERDICTS.includes(p.v) ? p.v : VERDICTS[2],
    confidence: Number(p.c) || 0,
    summary: String(p.s || ""),
    indicators: (Array.isArray(p.i) ? p.i : []).slice(0, 6).map((x) => ({
      label: String(x.label || ""),
      detail: String(x.detail || ""),
    })),
    exif:
      p.e && typeof p.e === "object"
        ? {
            hasExif: !!p.e.hasExif,
            camera: p.e.camera,
            software: p.e.software,
            dateTaken: p.e.dateTaken,
            note: String(p.e.note || ""),
          }
        : null,
  };
}
