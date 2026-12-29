import { Component, Suspense } from "react";
import { BrowserRouter } from "react-router-dom";
import AppRouter from "./routes/AppRouter";

class Recovery extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main role="alert" className="max-w-lg mx-auto p-8">
        <h1>Could not display this page</h1>
        <button className="underline" onClick={() => location.reload()}>
          Try again
        </button>{" "}
        · <a href="/home">Return home</a>
      </main>
    ) : (
      this.props.children
    );
  }
}
export default function App() {
  return (
    <Recovery>
      <BrowserRouter>
        <Suspense fallback={<p className="p-10">Loading…</p>}>
          <AppRouter />
        </Suspense>
      </BrowserRouter>
    </Recovery>
  );
}
