import { useEffect, useState } from "react";

// Circular score ring whose number counts up when it appears.
export default function Gauge({ value }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 900);
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <div className="gwrap">
      <div className="gauge" style={{ "--p": shown }}>
        <b>{shown}</b>
      </div>
      Model assessment score
    </div>
  );
}
