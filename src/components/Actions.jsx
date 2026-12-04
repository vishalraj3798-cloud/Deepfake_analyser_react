import { useEffect, useRef, useState } from "react";
import { ENGINES } from "../lib/constants";
import { copyShare, reverseSearch } from "../lib/actions";
import { downloadReport } from "../lib/report";
import { useToast } from "../toast.jsx";

// Report / share / reverse-search buttons shown under your own scans.
export default function Actions({ job }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  // close the menu when clicking anywhere outside it
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (!wrap.current || !wrap.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  return (
    <div className="actions">
      <button className="btn" onClick={() => downloadReport(job, toast)}>↓ Download report</button>
      <button className="btn" onClick={() => copyShare(job.scan, toast)}>⇗ Copy share link</button>
      <div className="menu-wrap" ref={wrap}>
        <button className="btn" onClick={() => setOpen((o) => !o)}>⌕ Reverse image search</button>
        {open && (
          <div className="menu">
            {ENGINES.map((e) => (
              <button key={e.id} onClick={() => { setOpen(false); reverseSearch(job, e, toast); }}>
                {e.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
