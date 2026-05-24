import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Brain, AlertTriangle, Shield, TrendingDown, Clock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { RadialBarChart, RadialBar, ResponsiveContainer } from 'recharts';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';
import { InlineLoader } from '../components/ProfessionalLoader';

export default function PredictionScreen() {
  const { t, theme } = useAppContext();
  const { id } = useParams();
  const navigate = useNavigate();
  const [predictions, setPredictions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#64748b';

  const getToken = () => getStoredAccessToken();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/get_predictions/${id}`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        if (res.ok) {
          const data = await res.json();
          setPredictions(data.data || []);
        }
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    fetchData();
  }, [id]);

  const latest = predictions[predictions.length - 1] || {};
  const healthScore = latest.health_score ?? 0;
  const rul = latest.rul ?? latest.remaining_useful_life ?? Math.round(healthScore * 0.9);
  const riskDetected = healthScore < 75;
  const riskLevel = healthScore < 60 ? t('critical') : healthScore < 75 ? t('warning') : t('no_risk');
  const riskColor = healthScore < 60 ? '#ef4444' : healthScore < 75 ? '#f59e0b' : '#10b981';

  const radarData = [{ name: t('health_score_label'), value: healthScore, fill: riskColor }];

  return (
    <div className="min-h-screen p-6 md:p-8 page-enter">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/device/${id}/sensors`)}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all hover:scale-105"
            style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
          >
            <ArrowLeft size={18} style={{ color: textPrimary }} className="rtl-flip" />
          </button>
          <div>
            <h1 className="text-2xl font-black" style={{ color: textPrimary }}>{t('prediction_title')}</h1>
            <p className="text-sm mt-0.5" style={{ color: textMuted }}>
              {t('failure_prediction')} — {id?.replace('.csv', '')}
            </p>
          </div>
        </div>
        {riskDetected && (
          <button
            onClick={() => navigate('/alerts')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white animate-pulse"
            style={{ background: 'linear-gradient(135deg, #dc2626, #b91c1c)', boxShadow: '0 4px 20px rgba(220,38,38,0.4)' }}
          >
            <AlertTriangle size={15} />
            {t('generate_alert')}
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <InlineLoader text={t('loading')} />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Main prediction result banner */}
          <div
            className="rounded-2xl p-6 flex flex-col md:flex-row items-center gap-6"
            style={{
              background: riskDetected
                ? `linear-gradient(135deg, ${riskColor}12, ${riskColor}06)`
                : 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(16,185,129,0.04))',
              border: `1px solid ${riskColor}30`,
            }}
          >
            {/* Radial gauge */}
            <div className="relative flex-shrink-0" style={{ width: 160, height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  cx="50%" cy="50%"
                  innerRadius="70%" outerRadius="100%"
                  startAngle={90} endAngle={-270}
                  data={radarData}
                >
                  <RadialBar background={{ fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }} dataKey="value" cornerRadius={8} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-black" style={{ color: riskColor }}>{healthScore.toFixed(0)}</span>
                <span className="text-xs font-semibold" style={{ color: textMuted }}>%</span>
              </div>
            </div>

            {/* Result text */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center gap-2 mb-2 justify-center md:justify-start">
                {riskDetected
                  ? <AlertTriangle size={22} style={{ color: riskColor }} className="flex-shrink-0" />
                  : <CheckCircle2 size={22} style={{ color: riskColor }} className="flex-shrink-0" />
                }
                <h2 className="text-2xl font-black" style={{ color: textPrimary }}>{t('prediction_result')}</h2>
              </div>
              <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold mb-3"
                style={{ background: `${riskColor}18`, color: riskColor, border: `1px solid ${riskColor}35` }}
              >
                {riskDetected ? t('risk_detected') : t('no_risk')} — {riskLevel}
              </div>
              <p className="text-sm leading-relaxed" style={{ color: textMuted }}>
                {riskDetected
                  ? `${t('risk_level')}: ${riskLevel}. Immediate maintenance review is recommended.`
                  : 'The machine is operating within normal parameters. Continue routine monitoring.'}
              </p>
            </div>
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                icon: <Brain size={20} />,
                label: t('health_score_label'),
                value: `${healthScore.toFixed(1)}%`,
                color: riskColor,
                gradient: 'from-purple-600 to-pink-600',
                desc: 'AI computed health index',
              },
              {
                icon: <Clock size={20} />,
                label: t('rul_days'),
                value: `${rul} days`,
                color: '#06b6d4',
                gradient: 'from-cyan-600 to-blue-600',
                desc: 'Estimated remaining useful life',
              },
              {
                icon: <Shield size={20} />,
                label: t('risk_level'),
                value: riskLevel,
                color: riskColor,
                gradient: riskDetected ? 'from-red-600 to-orange-600' : 'from-emerald-600 to-green-600',
                desc: riskDetected ? 'Action required' : 'Stable condition',
              },
            ].map(card => (
              <div
                key={card.label}
                className="rounded-2xl p-5 premium-card relative overflow-hidden"
                style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
              >
                <div className={`absolute top-0 right-0 w-24 h-24 rounded-full bg-gradient-to-br ${card.gradient} opacity-5 -translate-y-6 translate-x-6`} />
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${card.color}, ${card.color}88)` }}>
                    {card.icon}
                  </div>
                </div>
                <div className="text-2xl font-black mb-1" style={{ color: card.color }}>{card.value}</div>
                <div className="text-sm font-semibold mb-0.5" style={{ color: textPrimary }}>{card.label}</div>
                <div className="text-xs" style={{ color: textMuted }}>{card.desc}</div>
              </div>
            ))}
          </div>

          {/* Trend info */}
          {predictions.length > 1 && (
            <div className="rounded-2xl p-5 premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
              <div className="flex items-center gap-2 mb-4">
                <TrendingDown size={18} style={{ color: '#8b5cf6' }} />
                <h3 className="font-bold" style={{ color: textPrimary }}>Health Trend Analysis</h3>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'Latest Point', value: `${predictions[predictions.length-1]?.health_score?.toFixed(1) ?? '—'}%` },
                  { label: 'Earliest Point', value: `${predictions[0]?.health_score?.toFixed(1) ?? '—'}%` },
                  { label: 'Data Points', value: predictions.length },
                ].map(item => (
                  <div key={item.label} className="text-center">
                    <div className="text-xl font-black" style={{ color: textPrimary }}>{item.value}</div>
                    <div className="text-xs" style={{ color: textMuted }}>{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3 justify-end">
            {riskDetected && (
              <button
                onClick={() => navigate('/alerts')}
                className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #dc2626, #b91c1c)', boxShadow: '0 4px 20px rgba(220,38,38,0.3)' }}
              >
                <AlertTriangle size={15} />
                {t('generate_alert')}
                <ArrowRight size={15} className="rtl-flip" />
              </button>
            )}
            <button
              onClick={() => navigate('/reports')}
              className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #db2777)', boxShadow: '0 4px 20px rgba(124,58,237,0.3)' }}
            >
              {t('request_maintenance_report')}
              <ArrowRight size={15} className="rtl-flip" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
