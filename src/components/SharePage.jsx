import { useMemo } from "react";
import { parseShare } from "../lib/share";
import ScanResult from "./ScanResult";

// Read-only page opened from a share link (#share=...).
export default function SharePage({ raw }) {
  const scan = useMemo(() => {
    try {
      return parseShare(raw);
    } catch {
      return null;
    }
  }, [raw]);

  return (
    <section>
      <div className="pagehead">
        <div className="eyebrow">shared result</div>
        <h2>{scan ? scan.name : "Broken link"}</h2>
      </div>
      <div className="card">
        <div className="body">
          {scan ? <ScanResult scan={scan} /> : <div className="err">This share link is incomplete or damaged.</div>}
        </div>
      </div>
      <p className="note" style={{ marginTop: 14 }}>
        Read-only. The original image is not part of the link, only the verdict and details.
      </p>
      <p style={{ marginTop: 18 }}>
        <a className="btn" href="#">Run your own scan →</a>
      </p>
    </section>
  );
}
