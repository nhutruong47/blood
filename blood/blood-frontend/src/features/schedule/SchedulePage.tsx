import { Navigate } from "react-router-dom";

/** Redirect the retired, browser-generated schedule to the API-backed booking flow. */
export function SchedulePage() {
  return <Navigate to="/donor/book" replace />;
}
