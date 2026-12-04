import { buildShareUrl } from "./share";

export async function copyShare(scan, toast) {
  const url = buildShareUrl(scan);
  try {
    await navigator.clipboard.writeText(url);
    toast("Share link copied. Anyone can open it.");
  } catch {
    window.prompt("Copy this share link:", url);
  }
}

// No free public API exists for reverse image search, so copy the image to the
// clipboard and open the engine's page: the user presses Ctrl+V there.
export async function reverseSearch(job, engine, toast) {
  const png = new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => {
      const c = document.createElement("canvas");
      c.width = i.naturalWidth;
      c.height = i.naturalHeight;
      c.getContext("2d").drawImage(i, 0, 0);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png");
    };
    i.onerror = reject;
    i.src = job.dataUrl;
  });
  let copied = false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
    copied = true;
  } catch {
    /* unsupported browser */
  }
  window.open(engine.url, "_blank", "noopener");
  toast(
    copied
      ? "Image copied. Press Ctrl+V (Cmd+V on Mac) in " + engine.label + "."
      : "Opened " + engine.label + ". Your browser blocked the clipboard, so upload the image manually.",
    6000,
  );
}
