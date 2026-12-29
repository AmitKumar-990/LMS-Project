import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import api from "../axiosInstance";

const action =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-700 text-white px-5 py-2 font-semibold disabled:opacity-50";
const field =
  "block w-full mt-2 border border-slate-300 rounded-lg p-3 text-base font-normal";
const message = (e) =>
  e.response?.data?.message || "Unable to complete the request. Please retry.";

export function Application({ user }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const status = user.applicationStatus;
  async function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (data.get("document").size > 5 * 1024 * 1024)
      return setError("Choose an image up to 5 MB.");
    setBusy(true);
    try {
      await api.post("/verification", data);
      history.replaceState(null, "", "/profile#verification");
      location.reload();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }
  async function withdraw() {
    if (
      !confirm("Withdraw this application and delete the submitted document?")
    )
      return;
    setBusy(true);
    try {
      await api.delete("/verification");
      location.reload();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }
  return (
    <details
      className="panel mb-6 scroll-mt-24"
      id="verification"
      open={Boolean(status) || location.hash === "#verification"}
    >
      <summary className="font-semibold cursor-pointer text-lg">
        <ShieldCheck className="inline mr-2 text-blue-600" size={22} />
        {status ? "Instructor verification" : "Apply to teach"}
      </summary>
      {status === "pending" ? (
        <div className="mt-4 space-y-3">
          <b className="badge">Awaiting admin review</b>
          <p>
            You can continue learning during review. Check this page for
            updates. Once approved, sign in again to open your instructor
            dashboard.
          </p>
          <button className="danger" disabled={busy} onClick={withdraw}>
            Withdraw application
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 grid gap-5">
          {status === "rejected" && (
            <p role="status" className="text-red-700">
              Changes requested — {user.reviewReason}. You can submit a new
              document.
            </p>
          )}
          {status === "expired" && (
            <p>Your document expired and was deleted. Please apply again.</p>
          )}
          <p>
            Apply as <strong>{user.name}</strong>. Upload a clear photo or scan
            of your own original qualification showing your name, the issuer and
            the qualification. An administrator must verify it before you can
            create or upload courses.
          </p>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 leading-relaxed">
            <strong>Protect your privacy.</strong> Never upload Aadhaar, a
            passport, bank details or other identity documents. Cover unrelated
            identifiers, addresses, signatures and birth dates. False or altered
            credentials may lead to rejection. Only administrators can review
            your encrypted upload. It is removed from active storage after a
            decision, withdrawal or 30 days pending review.
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="font-medium">
              Credential type
              <select name="kind" className={field} required defaultValue="">
                <option value="" disabled>
                  Select a credential
                </option>
                <option>Degree</option>
                <option>Teaching certificate</option>
                <option>Professional credential</option>
              </select>
            </label>
            <label className="font-medium">
              Document image
              <input
                className={
                  field + " file:text-blue-700 file:mr-3 file:font-semibold"
                }
                name="document"
                type="file"
                required
                accept="image/jpeg,image/png"
              />
              <small>JPEG or PNG · Up to 5 MB and 20 megapixels</small>
            </label>
          </div>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              required
              name="consent"
              value="true"
              className="mt-1 size-4 shrink-0"
            />
            I confirm this credential is mine, the information is genuine and I
            consent to admin review.
          </label>
          <button className={action + " justify-self-start"} disabled={busy}>
            {busy ? "Submitting…" : "Submit for review"}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 text-red-700">
          {error}
        </p>
      )}
    </details>
  );
}
