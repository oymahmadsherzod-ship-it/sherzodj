import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiUrl } from "../lib/api";

type Cert = { student_name: string; language_tg: string; level: string; score: number; issued_at: string; number: string; kind: string };

export function VerifyPage() {
  const { number = "" } = useParams();
  const [cert, setCert] = useState<Cert | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    void fetch(apiUrl(`/public/verify/${number}`)).then(async (response) => {
      if (!response.ok) setMissing(true);
      else setCert(await response.json());
    });
  }, [number]);
  if (missing) return <p>Not found</p>;
  if (!cert) return <p>...</p>;
  return (
    <article className="cert">
      <small>MULTI LANGUAGE MASTER PRO</small>
      <h1>{cert.student_name}</h1>
      <p>{cert.language_tg} · {cert.level}</p>
      <p>{cert.score}% · {cert.issued_at}</p>
      <p>{cert.number}</p>
      <p>Сертификати дохилии платформа. Ин ҳуҷҷати расмии CEFR, IELTS, TOEFL, TORFL, HSK ё Goethe нест.</p>
    </article>
  );
}
