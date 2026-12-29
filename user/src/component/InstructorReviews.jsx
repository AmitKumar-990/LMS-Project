import { useEffect, useState } from "react";
import {
  ArrowLeft,
  RefreshCw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  ShieldCheck,
  Search,
} from "lucide-react";
import Swal from "sweetalert2";
import api from "../axiosInstance";

const button =
  "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 min-h-10 font-medium text-sm disabled:opacity-50";
const primary = button + " bg-blue-700 text-white hover:bg-blue-800";
const outline = button + " border border-slate-300 hover:border-blue-500";
const date = (value) =>
  new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium" });
const errorText = (e) =>
  e.response?.data?.message || "Unable to load applications. Please retry.";
const templates = [
  "Please upload a sharper image with all four corners visible.",
  "Please make sure your profile name matches the name on your credential.",
  "Please provide a credential with a visible issuer and qualification.",
  "Please cover unrelated personal information before resubmitting.",
];

function Viewer({ doc, onReady }) {
  const [zoom, scale] = useState(100),
    [angle, rotate] = useState(0);
  return (
    <div className="min-w-0">
      <div className="flex items-center flex-wrap justify-between gap-2 mb-3">
        <b>{doc.credential}</b>
        <div className="flex gap-1">
          <button
            className={outline}
            aria-label="Zoom out"
            disabled={zoom <= 100}
            onClick={() => scale(zoom - 50)}
          >
            <ZoomOut size={17} />
          </button>
          <button
            className={outline}
            title="Reset view"
            onClick={() => {
              rotate(0);
              scale(100);
            }}
          >
            {zoom}%
          </button>
          <button
            className={outline}
            aria-label="Zoom in"
            disabled={zoom >= 300}
            onClick={() => scale(zoom + 50)}
          >
            <ZoomIn size={17} />
          </button>
          <button
            className={outline}
            aria-label="Rotate clockwise"
            onClick={() => rotate((angle + 90) % 360)}
          >
            <RotateCw size={17} />
          </button>
        </div>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Credential preview"
        className="overflow-auto rounded-xl bg-slate-100 border border-slate-200 max-h-[65vh]"
      >
        <div
          className="aspect-square grid place-items-center"
          style={{ width: zoom + "%" }}
        >
          <img
            src={doc.image}
            onLoad={() => onReady(true)}
            onError={() => onReady(false)}
            alt="Submitted credential"
            className="w-full h-full object-contain min-h-0"
            style={{ transform: "rotate(" + angle + "deg)" }}
          />
        </div>
      </div>
      <p className="mt-3">
        Private document · Do not download or share. The image is removed after
        your decision.
      </p>
    </div>
  );
}

