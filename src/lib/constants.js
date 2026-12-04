export const VERDICTS = [
  "likely authentic",
  "possible AI generation or manipulation",
  "inconclusive",
];
export const vClass = (v) =>
  v === VERDICTS[0] ? "ok" : v === VERDICTS[1] ? "bad" : "unsure";
export const VCOLOR = { ok: "#3fb98a", bad: "#e0603a", unsure: "#f0a93e" };
export const ENGINES = [
  { id: "google", label: "Google Lens", url: "https://lens.google.com/" },
  { id: "yandex", label: "Yandex Images", url: "https://yandex.com/images/" },
  { id: "bing", label: "Bing Visual Search", url: "https://www.bing.com/visualsearch" },
];
export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clampScore = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
