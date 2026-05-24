import React, { useMemo } from 'react';

interface CorrelationHeatmapProps {
  data: any[];
  features: string[];
}

const CorrelationHeatmap: React.FC<CorrelationHeatmapProps> = ({ data, features }) => {
  const correlations = useMemo(() => {
    if (!data || data.length < 2 || !features || features.length === 0) return null;

    const n = data.length;
    const matrix: number[][] = [];

    // Filter out features that don't exist or aren't numeric in data
    const validFeatures = features.filter(f => typeof data[0][f] === 'number');

    validFeatures.forEach((f1, i) => {
      matrix[i] = [];
      validFeatures.forEach((f2, j) => {
        if (i === j) {
          matrix[i][j] = 1;
        } else if (i > j) {
          matrix[i][j] = matrix[j][i];
        } else {
          // Calculate Pearson correlation
          const vals1 = data.map(d => d[f1] || 0);
          const vals2 = data.map(d => d[f2] || 0);
          
          const mean1 = vals1.reduce((a, b) => a + b, 0) / n;
          const mean2 = vals2.reduce((a, b) => a + b, 0) / n;
          
          let num = 0;
          let den1 = 0;
          let den2 = 0;
          
          for (let k = 0; k < n; k++) {
            const d1 = vals1[k] - mean1;
            const d2 = vals2[k] - mean2;
            num += d1 * d2;
            den1 += d1 * d1;
            den2 += d2 * d2;
          }
          
          const r = num / (Math.sqrt(den1 * den2) || 1);
          matrix[i][j] = r;
        }
      });
    });

    return { matrix, labels: validFeatures };
  }, [data, features]);

  if (!correlations) return null;

  const getColor = (val: number) => {
    // val is -1 to 1
    // SentinelAI uses green for positive (1.0 = #10b981) and blue for negative
    if (val > 0) {
      const opacity = Math.abs(val);
      return `rgba(16, 185, 129, ${opacity})`;
    } else {
      const opacity = Math.abs(val);
      return `rgba(59, 130, 246, ${opacity})`;
    }
  };

  return (
    <div className="bg-slate-800/40 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl overflow-hidden">
      <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="p-1.5 bg-sky-500/20 rounded-lg">🔗</span>
        Feature Correlation Matrix
      </h3>
      
      <div className="overflow-x-auto">
        <div className="min-w-[600px]">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-[10px] text-slate-500 text-left">Pearson Correlation</th>
                {correlations.labels.map(label => (
                  <th key={label} className="p-2 text-[10px] text-slate-400 font-bold uppercase tracking-tighter whitespace-nowrap text-center origin-bottom -rotate-45 h-20 align-bottom">
                    {label.replace('_', ' ')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {correlations.labels.map((rowLabel, i) => (
                <tr key={rowLabel}>
                  <td className="p-2 text-[11px] text-slate-300 font-bold uppercase tracking-tight whitespace-nowrap border-b border-white/5">
                    {rowLabel.replace('_', ' ')}
                  </td>
                  {correlations.matrix[i].map((val, j) => (
                    <td 
                      key={`${i}-${j}`} 
                      className="p-0 border border-slate-900/50"
                      style={{ backgroundColor: getColor(val) }}
                    >
                      <div className="w-12 h-12 flex items-center justify-center group cursor-pointer relative">
                        <span className="text-[10px] font-mono text-white opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          {val.toFixed(2)}
                        </span>
                        <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      
      <div className="mt-6 flex items-center justify-center gap-8">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-blue-500" />
          <span className="text-[10px] text-slate-400 font-mono">-1 (Negative)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-slate-700" />
          <span className="text-[10px] text-slate-400 font-mono">0 (Neutral)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded bg-emerald-500" />
          <span className="text-[10px] text-slate-400 font-mono">+1 (Positive)</span>
        </div>
      </div>
    </div>
  );
};

export default CorrelationHeatmap;
