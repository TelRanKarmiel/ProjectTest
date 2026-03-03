import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { getFrontendConfig } from '../config';

interface RecommendationForDoctor {
  id: string;
  patientId: string;
  summary: string;
}

export const DoctorDashboard: React.FC = () => {
  const { accessToken } = useAuth();
  const [pending, setPending] = useState<RecommendationForDoctor[]>([]);
  const [submitting, setSubmitting] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    const cfg = getFrontendConfig();
    const fetchPending = async () => {
      const resp = await fetch(
        `${cfg.apiBaseUrl}/recommendations?doctorView=true`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      if (resp.ok) {
        const body = (await resp.json()) as {
          recommendations: RecommendationForDoctor[];
        };
        setPending(body.recommendations);
      }
    };
    void fetchPending();
  }, [accessToken]);

  const act = async (id: string, decision: 'APPROVED' | 'DECLINED') => {
    if (!accessToken) return;
    setSubmitting(id);
    const cfg = getFrontendConfig();
    const resp = await fetch(
      `${cfg.apiBaseUrl}/recommendations/${encodeURIComponent(id)}/doctor-decision`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ decision }),
      },
    );
    if (resp.ok) {
      setPending((cur) => cur.filter((r) => r.id !== id));
    }
    setSubmitting(null);
  };

  return (
    <div>
      <h1>Doctor Dashboard</h1>
      <section>
        <h2>Pending Recommendations</h2>
        {pending.length === 0 ? (
          <p>No pending recommendations.</p>
        ) : (
          <ul>
            {pending.map((r) => (
              <li key={r.id}>
                <div>{r.summary}</div>
                <button
                  type="button"
                  onClick={() => void act(r.id, 'APPROVED')}
                  disabled={submitting === r.id}
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => void act(r.id, 'DECLINED')}
                  disabled={submitting === r.id}
                >
                  Decline
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

