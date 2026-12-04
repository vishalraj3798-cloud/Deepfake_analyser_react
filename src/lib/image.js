import { parse, gps as readGps } from "exifr";

export function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read this image file."));
    };
    img.src = url;
  });
}

// Draw the image on a canvas at a smaller size and export it as a JPEG string.
export function toJpeg(img, maxDim, quality) {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, w, h); // white behind transparent PNGs
  g.drawImage(img, 0, 0, w, h);
  return c.toDataURL("image/jpeg", quality);
}

const EDITORS =
  /photoshop|lightroom|gimp|snapseed|affinity|pixelmator|canva|facetune|firefly|midjourney|dall|stable ?diffusion|comfyui|gemini|imagen/i;

// EXIF = hidden info a camera writes into a photo (camera, time, GPS...).
export async function readExif(file) {
  try {
    const tags = await parse(file, {
      pick: ["Make", "Model", "Software", "DateTimeOriginal", "CreateDate", "LensModel"],
    });
    let gps = null;
    try {
      gps = await readGps(file);
    } catch {
      /* no GPS */
    }
    if (!tags && !gps) {
      return {
        hasExif: false,
        note: "No EXIF metadata found. This is common for screenshots, re-saved images, social-media downloads and many AI-generated images. It is not proof of manipulation on its own.",
      };
    }
    const t = tags || {};
    const camera = [t.Make, t.Model].filter(Boolean).join(" ") || null;
    const when = t.DateTimeOriginal || t.CreateDate;
    return {
      hasExif: true,
      camera,
      software: t.Software || null,
      lens: t.LensModel || null,
      dateTaken: when ? (when instanceof Date ? when.toLocaleString() : String(when)) : null,
      gps: gps && gps.latitude != null ? { lat: gps.latitude, lon: gps.longitude } : null,
      note: EDITORS.test(t.Software || "")
        ? "The software field names an editing or generation tool (" + t.Software + "), so this image may have been edited or created with it."
        : camera
          ? "Camera metadata is present (" + camera + "), which is more typical of an unedited original photo."
          : "EXIF data is present but has no camera make/model. Check the software field for editing tools.",
    };
  } catch {
    return { hasExif: false, note: "Could not read EXIF metadata from this file." };
  }
}
