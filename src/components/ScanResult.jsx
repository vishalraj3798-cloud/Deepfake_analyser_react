import { vClass, clampScore } from "../lib/constants";
import Gauge from "./Gauge";

function ExifBox({ exif }) {
  if (!exif) return null;
  const rows = [];
  if (exif.hasExif) {
    if (exif.camera) rows.push(["Camera", exif.camera]);
    if (exif.software) rows.push(["Software", exif.software]);
    if (exif.lens) rows.push(["Lens", exif.lens]);
    if (exif.dateTaken) rows.push(["Date taken", exif.dateTaken]);
    if (exif.gps) rows.push(["GPS", Number(exif.gps.lat).toFixed(4) + ", " + Number(exif.gps.lon).toFixed(4)]);
  }
  return (
    <>
      <h4>Metadata</h4>
      <div className="exif" style={{ marginTop: 0 }}>
        {exif.hasExif ? (
          rows.map(([k, v]) => (
            <div key={k}>
              <span className="k">{k}</span>
              {v}
            </div>
          ))
        ) : (
          <div style={{ color: "var(--dim)" }}>No EXIF metadata found.</div>
        )}
        <p>{exif.note || ""}</p>
      </div>
    </>
  );
}

// Shows a finished result. Used by the scanner cards and the share page.
// React escapes all text in {braces} automatically, so no manual XSS escaping is needed.
export default function ScanResult({ scan, actions }) {
  const cls = vClass(scan.verdict);
  return (
    <>
      <div className={"vrow " + cls}>
        <div>
          <span className={"badge " + cls}>
            <i />
            {scan.verdict}
          </span>
        </div>
        <Gauge value={clampScore(scan.confidence)} />
      </div>
      <div className="result-note">
        This result is an AI-assisted assessment, not definitive proof. Review the observed indicators and available image metadata before drawing a conclusion.
      </div>
      <p className="summary">{scan.summary}</p>
      {scan.indicators && scan.indicators.length > 0 && (
        <>
          <h4>Observed indicators</h4>
          <ul className="ind">
            {scan.indicators.map((i, k) => (
              <li key={k}>
                <b>{i.label}</b>
                <span>{i.detail}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <ExifBox exif={scan.exif} />
      {actions}
    </>
  );
}
