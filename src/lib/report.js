import { VCOLOR, vClass, uid, clampScore } from "./constants";

// Draws wrapped text and returns the y position after the last line.
function wrapText(g, text, x, y, maxW, lh) {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y);
      line = word;
      y += lh;
    } else line = test;
  }
  if (line) {
    g.fillText(line, x, y);
    y += lh;
  }
  return y;
}

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("The scanned image could not be added to the report."));
    i.src = src;
  });

// Creates a PNG report on a canvas and saves it.
export async function downloadReport(job, toast) {
  if (!job || !job.scan || !job.dataUrl) {
    toast("This scan is not ready to export yet. Please try again.");
    return;
  }
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;

    const s = job.scan;
    const W = 900, P = 50, bw = W - P * 2;
    const indicators = Array.isArray(s.indicators) ? s.indicators : [];
    const exif = s.exif || {};
    const filename = String(s.name || "Uploaded image");
    const confidence = clampScore(s.confidence);

    const c = document.createElement("canvas");
    c.width = W;
    c.height = 8000;
    const g = c.getContext("2d");
    if (!g) throw new Error("Your browser could not create the report canvas.");

    const mono = "'IBM Plex Mono', Menlo, Consolas, monospace";
    const sans = "Inter, 'Segoe UI', system-ui, sans-serif";
    const col = { bg: "#0e1014", text: "#ecebe4", dim: "#a0a39d", faint: "#6c706b", amber: "#f0a93e", line: "#2a303a" };

    g.fillStyle = col.bg;
    g.fillRect(0, 0, W, c.height);
    let y = 54;

    // draws a paragraph and moves y down
    const para = (font, color, str, lh, gap = 0) => {
      g.font = font;
      g.fillStyle = color;
      y = wrapText(g, str, P, y, bw, lh) + gap;
    };
    // divider line + small section title
    const section = (label, after) => {
      g.strokeStyle = col.line;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(P, y - 8);
      g.lineTo(W - P, y - 8);
      g.stroke();
      y += 8;
      g.fillStyle = col.faint;
      g.font = "500 12px " + mono;
      g.fillText(label, P, y);
      y += after;
    };

    // Heading, filename and date
    g.fillStyle = col.amber;
    g.font = "500 13px " + mono;
    g.fillText("DEEPFAKE ANALYSER / IMAGE REPORT", P, y);
    y += 34;

    g.fillStyle = col.text;
    g.font = "600 26px " + sans;
    let name = filename;
    while (name.length > 3 && g.measureText(name).width > bw) name = name.slice(0, -4) + "…";
    g.fillText(name, P, y);
    y += 28;

    g.fillStyle = col.dim;
    g.font = "13px " + sans;
    const when = s.timestamp ? new Date(s.timestamp) : new Date();
    g.fillText(Number.isNaN(when.getTime()) ? "Analysis date unavailable" : when.toLocaleString(), P, y);
    y += 26;

    // Image preview
    const img = await loadImage(job.dataUrl);
    const bh = 330;
    const scale = Math.min(bw / img.width, bh / img.height);
    g.fillStyle = "#000";
    g.fillRect(P, y, bw, bh);
    g.drawImage(img, P + (bw - img.width * scale) / 2, y + (bh - img.height * scale) / 2, img.width * scale, img.height * scale);
    g.strokeStyle = col.line;
    g.strokeRect(P, y, bw, bh);
    y += bh + 30;

    // Verdict badge + score
    const vColor = VCOLOR[vClass(s.verdict)] || col.amber;
    const vLabel = String(s.verdict || "inconclusive").toUpperCase();
    g.font = "600 14px " + mono;
    const badgeW = Math.min(bw, g.measureText(vLabel).width + 34);
    g.fillStyle = vColor + "22";
    g.fillRect(P, y, badgeW, 38);
    g.strokeStyle = vColor;
    g.strokeRect(P, y, badgeW, 38);
    g.fillStyle = vColor;
    g.fillText(vLabel, P + 16, y + 24);
    g.fillStyle = col.dim;
    g.font = "13px " + mono;
    g.fillText("ASSESSMENT SCORE: " + confidence + "/100", Math.min(P + badgeW + 18, W - P - 180), y + 23);
    y += 54;

    para("12px " + sans, col.dim,
      "This score reflects the AI model's assessment, not a calibrated probability that the image is authentic or fake. The verdict should be considered alongside the observed indicators and metadata.",
      18, 12);
    para("15px " + sans, col.text, s.summary || "No summary was provided.", 24, 18);

    // Indicators
    if (indicators.length) {
      section("OBSERVED INDICATORS", 24);
      for (const item of indicators.slice(0, 12)) {
        para("600 14px " + sans, col.amber, item.label || "Indicator", 20, 1);
        para("13px " + sans, col.dim, item.detail || "No further detail provided.", 20, 7);
      }
      y += 8;
    }

    // Metadata
    section("IMAGE METADATA", 22);
    const hasGps = exif.gps && Number.isFinite(Number(exif.gps.lat)) && Number.isFinite(Number(exif.gps.lon));
    const lines = exif.hasExif
      ? [
          exif.camera && "Camera: " + exif.camera,
          exif.software && "Software: " + exif.software,
          exif.lens && "Lens: " + exif.lens,
          exif.dateTaken && "Date taken: " + exif.dateTaken,
          hasGps && "GPS: " + Number(exif.gps.lat).toFixed(4) + ", " + Number(exif.gps.lon).toFixed(4),
        ].filter(Boolean)
      : ["No EXIF metadata found."];
    for (const line of lines) para("13px " + sans, col.text, line, 19);
    if (exif.note) {
      y += 4;
      para("italic 12px " + sans, col.dim, exif.note, 18, 18);
    } else y += 18;

    // Disclaimer
    g.strokeStyle = col.line;
    g.beginPath();
    g.moveTo(P, y);
    g.lineTo(W - P, y);
    g.stroke();
    y += 22;
    para("italic 11px " + sans, col.faint,
      "AI-assisted visual review, not a certified forensic detector. It cannot prove authenticity or manipulation and is not a substitute for expert analysis.",
      16, 24);

    // Crop to the real height
    const out = document.createElement("canvas");
    out.width = W;
    out.height = Math.max(1, Math.ceil(y));
    const oc = out.getContext("2d");
    if (!oc) throw new Error("Your browser could not prepare the downloadable image.");
    oc.drawImage(c, 0, 0, W, out.height, 0, 0, W, out.height);

    const blob = await new Promise((resolve) => out.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Could not generate the report image. Please try again.");

    const reportName = `Deepfake-Analysis-Report-${new Date().toISOString().slice(0, 10)}-${uid()}.png`;

    if ("showSaveFilePicker" in window) {
      const handle = await window.showSaveFilePicker({
        suggestedName: reportName,
        startIn: "downloads",
        types: [{ description: "PNG image", accept: { "image/png": [".png"] } }],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      toast("Report saved successfully!");
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = reportName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast("Report download started.");
    }
  } catch (error) {
    if (error && error.name === "AbortError") return; // user cancelled Save As
    console.error("Report generation failed:", error);
    toast(error && error.message ? error.message : "Could not generate the report. Please try again.", 5000);
  }
}
