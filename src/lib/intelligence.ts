import { supabase } from './supabase';
import { normalizeIdentifier, normalizeUpi, normalizePhone, normalizeUrl } from './identifiers';
import { scoreIdentifierMatches, riskCategoryFor, buildNoMatchResult } from './riskEngine';
import type { IdentifierRow, IncidentMatch, IdentifierType, RiskResult, ExtractedData } from './types';

async function upsertIdentifier(
  type: IdentifierType,
  normalized: string,
  display: string,
  source = 'user',
): Promise<IdentifierRow> {
  const { data: existing } = await supabase
    .from('identifiers')
    .select('*')
    .eq('normalized', normalized)
    .maybeSingle();
  if (existing) {
    await supabase.from('identifiers').update({ last_seen: new Date().toISOString() }).eq('id', existing.id);
    return existing as IdentifierRow;
  }
  const { data, error } = await supabase
    .from('identifiers')
    .insert({ type, normalized, display, source })
    .select()
    .single();
  if (error) throw error;
  return data as IdentifierRow;
}

export async function linkIdentifierToIncident(
  incidentId: string,
  type: IdentifierType,
  raw: string,
  source: string,
): Promise<IdentifierRow | null> {
  const norm = normalizeIdentifier(raw, type);
  if (!norm.valid || !norm.normalized) return null;
  const identifier = await upsertIdentifier(type, norm.normalized, norm.display, source);
  const { error } = await supabase
    .from('incident_identifiers')
    .upsert(
      { incident_id: incidentId, identifier_id: identifier.id, source },
      { onConflict: 'incident_id,identifier_id', ignoreDuplicates: true },
    );
  if (error) throw error;
  return identifier;
}

export async function getMatchesForIdentifier(identifierId: string): Promise<IncidentMatch[]> {
  const { data, error } = await supabase
    .from('incident_identifiers')
    .select(
      `source, created_at,
       incidents!inner(id, title, category, created_at, amount, status)`,
    )
    .eq('identifier_id', identifierId);
  if (error) throw error;
  return (data ?? [])
    .filter((row: any) => row.incidents)
    .map((row: any) => ({
      id: row.incidents.id,
      title: row.incidents.title,
      category: row.incidents.category,
      created_at: row.incidents.created_at,
      amount: row.incidents.amount,
      link_source: row.source,
    }));
}

export async function recordHistoricalMatch(params: {
  identifierId: string | null;
  checkedValue: string;
  checkedType: IdentifierType;
  matchingIncidentCount: number;
  riskScore: number;
  riskCategory: string;
}): Promise<void> {
  const { error } = await supabase.from('historical_matches').insert({
    identifier_id: params.identifierId,
    checked_value: params.checkedValue,
    checked_type: params.checkedType,
    matching_incident_count: params.matchingIncidentCount,
    risk_score: params.riskScore,
    risk_category: params.riskCategory,
  });
  if (error) throw error;
}

export async function audit(action: string, entity?: string, entityId?: string, details?: Record<string, unknown>): Promise<void> {
  await supabase.from('audit_logs').insert({ action, entity, entity_id: entityId, details: details ?? {} });
}

