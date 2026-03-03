import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { getFrontendConfig } from '../config';

interface PatientSummary {
  id: string;
  label: string;
}

interface RecommendationSummary {
  id: string;
  patientId: string;
  state: string;
  createdAt: string;
}

export const NurseDashboard: React.FC = () => {
  const { accessToken } = useAuth();
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationSummary[]>([]);

  useEffect(() => {
    if (!accessToken) return;
    const cfg = getFrontendConfig();
    const fetchData = async () => {
      const headers = { Authorization: `Bearer ${accessToken}` };
      const [pResp, rResp] = await Promise.all([
        fetch(`${cfg.apiBaseUrl}/patients`, { headers }),
        fetch(`${cfg.apiBaseUrl}/recommendations?nurseView=true`, { headers }),
      ]);
      if (pResp.ok) {
        const body = (await pResp.json()) as { patients: PatientSummary[] };
        setPatients(body.patients);
      }
      if (rResp.ok) {
        const body = (await rResp.json()) as {
          recommendations: RecommendationSummary[];
        };
        setRecommendations(body.recommendations);
      }
    };
    void fetchData();
  }, [accessToken]);

  return (
    <div>
      <h1>Nurse Dashboard</h1>
      <section>
        <h2>Patients</h2>
        <ul>
          {patients.map((p) => (
            <li key={p.id}>{p.label}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Recommendations</h2>
        <ul>
          {recommendations.map((r) => (
            <li key={r.id}>
              <span>{r.patientId}</span> – <span>{r.state}</span> –{' '}
              <time>{new Date(r.createdAt).toLocaleString()}</time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

