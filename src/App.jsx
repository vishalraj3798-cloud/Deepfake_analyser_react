import { useEffect, useState } from "react";
import Header from "./components/Header";
import ScanPage from "./components/ScanPage";
import HistoryPage from "./components/HistoryPage";
import SharePage from "./components/SharePage";
import { useHash } from "./hooks";
import { useToast } from "./toast.jsx";
import { VERDICTS, uid } from "./lib/constants";
import { readImage, toJpeg, readExif } from "./lib/image";
import { analyze } from "./lib/api";
import { saveScan } from "./lib/storage";

export default function App() {
  const hash = useHash();
  const toast = useToast();
  // jobs live here (not inside ScanPage) so they survive switching to History and back
  const [jobs, setJobs] = useState([]);

  const view =
    hash === "history"
      ? "history"
      : hash.startsWith("share=")
        ? "share"
        : "scan";
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const patch = (id, changes) =>
    setJobs((list) =>
      list.map((j) => (j.id === id ? { ...j, ...changes } : j)),
    );

  // Process one image from start to finish.
  async function runJob(job) {
    patch(job.id, { status: "working" });
    try {
      const img = await readImage(job.file);
      const dataUrl = toJpeg(img, 1024, 0.85); // sent to the AI and shown on screen
      const thumb = toJpeg(img, 160, 0.6); // tiny version saved in History
      patch(job.id, { dataUrl, thumb });

      // metadata read and AI call run at the same time
      const [exif, ai] = await Promise.all([
        readExif(job.file),
        analyze(dataUrl.split(",")[1]),
      ]);

      const scan = {
        id: job.id,
        name: job.name,
        verdict: VERDICTS.includes(ai.verdict) ? ai.verdict : VERDICTS[2],
        confidence: ai.confidence,
        indicators: ai.indicators || [],
        summary: ai.summary || "",
        exif,
        timestamp: new Date().toISOString(),
      };
      saveScan({ ...scan, thumb, dataUrl });
      patch(job.id, { status: "done", scan });
    } catch (err) {
      patch(job.id, {
        status: "error",
        error: err.message || "Analysis failed. Please try again.",
      });
    }
  }

  // Entry point for drag-and-drop and the file picker.
  async function processFiles(fileList) {
    const files = [...fileList].filter((f) => f.type.startsWith("image/"));
    if (!files.length) {
      toast("Please choose image files (JPG, PNG, WEBP).");
      return;
    }
    const batch = files.map((file) => ({
      id: uid(),
      file,
      name: file.name,
      status: "queue",
    }));
    setJobs((list) => [...batch, ...list]); // newest on top
    for (const job of batch) await runJob(job); // one at a time: gentler on the API
  }

  // "View Analysis" in History: show the saved result without calling the AI again.
  function openFromHistory(saved) {
    const dataUrl = saved.dataUrl || saved.thumb;
    if (!dataUrl) {
      toast("No saved image is available for this scan.");
      return;
    }
    const job = {
      id: saved.id,
      name: saved.name || "Uploaded image",
      status: "done",
      dataUrl,
      thumb: saved.thumb || dataUrl,
      scan: {
        ...saved,
        indicators: Array.isArray(saved.indicators) ? saved.indicators : [],
        exif: saved.exif || {},
      },
    };
    setJobs((list) =>
      list.some((j) => j.id === job.id) ? list : [job, ...list],
    );
    location.hash = "";
    setTimeout(() => {
      const el = document.getElementById("job-" + job.id);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 150);
  }

  return (
    <>
      <Header view={view} />
      <main className="wrap">
        {view === "scan" && <ScanPage jobs={jobs} onFiles={processFiles} />}
        {view === "history" && <HistoryPage onOpen={openFromHistory} />}
        {view === "share" && <SharePage raw={hash.slice(6)} />}
        <footer>
          This is an AI-assisted visual review, not a certified forensic
          detector. It uses a general vision model that looks for patterns; it
          cannot examine pixel-level statistics. Strong modern generators can
          leave no visible trace, and real photos can look suspicious. Never use
          a single result as proof for accusations, moderation or legal
          decisions.
        </footer>
      </main>
    </>
  );
}
