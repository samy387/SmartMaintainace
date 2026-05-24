import React from 'react';

interface SensorGaugeProps {
  value: number;
  min: number;
  max: number;
  label: string;
  unit: string;
  color?: string;
}

const SensorGauge: React.FC<SensorGaugeProps> = ({ value, min, max, label, unit, color }) => {
  const percentage = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const rotation = (percentage / 100) * 180 - 90; // -90 to 90 degrees for semi-circle

  // Determine color based on "danger" levels if no color provided
  const getStatusColor = () => {
    if (color) return color;
    if (percentage > 85 || percentage < 15) return '#ef4444'; // Red
    if (percentage > 70 || percentage < 30) return '#f59e0b'; // Amber
    return '#10b981'; // Green
  };

  const statusColor = getStatusColor();

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-slate-800/40 backdrop-blur-md rounded-2xl border border-white/5 hover:border-white/10 transition-all group overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      
      <div className="relative w-32 h-20 mb-2">
        {/* Background Track */}
        <svg viewBox="0 0 100 50" className="w-full h-full">
          <path
            d="M 10 45 A 40 40 0 0 1 90 45"
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Progress Track */}
          <path
            d="M 10 45 A 40 40 0 0 1 90 45"
            fill="none"
            stroke={statusColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="125.6"
            strokeDashoffset={125.6 - (percentage / 100) * 125.6}
            className="transition-all duration-1000 ease-out"
            style={{ filter: `drop-shadow(0 0 6px ${statusColor}80)` }}
          />
        </svg>
        
        {/* Needle or Center Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <span className="text-2xl font-black text-white tracking-tighter" style={{ color: statusColor }}>
            {typeof value === 'number' ? value.toFixed(1) : value}
          </span>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest -mt-1">{unit}</span>
        </div>
      </div>
      
      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">{label}</h4>
      
      {/* Min/Max indicators */}
      <div className="flex justify-between w-full mt-2 px-1 text-[8px] font-mono text-slate-500">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
};

export default SensorGauge;
