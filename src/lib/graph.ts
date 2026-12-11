import { supabase } from './supabase';
import type { GraphData } from './types';

export async function getGraphData(): Promise<GraphData> {
  const [incidentLinksRes, relationshipsRes] = await Promise.all([
    supabase
      .from('incident_identifiers')
      .select('incident_id, identifier_id, identifiers(type, display), incidents(title)'),
    supabase.from('relationships').select('source_identifier_id, target_identifier_id'),
  ]);

  if (incidentLinksRes.error) throw incidentLinksRes.error;

  const links = (incidentLinksRes.data ?? []) as any[];
  const rels = (relationshipsRes.data ?? []) as any[];

  const nodes: GraphData['nodes'] = [];
  const edges: GraphData['edges'] = [];
  const seenIncidents = new Map<string, string>();
  const seenIdentifiers = new Map<string, { id: string; type: string; display: string }>();

  for (const link of links) {
    if (!seenIncidents.has(link.incident_id)) {
      const title = link.incidents?.title ?? 'Incident';
      seenIncidents.set(link.incident_id, title);
      nodes.push({ id: `incident:${link.incident_id}`, kind: 'incident', label: title, subtype: 'incident' });
    }
    const ident = link.identifiers;
    if (!ident) continue;
    if (!seenIdentifiers.has(link.identifier_id)) {
      seenIdentifiers.set(link.identifier_id, { id: link.identifier_id, type: ident.type, display: ident.display });
      nodes.push({ id: `identifier:${link.identifier_id}`, kind: 'identifier', label: ident.display, subtype: ident.type });
    }
    edges.push({ source: `incident:${link.incident_id}`, target: `identifier:${link.identifier_id}`, kind: 'incident-identifier' });
  }

  for (const rel of rels) {
    if (seenIdentifiers.has(rel.source_identifier_id) && seenIdentifiers.has(rel.target_identifier_id)) {
      edges.push({
        source: `identifier:${rel.source_identifier_id}`,
        target: `identifier:${rel.target_identifier_id}`,
        kind: 'co-occurrence',
      });
    }
  }

  return { nodes, edges };
}
