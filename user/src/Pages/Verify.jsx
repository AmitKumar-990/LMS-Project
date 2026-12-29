import { useParams } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { BadgeCheck, GraduationCap, Printer } from "lucide-react";
import api from "../axiosInstance";
import "./certificate.css";

export default function Verify() {
  const { code } = useParams();
  const [result, set] = useState();
  const paper = useRef(null);
  useEffect(() => {
    const fit = () => {
      const el = paper.current;
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      if (width && height)
        el.style.setProperty(
          "--print-width",
          Math.min(265, (188 * width) / height) + "mm",
        );
    };
    window.addEventListener("beforeprint", fit);
    return () => window.removeEventListener("beforeprint", fit);
  }, []);
  useEffect(() => {
    let active = true;
    api
      .get("/learning/verify/" + code)
      .then((r) => active && set({ ...r.data, id: code }))
      .catch(() => active && set({ id: code, error: true }));
    return () => {
      active = false;
    };
  }, [code]);
  if (result?.id !== code || result.error)
    return (
      <main className="p-12 text-center" role="status">
        {result?.error
          ? "Certificate could not be verified."
          : "Verifying certificate…"}
      </main>
    );
  const date = new Date(result.issued).toLocaleDateString("en-US", {
    timeZone: "Asia/Kolkata",
    dateStyle: "long",
  });
  return (
    <main className="certificate-page">
      <style>{"@page {size:A4 landscape;margin:8mm}"}</style>
      <div className="certificate-bar">
        <a href="/home">Get-Skillz</a>
        <span className="flex items-center gap-2">
          <BadgeCheck size={19} /> Verified
        </span>
        <button onClick={() => window.print()}>
          <Printer size={17} /> Print or save PDF
        </button>
      </div>
      <div className="paper-wrap" ref={paper}>
        <article className="certificate-paper">
          <div className="cert-brand">
            <GraduationCap />
            Get-Skill<span>z</span>
          </div>
          <h1>
            Course completion
            <br />
            certificate
          </h1>
          <p>This is to certify that</p>
          <h2>{result.student}</h2>
          <p>has successfully completed the online course</p>
          <h3>{result.title}</h3>
          <div className="cert-details">
            <div>
              <strong>Date of completion</strong>
              <br />
              {date}
            </div>
            <div>
              <strong>{result.instructor || "Get-Skillz"}</strong>
              <br />
              {result.instructor ? "Instructor" : "Issued by"}
            </div>
          </div>
          <p className="cert-motto">
            Unlock Your Potential. Learn Any Skill. Anywhere, Anytime.
          </p>
          <a className="cert-url" href={"/verify/" + code}>
            {location.origin}/verify/{code}
          </a>
          <BadgeCheck className="cert-seal" />
        </article>
      </div>
    </main>
  );
}
