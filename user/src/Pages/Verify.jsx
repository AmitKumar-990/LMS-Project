import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../axiosInstance";
export default function Verify() {
  const { code } = useParams(),
    [result, set] = useState();
  useEffect(() => {
    let active = true;
    api
      .get("/learning/verify/" + code)
      .then((r) => active && set(r.data))
      .catch(() => active && set(null));
    return () => {
      active = false;
    };
  }, [code]);
  return (
    <main className="tools mx-auto max-w-xl my-16 p-8">
      <a href="/">Get-Skillz</a>
      {result ? (
        <>
          <h1>Verified certificate</h1>
          <h2>{result.student}</h2>
          <p>
            Passed {result.title} on{" "}
            {new Date(result.issued).toLocaleDateString()}
          </p>
        </>
      ) : (
        <p>
          {result === null
            ? "Certificate could not be verified."
            : "Verifying…"}
        </p>
      )}
    </main>
  );
}
