export type RoleStatus = 'confirmed' | 'tbc' | 'tbd' | 'potential';

export interface Role {
  id: string;
  name: string;
  title: string;
  division: string;
  reportsTo: string | null;
  status: RoleStatus;
  color: string;
  notes: string;
  responsibilities: string[];
}

export interface AnalysisResult {
  score: number;
  summary: string;
  coverage: Array<{ domain: string; status: 'covered' | 'partial' | 'gap'; who: string }>;
  gaps: Array<{ area: string; priority: 'critical' | 'high' | 'medium' | 'low'; detail: string; fix: string }>;
  overlaps: Array<{ area: string; roles: string[]; fix: string }>;
  risks: Array<{ risk: string; level: 'high' | 'medium' | 'low' }>;
  actions: Array<{ when: 'immediate' | 'near-term' | 'future'; what: string }>;
  at?: string;
  error?: boolean;
}
