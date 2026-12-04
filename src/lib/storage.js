// Scan history lives in this browser (localStorage). Every access is wrapped
// in try/catch because it can throw (private mode, storage full).
const HKEY = "deepfake-analyser-history-v1";

export function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HKEY)) || [];
  } catch {
    return [];
  }
}
export function saveScan(scan) {
  try {
    const list = getHistory();
    list.unshift(scan);
    localStorage.setItem(HKEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    /* storage is optional */
  }
}
export function clearHistory() {
  try {
    localStorage.removeItem(HKEY);
  } catch {
    /* ignore */
  }
}
