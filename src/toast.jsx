import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

// Provides one toast() function to the whole app and draws the toast box.
export function ToastProvider({ children }) {
  const [state, setState] = useState({ msg: "", show: false });
  const timer = useRef();

  const toast = useCallback((msg, ms = 3500) => {
    setState({ msg, show: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState((s) => ({ ...s, show: false })), ms);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div id="toast" className={state.show ? "show" : ""} role="status" aria-live="polite">
        {state.msg}
      </div>
    </ToastContext.Provider>
  );
}