async function checkIdentifier(
  raw: string,
  type: 'upi' | 'phone' | 'url',
): Promise<{ result: RiskResult; identifierId: string | null }> {
  const norm =
    type === 'upi' ? normalizeUpi(raw) : type === 'phone' ? normalizePhone(raw) : normalizeUrl(raw);
  if (!norm.valid) {
    return {
      result: {
        score: 0,
        category: 'LOW',
        reasons: [{ label: 'Invalid input', detail: norm.error ?? 'Invalid input.', weight: 0 }],
        recommendations: [],
        limitations: [],
        matches: [],
        noMatches: true,
        input: raw,
        inputType: type,
        verificationStatus: 'invalid',
      },
      identifierId: null,
    };
  }

  const identifier = await upsertIdentifier(type, norm.normalized, norm.display, 'check');
  const matches = await getMatchesForIdentifier(identifier.id);
  const userEntered = matches.some((m) => m.link_source === 'user');
  const { score, factors } = scoreIdentifierMatches({
    matchingIncidentCount: matches.length,
    matchingIncidents: matches,
    verificationStatus: identifier.verification_status,
    userEnteredSource: userEntered,
  });

  const { error: updateError } = await supabase
    .from('identifiers')
    .update({ verification_status: matches.length > 0 ? 'reported' : 'unverified' })
    .eq('id', identifier.id);
  if (updateError) throw updateError;

  await recordHistoricalMatch({
    identifierId: identifier.id,
    checkedValue: norm.normalized,
    checkedType: type,
    matchingIncidentCount: matches.length,
    riskScore: score,
    riskCategory: riskCategoryFor(score),
  });

  return {
    result: {
      score,
      category: riskCategoryFor(score),
      reasons: factors,
      recommendations:
        matches.length > 0
          ? [
              'Do not proceed with any payment or information sharing involving this identifier.',
              'If you have already interacted with it, gather your records (screenshots, transaction references) before doing anything else.',
              'Consider reporting to your bank and the national cybercrime reporting channels for your country.',
            ]
          : [
              'No historical reports were found, but absence of reports never guarantees safety.',
              'Verify the request independently through official channels before paying anyone.',
              'Never share OTPs, PINs, passwords or card details, whatever the urgency claimed.',
            ],
      limitations: [
        'Risk scores are prototype indicators produced by configurable rules. They are not statistically validated probabilities.',
        'A report only shows that an identifier appeared in a past complaint. It does not establish who currently controls the identifier or who is responsible for anything.',
        'No prediction can be made about any person. TRUSTNET AI never labels an individual as a fraudster; it only summarises what recorded incidents contain.',
      ],
      matches,
      noMatches: matches.length === 0,
      input: norm.display,
      inputType: type,
      verificationStatus: matches.length > 0 ? 'reported' : 'unverified',
    },
    identifierId: identifier.id,
  };
}

export const checkUpi = (raw: string) => checkIdentifier(raw, 'upi');
export const checkPhone = (raw: string) => checkIdentifier(raw, 'phone');
export const checkUrl = (raw: string) => checkIdentifier(raw, 'url');

export async function refreshRelationshipsForIncident(incidentId: string): Promise<void> {
  const { data: links, error } = await supabase
    .from('incident_identifiers')
    .select('identifier_id')
    .eq('incident_id', incidentId);
  if (error) throw error;
  const ids = (links ?? []).map((l: any) => l.identifier_id as string);
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const [a, b] = ids[i] < ids[j] ? [ids[i], ids[j]] : [ids[j], ids[i]];
      const { data: existing } = await supabase
        .from('relationships')
        .select('id, incident_count')
        .eq('source_identifier_id', a)
        .eq('target_identifier_id', b)
        .maybeSingle();
      if (existing) {
        await supabase
          .from('relationships')
          .update({ incident_count: (existing as any).incident_count + 1 })
          .eq('id', (existing as any).id);
      } else {
        await supabase.from('relationships').insert({
          source_identifier_id: a,
          target_identifier_id: b,
          incident_count: 1,
        });
      }
    }
  }
}

export async function extractAndLinkEvidence(
  incidentId: string,
  data: ExtractedData,
  source: string,
): Promise<{ linked: string[] }> {
  const linked: string[] = [];
  for (const upi of data.upi_ids) {
    const row = await linkIdentifierToIncident(incidentId, 'upi', upi, source);
    if (row) linked.push(row.normalized);
  }
  for (const phone of data.phones) {
    const row = await linkIdentifierToIncident(incidentId, 'phone', phone, source);
    if (row) linked.push(row.normalized);
  }
  for (const url of data.urls) {
    const row = await linkIdentifierToIncident(incidentId, 'url', url, source);
    if (row) linked.push(row.normalized);
  }
  for (const email of data.emails) {
    const row = await linkIdentifierToIncident(incidentId, 'email', email, source);
    if (row) linked.push(row.normalized);
  }
  if (linked.length > 0) {
    await refreshRelationshipsForIncident(incidentId);
  }
  return { linked };
}
