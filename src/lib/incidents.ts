import { supabase } from './supabase';
import type { EvidenceRow, IncidentRow, IdentifierRow } from './types';

export interface IncidentInput {
  title: string;
  description: string;
  category: string;
  incident_date: string | null;
  incident_time: string | null;
  transaction_date: string | null;
  amount: string | null;
  payment_method: string | null;
  bank_provider: string | null;
  reference_number: string | null;
  suspected_phone: string | null;
  suspected_upi: string | null;
  suspected_url: string | null;
  additional_details: string | null;
}

export async function createIncident(input: IncidentInput): Promise<IncidentRow> {
  const { data, error } = await supabase
    .from('incidents')
    .insert({
      ...input,
      amount: input.amount ? parseFloat(input.amount) : null,
    })
    .select()
    .single();
  if (error) throw error;
  return data as IncidentRow;
}

export async function listIncidents(): Promise<IncidentRow[]> {
  const { data, error } = await supabase.from('incidents').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as IncidentRow[];
}

export async function getIncident(id: string): Promise<IncidentRow | null> {
  const { data } = await supabase.from('incidents').select('*').eq('id', id).maybeSingle();
  return (data as IncidentRow) ?? null;
}

export async function getIncidentEvidence(incidentId: string): Promise<EvidenceRow[]> {
  const { data, error } = await supabase
    .from('evidence')
    .select('*')
    .eq('incident_id', incidentId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as EvidenceRow[];
}

export async function getIncidentIdentifiers(incidentId: string): Promise<{ identifier: IdentifierRow; source: string }[]> {
  const { data, error } = await supabase
    .from('incident_identifiers')
    .select('source, identifiers(*)')
    .eq('incident_id', incidentId);
  if (error) throw error;
  return (data ?? [])
    .filter((row: any) => row.identifiers)
    .map((row: any) => ({ identifier: row.identifiers as IdentifierRow, source: row.source }));
}

export async function getRelatedIncidents(incidentId: string): Promise<IncidentRow[]> {
  const links = await getIncidentIdentifiers(incidentId);
  const identifierIds = links.map((l) => l.identifier.id);
  if (identifierIds.length === 0) return [];
  const { data, error } = await supabase
    .from('incident_identifiers')
    .select('incident_id')
    .in('identifier_id', identifierIds)
    .neq('incident_id', incidentId);
  if (error) throw error;
  const relatedIds = Array.from(new Set((data ?? []).map((r: any) => r.incident_id as string)));
  if (relatedIds.length === 0) return [];
  const { data: incidents } = await supabase.from('incidents').select('*').in('id', relatedIds);
  return (incidents ?? []) as IncidentRow[];
}

export interface TimelineEvent {
  at: string;
  label: string;
  source: string;
}

export function buildTimeline(incident: IncidentRow, evidence: EvidenceRow[]): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  const iso = (d: string | null, t: string | null): string | null => {
    if (!d) return null;
    return t ? `${d}T${t.length === 5 ? `${t}:00` : t}` : `${d}T00:00:00`;
  };
  const incidentAt = iso(incident.incident_date, incident.incident_time);
  if (incidentAt) events.push({ at: incidentAt, label: 'Incident occurred', source: 'User-provided timestamp' });
  const txAt = iso(incident.transaction_date, incident.incident_time);
  if (txAt && txAt !== incidentAt) events.push({ at: txAt, label: 'Transaction date recorded', source: 'User-provided timestamp' });

  for (const ev of evidence) {
    for (const d of ev.extracted_data?.dates ?? []) {
      const parsed = parseDate(d);
      if (parsed) {
        events.push({ at: parsed, label: `Date "${d}" found in ${ev.filename}`, source: 'Evidence-extracted timestamp' });
      }
    }
    events.push({ at: ev.created_at, label: `Evidence uploaded: ${ev.filename}`, source: 'Evidence upload timestamp' });
  }

  return events.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

function parseDate(d: string): string | null {
  const isoMatch = d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00`;
  const dmy = d.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (dmy) {
    const day = parseInt(dmy[1], 10);
    const month = parseInt(dmy[2], 10);
    const year = dmy[3].length === 2 ? 2000 + parseInt(dmy[3], 10) : parseInt(dmy[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T00:00:00`;
    }
  }
  return null;
}

export async function deleteIncident(incident: IncidentRow): Promise<void> {
  const evidence = await getIncidentEvidence(incident.id);
  if (evidence.length > 0) {
    const paths = evidence.map((e) => e.storage_path);
    const { error: storageError } = await supabase.storage.from('evidence').remove(paths);
    if (storageError) throw storageError;
  }
  const { error } = await supabase.from('incidents').delete().eq('id', incident.id);
  if (error) throw error;
}