function Review({ doc, onBack, onDone }) {
  const [ready, setReady] = useState(),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [reason, write] = useState(""),
    [mode, choose] = useState("approve");
  const approve = mode === "approve";
  async function decide(e) {
    e.preventDefault();
    const confirmed = new FormData(e.currentTarget).has("confirmed");
    if (!ready || busy) return;
    if (!approve && !reason.trim())
      return fail("Enter a reason for the applicant.");
    const result = await Swal.fire({
      title: approve ? "Grant teaching access?" : "Reject application?",
      text:
        doc.applicantName +
        " · " +
        doc.email +
        ". " +
        (approve
          ? "They can start teaching after signing in again."
          : "They will see your reason and can reapply.") +
        " The document will be deleted.",
      showCancelButton: true,
      focusCancel: true,
      confirmButtonText: approve ? "Confirm approval" : "Confirm rejection",
      confirmButtonColor: approve ? "#1d4ed8" : "#b91c1c",
    });
    if (!result.isConfirmed) return;
    wait(true);
    try {
      await api.post("/verification/" + doc._id, {
        submission: doc.submission,
        decision: mode,
        confirmed,
        reason: approve ? "" : reason.trim(),
      });
      onDone(approve ? "Instructor approved." : "Application rejected.");
    } catch (e) {
      fail(errorText(e));
      wait(false);
    }
  }
  return (
    <>
      <button className={outline + " mb-5"} onClick={onBack} disabled={busy}>
        <ArrowLeft size={16} />
        Back to applications
      </button>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <Viewer doc={doc} onReady={setReady} />
        <form onSubmit={decide} className="min-w-0">
          <h2>{doc.applicantName}</h2>
          <p>{doc.email}</p>
          <p>Submitted {date(doc.submittedAt)}</p>
          <fieldset
            disabled={busy}
            className="mt-5 border-t border-slate-200 grid gap-4 pt-4"
          >
            <legend className="text-sm font-semibold pr-2">
              Review decision
            </legend>
            <div className="flex gap-2">
              {["approve", "reject"].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  className={
                    (mode === value ? primary : outline) + " flex-1 capitalize"
                  }
                  onClick={() => {
                    choose(value);
                    fail("");
                  }}
                >
                  {value[0].toUpperCase() + value.slice(1)}
                </button>
              ))}
            </div>
            {approve ? (
              <>
                <p>
                  Check the original qualification against the issuing
                  institution’s records before granting access.
                </p>
                <label className="flex gap-2 text-sm">
                  <input
                    type="checkbox"
                    required
                    className="size-4 mt-1 shrink-0"
                    name="confirmed"
                  />
                  I verified the applicant’s name, issuer and qualification.
                </label>
              </>
            ) : (
              <>
                <label className="text-sm">
                  Common reasons
                  <select
                    className="block w-full mt-2 p-2 border rounded-lg"
                    value=""
                    onChange={(e) => write(e.target.value)}
                  >
                    <option value="" disabled>
                      Choose a starting point
                    </option>
                    {templates.map((text, i) => (
                      <option key={text} value={text}>
                        {
                          [
                            "Unclear image",
                            "Name mismatch",
                            "Missing details",
                            "Sensitive information",
                          ][i]
                        }
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  Message to applicant
                  <textarea
                    required
                    rows={5}
                    className="w-full p-3 border rounded-lg mt-2"
                    maxLength={300}
                    value={reason}
                    onChange={(e) => write(e.target.value)}
                    placeholder="Explain what to correct. Omit private details."
                  />
                  <span>{reason.length}/300</span>
                </label>
              </>
            )}
            <button
              disabled={!ready || busy}
              className={approve ? primary : button + " bg-red-700 text-white"}
            >
              {busy
                ? "Saving…"
                : approve
                  ? "Approve instructor"
                  : "Reject application"}
            </button>
          </fieldset>
          {ready === false && (
            <div role="alert">
              Image failed to load. Reopen this application.
            </div>
          )}
          {error && (
            <div role="alert" className="text-red-700 mt-3">
              {error}
            </div>
          )}
        </form>
      </div>
    </>
  );
}

export default function InstructorReviews() {
  const [filters, update] = useState({ status: "pending", page: 1, q: "" }),
    [data, setData] = useState(),
    [doc, setDoc] = useState(),
    [error, fail] = useState(""),
    [notice, notify] = useState(""),
    [busy, wait] = useState(false);
  const { status, q } = filters;
  const pending = status === "pending";
  function refresh(changes = {}, note = "") {
    setData(null);
    fail("");
    notify(note);
    setDoc(null);
    update({ ...filters, ...changes });
  }
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await api.get("/verification", {
          params: filters,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setData(result.data);
      } catch (e) {
        if (!controller.signal.aborted) fail(errorText(e));
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters]);
  async function open(id) {
    wait(true);
    fail("");
    try {
      const result = await api.get("/verification/" + id);
      setDoc({ ...result.data, _id: id });
    } catch (e) {
      fail(errorText(e));
    } finally {
      wait(false);
    }
  }
  if (doc)
    return (
      <section className="panel mt-5">
        <Review
          doc={doc}
          onBack={() => refresh()}
          onDone={(note) => refresh({}, note)}
        />
      </section>
    );
  return (
    <section className="panel mt-5">
      <div className="flex items-center flex-wrap justify-between gap-3">
        <h2 className="flex items-center gap-2">
          <ShieldCheck className="text-blue-600" size={22} />
          Instructor applications
        </h2>
        <button className={outline} disabled={busy} onClick={() => refresh()}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3 justify-between my-5">
        <div className="flex flex-wrap gap-1">
          {["pending", "approved", "rejected"].map((value) => (
            <button
              key={value}
              disabled={busy}
              className={(value === status ? primary : button) + " capitalize"}
              aria-pressed={value === status}
              onClick={() => refresh({ status: value, page: 1 })}
            >
              {value[0].toUpperCase() + value.slice(1)}
            </button>
          ))}
        </div>
        <label className="relative w-full sm:w-72">
          <Search size={17} className="absolute left-3 top-3 text-slate-500" />
          <input
            type="search"
            aria-label="Search applications"
            disabled={busy}
            value={q}
            onChange={(e) => refresh({ q: e.target.value, page: 1 })}
            maxLength={100}
            className="w-full rounded-lg py-2 pl-10 pr-2 border border-slate-300"
            placeholder="Name, email or credential"
          />
        </label>
      </div>
      {notice && (
        <div
          role="status"
          className="rounded-lg bg-emerald-50 text-emerald-800 p-3 mb-4"
        >
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="text-red-700">
          {error}
        </div>
      )}
      {data ? (
        <>
          <p className="mb-3">
            {data.total} {data.total === 1 ? "application" : "applications"} ·{" "}
            {pending ? "Oldest first" : "Latest decisions first"}
          </p>
          {!data.rows.length && (
            <div className="text-center py-10">
              {q
                ? "No matching applications."
                : "No " + status + " applications."}
            </div>
          )}
          {data.rows.map((x) => (
            <div
              key={x._id}
              className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_10rem] items-center border-t border-slate-200 py-5"
            >
              <div>
                <b>{x.applicantName}</b>
                <p>{x.email}</p>
              </div>
              <div>
                <span className="badge">{x.credential}</span>
                <p className="mt-1">Submitted {date(x.submittedAt)}</p>
              </div>
              {pending ? (
                <button
                  className={primary}
                  disabled={busy}
                  onClick={() => open(x._id)}
                >
                  Review document
                </button>
              ) : (
                <div>
                  <b>{date(x.reviewedAt)}</b>
                  <p>By {x.reviewedBy?.name || "Administrator"}</p>
                </div>
              )}
              {x.reviewReason && (
                <p className="col-span-full">Reason · {x.reviewReason}</p>
              )}
            </div>
          ))}
          {data.pages > 1 && (
            <div className="flex flex-wrap gap-3 items-center justify-between border-t pt-4">
              <button
                className={outline}
                disabled={busy || data.page === 1}
                onClick={() => refresh({ page: data.page - 1 })}
              >
                Previous
              </button>
              Page {data.page} of {data.pages}
              <button
                className={outline}
                disabled={busy || data.page === data.pages}
                onClick={() => refresh({ page: data.page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        !error && <p role="status">Loading applications…</p>
      )}
    </section>
  );
}
