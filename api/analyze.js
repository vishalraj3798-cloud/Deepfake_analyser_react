const DEFAULT_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
];

const MODELS = [
  ...new Set([process.env.GEMINI_MODEL, ...DEFAULT_MODELS].filter(Boolean)),
];

// Up to three keys, ideally from three different Google Cloud projects
// (keys in the same project share one quota).
const API_KEYS = [
  process.env.DEEPFAKE_ANALYSER,
  process.env.DEEPFAKE_ANALYSER_2,
  process.env.DEEPFAKE_ANALYSER_3,
].filter(Boolean);

const PROMPT = `You are an image-forensics assistant helping assess whether an image might be AI-generated, deepfaked, or digitally manipulated.

You are a vision-language model, not a specialized forensic classifier. You cannot guarantee authenticity and must communicate uncertainty. Real photos can look suspicious, and generated images can look realistic.

Look for visible evidence such as:
- Unnatural skin, hair, eyes, teeth, ears, hands, or fingers
- Inconsistent lighting, shadows, or reflections
- Warped text, objects, or backgrounds
- Visible blending seams or inconsistent sharpness
- Other specific visual inconsistencies


IMPORTANT: AVOID FALSE POSITIVES

- Background blur, shallow depth of field, motion blur, and
  low-resolution details are not automatically signs of AI generation.
- Symmetry, repeated decorations, flowers, patterns, and
  organized arrangements are not automatically AI indicators.
- Blurred faces or indistinct hands in the background may
  result from distance, focus, lighting, or image compression.
- Do not call something anatomically irregular unless a
  specific, clearly visible structural inconsistency exists.
- Consider ordinary photographic explanations before
  identifying a suspicious feature.
- Do not use several descriptions of the same visual
  anomaly as separate independent indicators.
- Give greater weight to multiple distinct and specific
  inconsistencies than to general impressions.
- If an observation is ambiguous, describe that uncertainty
  rather than presenting it as evidence of manipulation.


Do not claim access to metadata or pixel-level forensic statistics. Do not invent indicators. An absence of visible issues does not prove authenticity.

METADATA LIMITATIONS:

- Base the visual verdict only on the image content provided
  to the model.
- Do not infer camera authenticity, editing history, or
  original source from EXIF metadata.
- Camera information, timestamps, and GPS coordinates
  cannot independently establish whether an image is genuine.
- Do not claim that an image is original or unedited merely
  because it contains camera metadata.


Reply with ONLY one JSON object in this shape:
{
  "verdict": "likely authentic" | "possible AI generation or manipulation" | "inconclusive",
  "confidence": 0,
  "indicators": [
    { "label": "short phrase", "detail": "What is visibly observed" }
  ],
  "summary": "Two or three plain-language sentences with appropriate uncertainty."
}

- Return no more than 6 indicators.
- Every indicator must have a non-empty label and detail.
- Only include indicators supported by visible evidence.

Confidence is an integer from 0 to 100 representing how strongly the visible evidence supports your verdict. It is NOT the probability that the image is genuine or fake.

Use these guidelines:
- 0-30: Very weak or insufficient evidence.
- 31-60: Limited evidence; substantial uncertainty remains.
- 61-80: Moderately strong visual evidence.
- 81-100: Strong visual evidence, while acknowledging that visual inspection cannot prove authenticity.
Confidence must reflect the quality, specificity, and
consistency of the observed evidence.

A collection of weak or ambiguous observations must not
produce a high confidence score.

If suspicious features have plausible natural explanations,
reduce confidence or return inconclusive.

Do not increase confidence simply because multiple weak
indicators describe the same underlying visual feature.

Do not assign high confidence merely because an image looks clean or realistic.
If no meaningful indicators are visible, do not treat their absence as proof of authenticity. Prefer "inconclusive" when evidence is insufficient to distinguish an authentic image from a convincing forgery.


IMPORTANT DISTINCTION BETWEEN COMPUTER GRAPHICS AND AI GENERATION:

- Video game screenshots, CGI renders, 3D artwork, animations, and computer-generated environments are not automatically AI-generated.
- Recognizing game graphics, rendered textures, artificial lighting, a minimap, a HUD, or other interface elements is evidence of rendered or game content, NOT evidence of AI generation or manipulation.
- If the image appears to be a video game screenshot, describe it as computer-rendered/game content in the summary and identify the visible supporting clues.
- Do not classify an image as "possible AI generation or manipulation" unless there are specific visual indicators supporting that conclusion beyond ordinary game rendering.
- If you can identify a game screenshot but cannot determine whether AI was used to create or alter it, return "inconclusive" for the AI-authenticity verdict.
- Do not treat missing EXIF metadata, polished graphics, or realistic lighting alone as evidence of AI generation.
- Keep the question "Is this computer-rendered?" separate from "Was AI used to generate or manipulate this image?"

`;

