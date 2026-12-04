import { useEffect, useState } from "react";
import ScanResult from "./ScanResult";
import Actions from "./Actions";

const STEPS = [
  "Reading file metadata...",
  "Examining skin and texture...",
  "Checking lighting and shadows...",
  "Inspecting edges and background...",
  "Writing the verdict...",
];

// Rotating status text while the single API call runs (visual only).
function Working() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => n + 1), 1100);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="working">
      <span className="dot" />
      {STEPS[i % STEPS.length]}
    </div>
  );
}

function JobCard({ job }) {
  return (
    <article className="card" id={"job-" + job.id}>
      <div className={"shot" + (job.status === "working" ? " scanning" : "")}>
        {job.dataUrl && <img alt="" src={job.dataUrl} />}
        <span className="tag">{job.name}</span>
        <div className="scan" />
      </div>
      <div className="body">
        {job.status === "queue" && (
          <div className="working"><span className="dot" />Waiting in queue...</div>
        )}
        {job.status === "working" && <Working />}
        {job.status === "error" && <div className="err">{job.error}</div>}
        {job.status === "done" && <ScanResult scan={job.scan} actions={<Actions job={job} />} />}
      </div>
    </article>
  );
}

const HOW = [
  ["01", "Upload", "The image is read in your browser and sent to our analysis API. The AI provider inspects it for signs of AI generation or manipulation. Visual analysis cannot guarantee authenticity, so avoid uploading sensitive or private images."],
  ["02", "Prepare", "It is shrunk to 1024px and the EXIF metadata is read locally."],
  ["03", "Analyse", "A small serverless function sends it to the Gemini vision model with a forensic prompt."],
  ["04", "Verdict", "You get a verdict, confidence, specific indicators, and a shareable report."],
];

export default function ScanPage({ jobs, onFiles }) {
  const [over, setOver] = useState(false);
  const stop = (e) => e.preventDefault();

  return (
    <section>
      <div className="hero">
        <div className="eyebrow">AI image authenticity check</div>
        <h1>Is this image <span>real?</span></h1>
        <p>
          Upload one or more photos. An AI vision model inspects each one for signs of AI generation or manipulation, and the file's hidden metadata is checked alongside it.
        </p>
      </div>

      <label
        className={"drop" + (over ? " over" : "")}
        onDragEnter={(e) => { stop(e); setOver(true); }}
        onDragOver={(e) => { stop(e); setOver(true); }}
        onDragLeave={(e) => { stop(e); setOver(false); }}
        onDrop={(e) => { stop(e); setOver(false); onFiles(e.dataTransfer.files); }}
      >
        <div className="ico">⇧</div>
        <b>Drop images here, or click to browse</b>
        <small>JPG, PNG or WEBP · you can select several at once</small>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            const files = [...e.target.files];
            e.target.value = "";
            onFiles(files);
          }}
        />
      </label>

      <div id="results">
        {jobs.map((job) => <JobCard key={job.id} job={job} />)}
      </div>

      <section className="how">
        <h2>How it works</h2>
        <p>Four steps, all visible in the code of this project.</p>
        <div className="steps">
          {HOW.map(([n, title, text]) => (
            <div className="step" key={n}>
              <em>{n}</em>
              <b>{title}</b>
              <span>{text}</span>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}
