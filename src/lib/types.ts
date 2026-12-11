export type IdentifierType = 'upi' | 'phone' | 'url' | 'email' | 'other';

export type RiskCategory = 'LOW' | 'MODERATE' | 'HIGH' | 'VERY HIGH';

export interface RiskFactor {
  label: string;
  detail: string;
  weight: number;
}

export interface IncidentMatch {
  id: string;
  title: string;
  category: string;
  created_at: string;
  amount: number | null;
  link_source: string;
}

export interface RiskResult {
  score: number;
  category: RiskCategory;
  reasons: RiskFactor[];
  recommendations: string[];
  limitations: string[];
  matches: IncidentMatch[];
  noMatches: boolean;
  input: string;
  inputType: IdentifierType;
  verificationStatus: string;
}

export interface IdentifierRow {
  id: string;
  type: IdentifierType;
  normalized: string;
  display: string;
  verification_status: string;
  source: string;
  first_seen: string;
  last_seen: string;
}

export interface IncidentRow {
  id: string;
  user_id: string | null;
  title: string;
  description: string;
  category: string;
  incident_date: string | null;
  incident_time: string | null;
  transaction_date: string | null;
  amount: number | null;
  payment_method: string | null;
  bank_provider: string | null;
  reference_number: string | null;
  suspected_phone: string | null;
  suspected_upi: string | null;
  suspected_url: string | null;
  additional_details: string | null;
  status: string;
  created_at: string;
  is_synthetic: boolean;
}

export interface EvidenceRow {
  id: string;
  incident_id: string;
  filename: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  status: string;
  extracted_text: string | null;
  extracted_data: ExtractedData | null;
  error: string | null;
  created_at: string;
}

export interface ExtractedData {
  upi_ids: string[];
  phones: string[];
  urls: string[];
  emails: string[];
  references: string[];
  dates: string[];
  amounts: string[];
}

export interface GraphNode {
  id: string;
  kind: 'incident' | 'identifier';
  label: string;
  subtype: IdentifierType | 'incident';
}

export interface GraphEdge {
  source: string;
  target: string;
  kind: 'incident-identifier' | 'co-occurrence';
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export const RISK_BANDS = [
  { category: 'LOW' as const, min: 0, max: 29, color: '#34d399' },
  { category: 'MODERATE' as const, min: 30, max: 59, color: '#fbbf24' },
  { category: 'HIGH' as const, min: 60, max: 79, color: '#fb923c' },
  { category: 'VERY HIGH' as const, min: 80, max: 100, color: '#f87171' },
];

export const NO_MATCH_MESSAGE =
  'No matching reports found in the available sources checked. This does not guarantee that the identifier is safe.';
