import { Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import AppRouter from "./routes/AppRouter";

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="p-10">Loading…</p>}>
        <AppRouter />
      </Suspense>
    </BrowserRouter>
  );
}