const VERDICTS = [
  "likely authentic",
  "possible AI generation or manipulation",
  "inconclusive",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST." });
  }

  if (!API_KEYS.length) {
    return res.status(500).json({
      error:
        "Server is missing DEEPFAKE_ANALYSER. Configure it in Vercel Environment Variables.",
    });
  }

  const image = req.body && req.body.image;

  if (typeof image !== "string" || image.length < 100) {
    return res.status(400).json({
      error: "Missing image (base64 JPEG) in request body.",
    });
  }

  if (image.length > 4000000) {
    return res.status(400).json({
      error: "Image too large. Try a smaller image.",
    });
  }

  let lastError = "No model could be reached.";

  // Level 1: try each API key. Level 2: try each model. Level 3: retry temporary errors.
  keyloop: for (const apiKey of API_KEYS) {
    for (const model of MODELS) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

          const response = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    {
                      inline_data: {
                        mime_type: "image/jpeg",
                        data: image,
                      },
                    },
                    { text: PROMPT },
                  ],
                },
              ],
              generationConfig: {
                responseMimeType: "application/json",
                maxOutputTokens: 2048,
              },
            }),
          });

          if (!response.ok) {
            const errorText = (await response.text()).slice(0, 250);
            lastError = `Gemini (${model}) returned ${response.status}: ${errorText}`;

            // Retry temporary server errors up to two times.
            if ([500, 502, 503, 504].includes(response.status) && attempt < 2) {
              await sleep(1500 * Math.pow(2, attempt));
              continue;
            }

            // Quota, permission or bad-key problems: this key will not work
            // for any model, so move straight to the next key.
            if (
              response.status === 403 ||
              (response.status === 400 &&
                /api key|API_KEY_INVALID/i.test(errorText))
            ) {
              continue keyloop;
            }
            if (response.status === 429) {
              break; // quota is per model: try the next model first
            }

            // Model not available to this project: try the next model.
            if (response.status === 404) {
              break;
            }

            // Do not retry invalid requests or other client errors.
            if (response.status < 500) {
              return res.status(502).json({ error: lastError });
            }

            // A temporary server error failed its retries.
            break;
          }

          const data = await response.json();

          const candidate = data.candidates && data.candidates[0];
          const parts =
            candidate && candidate.content && candidate.content.parts
              ? candidate.content.parts
              : [];

          const raw = parts
            .map((part) => part.text || "")
            .join("")
            .replace(/```json|```/g, "")
            .trim();

          let parsed;

          try {
            parsed = JSON.parse(raw);
          } catch {
            lastError = `Gemini (${model}) returned an invalid or empty JSON result.`;
            break;
          }

          const validVerdict = VERDICTS.includes(parsed.verdict);
          const confidence = Number(parsed.confidence);
          const validConfidence =
            Number.isFinite(confidence) && confidence >= 0 && confidence <= 100;

          if (
            !validVerdict ||
            !validConfidence ||
            typeof parsed.summary !== "string" ||
            !Array.isArray(parsed.indicators)
          ) {
            lastError = `Gemini (${model}) returned an invalid analysis structure.`;
            break;
          }

          let verdict = parsed.verdict;
          let roundedConfidence = Math.round(confidence);

          if (roundedConfidence <= 30) {
            verdict = "inconclusive";
          }

          if (verdict === "inconclusive") {
            roundedConfidence = Math.min(roundedConfidence, 60);
          }

          const result = {
            verdict,
            confidence: roundedConfidence,
            indicators: parsed.indicators
              .filter(
                (item) =>
                  item &&
                  typeof item.label === "string" &&
                  typeof item.detail === "string" &&
                  item.label.trim() &&
                  item.detail.trim(),
              )
              .slice(0, 6)
              .map((item) => ({
                label: item.label.trim().slice(0, 100),
                detail: item.detail.trim().slice(0, 500),
              })),
            summary: parsed.summary.slice(0, 1200),
            model,
          };

          return res.status(200).json(result);
        } catch (err) {
          lastError = `Could not reach Gemini (${model}): ${String(
            err.message || err,
          ).slice(0, 180)}`;

          // Retry network failures up to two times, then try the next model.
          if (attempt < 2) {
            await sleep(1500 * Math.pow(2, attempt));
            continue;
          }

          break;
        }
      }
    }
  }

  return res.status(502).json({
    error:
      "All configured Gemini models failed or were unavailable. Please wait a little and try again. Details: " +
      lastError,
  });
};
