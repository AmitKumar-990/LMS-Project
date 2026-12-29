import { useState, useEffect } from "react";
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

export function Reviews() {
  const [rows, setRows] = useState(),
    [doc, setDoc] = useState(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [notice, notify] = useState("");
  async function load() {
    try {
      setRows((await api.get("/verification")).data);
    } catch (e) {
      fail(message(e));
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function review(row) {
    wait(true);
    fail("");
    notify("");
    try {
      setDoc({ ...row, ...(await api.get("/verification/" + row._id)).data });
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  async function decide(e) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const decision = e.nativeEvent.submitter?.value;
    if (!decision) return;
    const confirmed = fields.has("confirmed"),
      reason = fields.get("reason").trim();
    if (decision === "approve" && !confirmed)
      return fail("Verify the document and check the confirmation box first.");
    if (decision === "reject" && !reason)
      return fail("Give the applicant a reason for rejection.");
    if (
      !confirm(
        (decision === "approve"
          ? "Grant teaching access to "
          : "Reject the application from ") +
          doc.applicantName +
          "? The uploaded document will be deleted.",
      )
    )
      return;
    wait(true);
    fail("");
    try {
      await api.post("/verification/" + doc._id, {
        decision,
        submission: doc.submission,
        confirmed,
        reason,
      });
      setDoc(null);
      notify(
        decision === "approve"
          ? "Instructor approved."
          : "Application rejected.",
      );
      await load();
    } catch (err) {
      fail(message(err));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="panel">
      <h2>Instructor applications</h2>
      {notice && <p role="status">{notice}</p>}
      {!doc ? (
        <>
          <p className="text-sm text-slate-500 mb-4">
            Oldest first · Up to 50 pending applications
          </p>
          {rows?.length ? (
            rows.map((x) => (
              <div key={x._id} className="admin-row">
                <div>
                  <b>{x.applicantName}</b>
                  <small>
                    {x.email} · {x.credential} ·{" "}
                    {new Date(x.submittedAt).toLocaleDateString()}
                  </small>
                </div>
                <button
                  className={action}
                  disabled={busy}
                  onClick={() => review(x)}
                >
                  Review document
                </button>
              </div>
            ))
          ) : (
            <p>{rows ? "No pending applications." : !error && "Loading…"}</p>
          )}
          <button
            className="mt-4 text-blue-700"
            disabled={busy}
            onClick={() => {
              fail("");
              load();
            }}
          >
            Refresh queue
          </button>
        </>
      ) : (
        <form className="grid gap-4 mt-4" onSubmit={decide}>
          <button
            type="button"
            className="justify-self-start text-blue-700"
            disabled={busy}
            onClick={() => {
              setDoc(null);
              fail("");
            }}
          >
            ← Back to applications
          </button>
          <div>
            <strong>{doc.applicantName}</strong> · {doc.email} ·{" "}
            {doc.credential}
          </div>
          <p>
            Compare the name and qualification with the issuing institution’s
            records. If you cannot verify them, request a clearer document. Do
            not download or share this image.
          </p>
          <img
            src={doc.image}
            alt="Submitted credential"
            className="rounded-xl border max-h-[65vh] mx-auto object-contain"
          />
          <label className="flex gap-3 items-start">
            <input
              type="checkbox"
              name="confirmed"
              className="mt-1 size-4 shrink-0"
            />
            I verified the applicant’s name, issuer and qualification.
          </label>
          <label>
            Reason for rejection (visible to the applicant)
            <textarea
              name="reason"
              maxLength={300}
              className={field}
              placeholder="Describe what needs correcting without copying private details."
            />
          </label>
          <div className="flex gap-3 flex-wrap">
            <button value="approve" className={action} disabled={busy}>
              Approve instructor
            </button>
            <button className="danger" value="reject" disabled={busy}>
              Reject application
            </button>
          </div>
        </form>
      )}
      {error && (
        <p className="text-red-700" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
