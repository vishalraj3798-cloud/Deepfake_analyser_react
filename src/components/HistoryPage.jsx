import { useState } from "react";
import { VERDICTS, VCOLOR, vClass } from "../lib/constants";
import { getHistory, clearHistory } from "../lib/storage";
import { downloadReport } from "../lib/report";
import { useToast } from "../toast.jsx";

export default function HistoryPage({ onOpen }) {
  const toast = useToast();
  const [all, setAll] = useState(getHistory);
  const [filter, setFilter] = useState("all");

  const total = all.length;
  const counts = VERDICTS.map((v) => all.filter((h) => h.verdict === v).length);

  // pie chart = one CSS conic-gradient built from the verdict counts
  let acc = 0;
  const stops = VERDICTS.map((v, i) => {
    const from = acc;
    acc += total ? (counts[i] / total) * 360 : 0;
    return `${VCOLOR[vClass(v)]} ${from}deg ${acc}deg`;
  }).join(",");

  const list = filter === "all" ? all : all.filter((h) => h.verdict === filter);

  const onClear = () => {
    if (confirm("Clear all scan history?")) {
      clearHistory();
      setAll([]);
    }
  };
  const onReport = (h) =>
    downloadReport({ id: h.id, name: h.name, scan: h, dataUrl: h.dataUrl || h.thumb }, toast);

  return (
    <section>
      <div className="pagehead">
        <div className="eyebrow">saved in this browser</div>
        <h2>Scan history</h2>
      </div>

      <div className="panel">
        <div className="chartrow">
          <div className="pie" style={{ background: total ? `conic-gradient(${stops})` : "var(--raised)" }} />
          <div className="legend">
            {VERDICTS.map((v, i) => (
              <div key={v}>
                <i style={{ background: VCOLOR[vClass(v)] }} />
                {v} — {counts[i]}
              </div>
            ))}
            <div style={{ color: "var(--faint)" }}>{total} scan{total === 1 ? "" : "s"} total</div>
          </div>
        </div>
      </div>

      <div className="filters">
        {["all", ...VERDICTS].map((v) => (
          <button key={v} className={"btn" + (filter === v ? " on" : "")} onClick={() => setFilter(v)}>
            {v}
          </button>
        ))}
        {total > 0 && (
          <button className="btn push" style={{ color: "var(--amber" }} onClick={onClear}>Clear history</button>
        )}
      </div>

      <div className="hist">
        {list.length ? (
          list.map((h) => (
            <div className="hitem" key={h.id}>
              {h.thumb && <img alt="" src={h.thumb} />}
              <div className="n">
                <div>{h.name}</div>
                <div>{new Date(h.timestamp).toLocaleString()}</div>
              </div>
              <span className={"badge " + vClass(h.verdict)}>{h.verdict} · {h.confidence}</span>
              <button className="btn" onClick={() => onOpen(h)}>View Analysis</button>
              <button
                className="btn"
                disabled={!(h.dataUrl || h.thumb)}
                title={h.dataUrl || h.thumb ? undefined : "No saved image is available for this scan"}
                onClick={() => onReport(h)}
              >
                Download Report
              </button>
            </div>
          ))
        ) : (
          <div className="empty">No scans here yet. Analyse an image and it will show up.</div>
        )}
      </div>
    </section>
  );
}
