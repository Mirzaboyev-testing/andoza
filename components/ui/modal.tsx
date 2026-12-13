"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";

const CloseCtx = createContext<() => void>(() => {});

/** Call inside modal content to close it (e.g. pass to <ActionForm onSuccess={close}>). */
export function useCloseModal() {
  return useContext(CloseCtx);
}

/**
 * <Modal title="Yangi loyiha" trigger={(open) => <Button onClick={open}>Qo‘shish</Button>}>
 *   …form…
 * </Modal>
 */
export function Modal({
  title,
  description,
  trigger,
  children,
  wide = false,
}: {
  title: string;
  description?: string;
  trigger: (open: () => void) => React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
}) {
  // `open` only becomes true after a click, so the portal never renders on the server.
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      {trigger(() => setOpen(true))}
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
            onMouseDown={(e) => e.target === e.currentTarget && close()}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              className={`rise max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-rule bg-sheet p-6 shadow-card sm:rounded-3xl ${wide ? "sm:max-w-2xl" : "sm:max-w-lg"}`}
              style={{ paddingBottom: "calc(24px + env(safe-area-inset-bottom, 0px))" }}
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="display text-[26px] leading-tight">{title}</h2>
                  {description && <p className="mt-1 text-sm text-muted">{description}</p>}
                </div>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Yopish"
                  className="grid h-9 w-9 flex-none place-items-center rounded-full border border-rule text-lg text-muted hover:text-ink"
                >
                  ×
                </button>
              </div>
              <CloseCtx.Provider value={close}>{children}</CloseCtx.Provider>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
