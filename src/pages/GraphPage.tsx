import { useEffect, useState } from 'react';
import { Loader2, Orbit, Info } from 'lucide-react';
import { getGraphData } from '@/lib/graph';
import { FraudGraph } from '@/components/FraudGraph';
import { useToast } from '@/components/Toast';
import type { GraphData } from '@/lib/types';

export default function GraphPage() {
  const [data, setData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    (async () => {
      try {
        setData(await getGraphData());
      } catch (err) {
        toast('error', err instanceof Error ? `Could not load the graph: ${err.message}` : 'Could not load the graph.');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4">
        <Orbit size={34} className="text-cyan-400 animate-pulse-slow" />
        <p className="text-sm text-slate-500">Building intelligence network from the database...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Fraud Intelligence Graph</h1>
        <p className="mt-1 text-sm text-slate-400 max-w-2xl">
          An interactive 3D network of incidents and identifiers. Nodes glow in the colour of their type; lines connect
          incidents to their identifiers and identifiers that co-occur in the same incident.
        </p>
      </div>

      {data && <FraudGraph data={data} />}

      <div className="card p-5 flex items-start gap-3">
        <Info size={16} className="text-slate-500 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-500 leading-relaxed">
          Drag to rotate, scroll to zoom, right-drag to pan. Click a node to highlight its connections and read its
          details. Edges are created whenever the same normalised identifier appears in multiple incident records. A
          shared identifier connection only indicates a match in available records; it does not establish identity,
          coordination or guilt.
        </p>
      </div>
    </div>
  );
}
