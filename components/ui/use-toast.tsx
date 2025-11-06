"use client";

import * as React from "react";

const TOAST_LIMIT = 1;
const DURATION = 3000;

type TToast = {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  duration?: number;
  variant?: "default" | "destructive";
  open?: boolean;
};

type TToastOptions = Omit<TToast, "id" | "open">;

type TToastState = {
  toasts: TToast[];
};

type TAction =
  | { type: "ADD_TOAST"; toast: TToast }
  | { type: "UPDATE_TOAST"; toast: TToast }
  | { type: "DISMISS_TOAST"; toastId?: TToast["id"] }
  | { type: "REMOVE_TOAST"; toastId?: TToast["id"] };

let count = 0;
function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER;
  return count.toString();
}

const reducer = (state: TToastState, action: TAction): TToastState => {
  switch (action.type) {
    case "ADD_TOAST":
      return {
        ...state,
        toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT),
      };

    case "UPDATE_TOAST":
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === action.toast.id ? { ...t, ...action.toast } : t
        ),
      };

    case "DISMISS_TOAST":
      if (action.toastId) {
        return {
          ...state,
          toasts: state.toasts.map((t) =>
            t.id === action.toastId ? { ...t, open: false } : t
          ),
        };
      }
      return {
        ...state,
        toasts: state.toasts.map((t) => ({ ...t, open: false })),
      };

    case "REMOVE_TOAST":
      if (action.toastId === undefined) {
        return { ...state, toasts: [] };
      }
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.toastId),
      };

    default:
      return state;
  }
};

const listeners: ((state: TToastState) => void)[] = [];
let memoryState: TToastState = { toasts: [] };

function dispatch(action: TAction) {
  memoryState = reducer(memoryState, action);
  listeners.forEach((listener) => listener(memoryState));
}

type TToastContext = TToastState & {
  toast: (props: TToastOptions) => { id: string; dismiss: () => void };
  dismiss: (toastId?: string) => void;
};

const ToastContext = React.createContext<TToastContext | null>(null);

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<TToastState>(memoryState);

  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const index = listeners.indexOf(setState);
      if (index > -1) listeners.splice(index, 1);
    };
  }, []);

  const addToast = React.useCallback((toast: TToast) => {
    dispatch({ type: "ADD_TOAST", toast });
  }, []);

  const dismissToast = React.useCallback((toastId?: string) => {
    dispatch({ type: "DISMISS_TOAST", toastId });
  }, []);

  const toast = React.useCallback(
    (props: TToastOptions) => {
      const id = genId();
      const newToast: TToast = { ...props, id, open: true };
      addToast(newToast);
      return {
        id: newToast.id,
        dismiss: () => dismissToast(newToast.id),
      };
    },
    [addToast, dismissToast]
  );

  React.useEffect(() => {
    const timers = state.toasts.map((t) => {
      if (!t.open) return;
      const timeout = setTimeout(() => {
        dismissToast(t.id);
      }, t.duration || DURATION);
      return () => clearTimeout(timeout);
    });
    return () => {
      timers.forEach((clear) => clear && clear());
    };
  }, [state.toasts, dismissToast]);

  const value = React.useMemo(
    () => ({
      toasts: state.toasts,
      toast,
      dismiss: dismissToast,
    }),
    [state.toasts, toast, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
    </ToastContext.Provider>
  );
}
