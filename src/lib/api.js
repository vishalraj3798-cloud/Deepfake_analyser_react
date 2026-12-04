import { VERDICTS } from "./constants";

// Sends the base64 JPEG to our serverless function and validates the reply.
export async function analyze(base64) {
  let res;
  try {
    res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: base64 }),
    });
  } catch {
    throw new Error("Cannot reach the analysis server. Check your internet connection.");
  }

  const contentType = res.headers.get("content-type") || "";
  const body = await res.text();
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    const preview = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
    throw new Error(
      `Analysis API returned non-JSON (HTTP ${res.status}, ${contentType || "unknown content type"}). ` +
        `Response: ${preview || "empty response"}. ` +
        "The /api route only runs on Vercel or with `vercel dev`, not with plain `npm run dev`.",
    );
  }
  if (!res.ok) throw new Error(data.error || `Analysis failed (HTTP ${res.status}).`);

  if (
    !data ||
    !VERDICTS.includes(data.verdict) ||
    typeof data.confidence !== "number" ||
    !Number.isFinite(data.confidence) ||
    data.confidence < 0 ||
    data.confidence > 100 ||
    typeof data.summary !== "string" ||
    !Array.isArray(data.indicators)
  ) {
    throw new Error("The server returned an invalid analysis result.");
  }
  return data;
}
