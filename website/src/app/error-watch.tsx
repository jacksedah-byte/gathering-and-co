"use client";

import { useEffect } from "react";
import { reportClientError } from "./error-reporter";

/** Listens for script errors and failed promises on the public website and reports them once. */
export default function ErrorWatch() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const error = event.error instanceof Error ? event.error : null;
      reportClientError({ message: event.message || error?.message || "Script error", stack: error?.stack, source: "browser" });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason: unknown = event.reason;
      reportClientError({
        message: reason instanceof Error ? reason.message : String(reason ?? "Unhandled rejection"),
        stack: reason instanceof Error ? reason.stack : undefined,
        source: "promise",
      });
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
