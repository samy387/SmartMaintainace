import { Wrench } from "lucide-react";

interface ProfessionalLoaderProps {
  text?: string;
  subtext?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ProfessionalLoader({ 
  text = "SmartMaint AI", 
  subtext = "Loading...",
  size = 'md'
}: ProfessionalLoaderProps) {
  const sizes = {
    sm: { container: 'w-12 h-12', inner: 'w-8 h-8', wrench: 20, border: '2px' },
    md: { container: 'w-16 h-16', inner: 'w-10 h-10', wrench: 24, border: '3px' },
    lg: { container: 'w-20 h-20', inner: 'w-14 h-14', wrench: 28, border: '3px' }
  };
  
  const s = sizes[size];

  return (
    <div className="flex flex-col items-center justify-center gap-4">
      {/* Wrench Icon Container */}
      <div className="relative">
        {/* Outer glow ring */}
        <div 
          className={`${s.container} rounded-full flex items-center justify-center`}
          style={{ 
            background: 'linear-gradient(135deg, rgba(139,92,246,0.2) 0%, rgba(99,102,241,0.2) 100%)', 
            border: `2px solid rgba(139,92,246,0.3)`, 
            boxShadow: '0 0 30px rgba(139,92,246,0.3)'
          }}
        >
          {/* Inner container */}
          <div 
            className={`${s.inner} rounded-full flex items-center justify-center`}
            style={{ 
              background: 'linear-gradient(135deg, rgba(139,92,246,0.4) 0%, rgba(99,102,241,0.4) 100%)'
            }}
          >
            <Wrench 
              size={s.wrench} 
              className="text-white" 
              style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }} 
            />
          </div>
        </div>
        
        {/* Spinning indicator */}
        <div 
          className="absolute inset-0 rounded-full border-2 border-transparent border-t-purple-400 animate-spin" 
          style={{ borderWidth: s.border }} 
        />
      </div>

      {/* Loading Text */}
      <div className="text-center">
        <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
          {text}
        </h2>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{subtext}</p>
      </div>

      {/* Progress dots */}
      <div className="flex gap-2">
        <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  );
}

// Inline loader for smaller spaces
export function InlineLoader({ text }: { text?: string }) {
  return (
    <div className="flex items-center justify-center gap-3">
      <div className="relative w-8 h-8">
        <div 
          className="absolute inset-0 rounded-full flex items-center justify-center"
          style={{ 
            background: 'linear-gradient(135deg, rgba(139,92,246,0.3) 0%, rgba(99,102,241,0.3) 100%)', 
            border: '1px solid rgba(139,92,246,0.4)'
          }}
        >
          <Wrench size={16} className="text-white" />
        </div>
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-purple-400 animate-spin" />
      </div>
      {text && <span className="text-sm text-slate-400">{text}</span>}
    </div>
  );
}
