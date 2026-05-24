"""
SentinelAI Predictive Maintenance — Backend Model Layer
========================================================
Adapted from: https://github.com/samy387/SentinelAI-Predictive-Maintenance

Supports TWO dataset formats:
  1. SentinelAI dataset  — columns: Voltage (V), Current (A), Temperature (°C),
                           Power (W), Humidity (%), Vibration (m/s²), Fault Detected ...
  2. Legacy pCut dataset — columns: pCut::Motor_Torque, pCut::CTRL_Position_controller::Lag_error,
                           pSpintor::VAX_speed

AI Model (SentinelAI format):
  - GradientBoosting Regressor → system health score (0-100)
  - RandomForest Classifier    → fault detection (binary)
  - Z-score anomaly detection  → anomaly scoring
  - Linear RUL estimation      → Remaining Useful Life in hours
"""

import os
import traceback
import pandas as pd
import numpy as np
import joblib
from sklearn.ensemble import RandomForestClassifier, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    mean_squared_error, mean_absolute_error, r2_score,
    accuracy_score, f1_score
)

# Optional Deep Learning modules
try:
    import tensorflow as tf
    HAS_TF = True
except Exception as e:
    print(f"[WARN] TensorFlow failed to load: {e}. Falling back to ML models.")
    HAS_TF = False

# ── SentinelAI feature columns ────────────────────────────────────────────────
SENTINEL_FEATURES = [
    'Voltage (V)', 'Current (A)', 'Temperature (°C)',
    'Power (W)', 'Humidity (%)', 'Vibration (m/s²)'
]

# ── Nominal operating values (derived from SentinelAI dataset) ────────────────
V_NOMINAL   = 115.0   # Volts
I_NOMINAL   = 0.70    # Amperes
T_NOMINAL   = 24.5    # Celsius
P_NOMINAL   = 80.5    # Watts
H_NOMINAL   = 44.5    # % Humidity
VIB_NOMINAL = 0.30    # m/s²

# ── Composite health score weights ────────────────────────────────────────────
HEALTH_WEIGHTS = {
    'Voltage (V)':       0.20,
    'Current (A)':       0.22,
    'Temperature (°C)':  0.22,
    'Vibration (m/s²)':  0.20,
    'Power (W)':         0.10,
    'Humidity (%)':      0.06,
}
WEIGHT_SUM = sum(HEALTH_WEIGHTS.values())


# ─────────────────────────────────────────────────────────────────────────────
#  Per-sensor scoring functions (0 → 100)
# ─────────────────────────────────────────────────────────────────────────────

def _voltage_score(v: float) -> float:
    """Penalise deviation from V_NOMINAL."""
    pct_dev = abs(v - V_NOMINAL) / V_NOMINAL
    return max(0.0, 100.0 - pct_dev * 600.0)


def _current_score(i: float) -> float:
    """Penalise high current draw (overload risk)."""
    if i <= 0.80:
        pct_dev = abs(i - I_NOMINAL) / I_NOMINAL
        return max(0.0, 100.0 - pct_dev * 300.0)
    else:
        # Sharper penalty above 0.80 A
        return max(0.0, 100.0 - (i - 0.80) * 800.0)


def _temperature_score(t: float) -> float:
    """Higher temperature → lower score (heat damage risk)."""
    if t <= 22:
        return 100.0
    elif t <= 25:
        return 95.0 - (t - 22) * 5.0
    elif t <= 28:
        return 80.0 - (t - 25) * 12.0
    else:
        return max(0.0, 44.0 - (t - 28) * 15.0)


def _power_score(p: float) -> float:
    """Penalise large deviation from nominal power output."""
    pct_dev = abs(p - P_NOMINAL) / P_NOMINAL
    return max(0.0, 100.0 - pct_dev * 250.0)


def _humidity_score(h: float) -> float:
    """Penalise humidity outside 40-48 % safe zone."""
    pct_dev = abs(h - H_NOMINAL) / H_NOMINAL
    return max(0.0, 100.0 - pct_dev * 350.0)


def _vibration_score(vib: float) -> float:
    """Higher vibration → lower score (mechanical wear)."""
    if vib <= 0.25:
        return 100.0
    elif vib <= 0.30:
        return 95.0 - (vib - 0.25) * 200.0
    elif vib <= 0.35:
        return 85.0 - (vib - 0.30) * 400.0
    elif vib <= 0.40:
        return 65.0 - (vib - 0.35) * 700.0
    else:
        return max(0.0, 30.0 - (vib - 0.40) * 500.0)


# ─────────────────────────────────────────────────────────────────────────────
#  Public API — used by main.py
# ─────────────────────────────────────────────────────────────────────────────

def add_target_column(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute derived columns required by main.py:
      - timestamp       (numeric seconds or row index)
      - system_health   (0-100 float)
      - health_status   ('Good' | 'Warning' | 'Critical')
      - anomaly_score   (0-100 float, inverse of health)

    Automatically detects SentinelAI vs legacy pCut dataset.
    """
    is_sentinel = all(c in df.columns for c in SENTINEL_FEATURES)

    # ── SentinelAI Dataset ────────────────────────────────────────────────────
    if is_sentinel:
        for col in SENTINEL_FEATURES:
            df[col] = pd.to_numeric(df[col], errors='coerce')
        df = df.dropna(subset=SENTINEL_FEATURES).reset_index(drop=True)

        # Timestamp
        if 'Timestamp' in df.columns:
            df['timestamp'] = (
                pd.to_datetime(df['Timestamp'], errors='coerce')
                  .astype('int64') // 10**9
            )
        else:
            df['timestamp'] = np.arange(len(df), dtype=float)

        # Per-sensor scores
        v_s   = df['Voltage (V)'].apply(_voltage_score)
        i_s   = df['Current (A)'].apply(_current_score)
        t_s   = df['Temperature (°C)'].apply(_temperature_score)
        p_s   = df['Power (W)'].apply(_power_score)
        h_s   = df['Humidity (%)'].apply(_humidity_score)
        vib_s = df['Vibration (m/s²)'].apply(_vibration_score)

        base_health = (
            v_s   * HEALTH_WEIGHTS['Voltage (V)'] +
            i_s   * HEALTH_WEIGHTS['Current (A)'] +
            t_s   * HEALTH_WEIGHTS['Temperature (°C)'] +
            p_s   * HEALTH_WEIGHTS['Power (W)'] +
            h_s   * HEALTH_WEIGHTS['Humidity (%)'] +
            vib_s * HEALTH_WEIGHTS['Vibration (m/s²)']
        ) / WEIGHT_SUM

        # Z-score anomaly penalty (SentinelAI approach)
        X_raw = df[SENTINEL_FEATURES].values
        z_scores = np.abs((X_raw - X_raw.mean(axis=0)) / (X_raw.std(axis=0) + 1e-9))
        max_z = z_scores.max(axis=1)           # worst-offending sensor per row
        z_penalty = np.clip(max_z * 3.0, 0, 25)  # up to 25 pt penalty

        # Fault column penalty
        if 'Fault Detected' in df.columns:
            fault = pd.to_numeric(df['Fault Detected'], errors='coerce').fillna(0).values
        else:
            fault = np.zeros(len(df))

        health = (base_health - z_penalty) * (1.0 - fault * 0.25)
        df['system_health'] = health.clip(0, 100)

    # ── Legacy pCut Dataset ───────────────────────────────────────────────────
    elif 'pCut::Motor_Torque' in df.columns:
        cols = ['pCut::Motor_Torque',
                'pCut::CTRL_Position_controller::Lag_error',
                'pSpintor::VAX_speed']
        df[cols] = df[cols].apply(pd.to_numeric, errors='coerce')
        df = df.dropna(subset=cols).reset_index(drop=True)

        motor_torque = np.abs(df['pCut::Motor_Torque'])
        lag_error    = np.abs(df['pCut::CTRL_Position_controller::Lag_error'])
        speed        = df['pSpintor::VAX_speed']

        torque_score = np.maximum(0, 100 - motor_torque * 150)
        error_score  = np.maximum(0, 100 - lag_error * 500)
        speed_score  = np.minimum(100, (speed / 1380) * 100)

        df['system_health'] = (torque_score * 0.4 + error_score * 0.4 + speed_score * 0.2)
        df['timestamp'] = np.arange(len(df), dtype=float)

    # ── Generic CSV Fallback ──────────────────────────────────────────────────
    else:
        num_df = df.select_dtypes(include=[np.number])
        if num_df.empty:
            raise ValueError("No numeric columns found in uploaded CSV.")
        raw = num_df.mean(axis=1)
        mn, mx = raw.min(), raw.max()
        df['system_health'] = ((raw - mn) / (mx - mn + 1e-9) * 100).clip(0, 100)
        df['timestamp'] = np.arange(len(df), dtype=float)

    # ── Shared derived columns ────────────────────────────────────────────────
    # Apply smoothing to remove signal noise for clearer trend visualization
    window_size = min(50, len(df) // 10) if len(df) > 10 else 1
    df['system_health'] = df['system_health'].rolling(window=window_size, min_periods=1, center=True).mean()
    
    df['health_status'] = df['system_health'].apply(
        lambda x: 'Good' if x > 70 else ('Warning' if x > 40 else 'Critical')
    )
    df['anomaly_score'] = (100 - df['system_health']).clip(0, 100).rolling(window=window_size, min_periods=1, center=True).mean()

    return df


def _add_classification_metrics(metrics, y, preds):
    def to_class(h):
        if h > 70: return 'Good'
        if h > 40: return 'Warning'
        return 'Critical'
    
    y_class = [to_class(val) for val in y]
    pred_class = [to_class(val) for val in preds]
    labels = ['Good', 'Warning', 'Critical']
    
    try:
        from sklearn.metrics import precision_score, recall_score, f1_score, confusion_matrix
        p = precision_score(y_class, pred_class, labels=labels, average='weighted', zero_division=0)
        r = recall_score(y_class, pred_class, labels=labels, average='weighted', zero_division=0)
        f1 = f1_score(y_class, pred_class, labels=labels, average='weighted', zero_division=0)
        cm = confusion_matrix(y_class, pred_class, labels=labels)
        
        metrics['Precision'] = f'{p*100:.2f}%'
        metrics['Recall'] = f'{r*100:.2f}%'
        metrics['F1 Score'] = f'{f1*100:.2f}%'
        metrics['Confusion_Matrix'] = cm.tolist()
        metrics['CM_Labels'] = labels
    except ImportError:
        pass

def train_model(df: pd.DataFrame):
    """
    Train or Load predictive model on processed DataFrame.

    SentinelAI path:
      1. Tries to load the pre-trained SentinelAI Keras model (.keras) if it exists.
      2. If not found or lacks TF, falls back to GradientBoosting Regressor.
      - RandomForest Classifier for fault detection (if column available)

    Legacy path:
      - Linear Regression (original behaviour preserved)

    Returns: (df_with_predicted_health, metrics_dict, model)
    """
    is_sentinel = all(c in df.columns for c in SENTINEL_FEATURES)

    if is_sentinel:
        X = df[SENTINEL_FEATURES].values
        y = df['system_health'].values
        
        # ── Keras Deep Learning Loading Attempt ──
        keras_model_path = os.path.join(os.path.dirname(__file__), "sentinel_model_aa313ef6e0.keras")
        scaler_path = os.path.join(os.path.dirname(__file__), "sentinel_scalers_aa313ef6e0.pkl")
        
        used_deep_learning = False
        preds = None
        metrics = {}
        model_obj = None

        if HAS_TF and os.path.exists(keras_model_path) and os.path.exists(scaler_path):
            try:
                # Load pre-trained scalers and Keras model
                scalers = joblib.load(scaler_path)
                keras_model = tf.keras.models.load_model(keras_model_path)
                
                # Check expected input shape
                expected_shape = keras_model.input_shape
                
                # Based on the SentinelAI transformer, it might expect a sequence (e.g. (None, 10, 6) or (None, 24, 6))
                # or just a standard 2D input (None, 6)
                if len(expected_shape) == 3:
                    seq_len = expected_shape[1]
                    num_features = expected_shape[2]
                    
                    if len(X) < seq_len:
                        print(f"[WARN] Not enough data for Keras sequence. Need {seq_len}, got {len(X)}. Falling back to ML.")
                    else:
                        # Normalize data using the loaded scaler
                        if 'X' in scalers: # Some robust dict check depending on how they saved it
                            scaler = scalers['X']
                            X_sc = scaler.transform(X)
                        else:
                            # Fallback if the PKL is direct
                            try:
                                X_sc = scalers.transform(X)
                            except AttributeError:
                                # Just initialize a new one to be safe if PKL is totally different
                                scaler = StandardScaler()
                                X_sc = scaler.fit_transform(X)
                        
                        # Build sequences for prediction
                        X_seq = []
                        for i in range(len(X_sc) - seq_len + 1):
                            X_seq.append(X_sc[i:i+seq_len])
                        X_seq = np.array(X_seq)
                        
                        raw_preds = keras_model.predict(X_seq, verbose=0).flatten()
                        
                        # Pad the beginning with NaNs or first prediction
                        pad_len = seq_len - 1
                        preds = np.concatenate([np.full(pad_len, raw_preds[0]), raw_preds])
                        
                        preds = np.clip(preds, 0, 100)
                        model_obj = keras_model
                        used_deep_learning = True
                        
                elif len(expected_shape) == 2:
                    # 2D case
                    try:
                        X_sc = scalers.transform(X)
                    except:
                        scaler = StandardScaler()
                        X_sc = scaler.fit_transform(X)
                        
                    preds = keras_model.predict(X_sc, verbose=0).flatten()
                    preds = np.clip(preds, 0, 100)
                    model_obj = keras_model
                    used_deep_learning = True
                else:
                    print(f"[WARN] Unexpected Keras input shape: {expected_shape}. Falling back to ML.")

            except Exception as e:
                print(f"[ERROR] Failed to execute Keras model: {e}")
                traceback.print_exc()
                used_deep_learning = False

        if used_deep_learning:
            rmse = float(np.sqrt(mean_squared_error(y, preds)))
            mae  = float(mean_absolute_error(y, preds))
            r2   = float(r2_score(y, preds))
            acc  = float((1 - mae / 100) * 100)

            metrics = {
                'Model':    'SentinelAI Keras Transformer (Deep Learning)',
                'RMSE':     f'{rmse:.4f}',
                'MAE':      f'{mae:.4f}',
                'R² Score': f'{r2:.4f}',
                'Accuracy': f'{acc:.2f}%',
            }

        else:
            # ── Fallback ML Path ──
            scaler = StandardScaler()
            X_sc   = scaler.fit_transform(X)

            # Primary: health regression
            model_obj = GradientBoostingRegressor(
                n_estimators=150, max_depth=4, learning_rate=0.05,
                subsample=0.8, random_state=42
            )
            model_obj.fit(X_sc, y)
            preds = model_obj.predict(X_sc).clip(0, 100)

            rmse = float(np.sqrt(mean_squared_error(y, preds)))
            mae  = float(mean_absolute_error(y, preds))
            r2   = float(r2_score(y, preds))
            acc  = float((1 - mae / 100) * 100)

            metrics = {
                'Model':    'SentinelAI GradientBoosting Regressor',
                'RMSE':     f'{rmse:.4f}',
                'MAE':      f'{mae:.4f}',
                'R² Score': f'{r2:.4f}',
                'Accuracy': f'{acc:.2f}%',
            }

        # Optional: fault classifier (common to both DL and ML if we want to run logic)
        if 'Fault Detected' in df.columns:
            y_f = pd.to_numeric(df['Fault Detected'], errors='coerce').fillna(0).astype(int)
            # For simplicity, we just use RF for the fault classifier unless Keras did it
            scale_again = StandardScaler().fit_transform(X)
            clf = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42)
            clf.fit(scale_again, y_f)
            f_preds = clf.predict(scale_again)
            fa = accuracy_score(y_f, f_preds) * 100
            ff = f1_score(y_f, f_preds, zero_division=0)
            metrics['Fault Detection Accuracy'] = f'{fa:.2f}%'
            metrics['Fault F1-Score']           = f'{ff:.4f}'

        df['predicted_health'] = preds
        _add_classification_metrics(metrics, y, preds)
        return df, metrics, model_obj

    else:
        # Legacy LinearRegression OR Generic Fallback
        legacy_features = [
            'pCut::Motor_Torque',
            'pCut::CTRL_Position_controller::Lag_error',
            'pSpintor::VAX_speed',
        ]
        
        if all(c in df.columns for c in legacy_features):
            features = legacy_features
            model_name = 'Linear Regression (Legacy pCut)'
        else:
            # Generic CSV Fallback - Use all available numeric features
            num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
            features = [c for c in num_cols if c not in ['system_health', 'timestamp', 'anomaly_score']]
            if not features:
                features = num_cols # Fallback
            model_name = 'Linear Regression (Generic Dataset)'

        X = df[features].values
        y = df['system_health'].values

        model = LinearRegression()
        
        if X.shape[1] == 0:
            # Absolute fallback if no features at all
            preds = y
        else:
            model.fit(X, y)
            preds = model.predict(X)

        rmse = float(np.sqrt(mean_squared_error(y, preds)))
        mae  = float(mean_absolute_error(y, preds))
        r2   = float(r2_score(y, preds))
        acc  = float((1 - mae / 100) * 100)

        metrics = {
            'Model':    model_name,
            'RMSE':     f'{rmse:.4f}',
            'MAE':      f'{mae:.4f}',
            'R² Score': f'{r2:.4f}',
            'Accuracy': f'{acc:.2f}%',
        }
        df['predicted_health'] = preds
        _add_classification_metrics(metrics, y, preds)
        return df, metrics, model


def calculate_rul(df: pd.DataFrame) -> float:
    """
    Estimate Remaining Useful Life (hours) via linear regression on the
    system_health degradation trend of the last ≤100 samples.

    Returns:
      9999  → system is not degrading
      0     → system already at/below critical threshold
      float → estimated hours until health drops below 40 %
    """
    if len(df) < 10:
        return -1

    recent = df.tail(min(100, len(df))).copy()
    X      = np.arange(len(recent)).reshape(-1, 1)
    y      = recent['system_health'].values

    lr = LinearRegression()
    lr.fit(X, y)
    slope = float(lr.coef_[0])

    if slope >= 0:
        return 9999  # Improving or stable

    current  = float(y[-1])
    critical = 40.0

    if current <= critical:
        return 0.0

    steps = (current - critical) / abs(slope)
    return float(steps)


def diagnose_machine(row: pd.Series) -> list:
    """
    Generate structured diagnostic report for the most recent data point.
    Returns a list of issue dicts with keys:
      severity   : 'CRITICAL' | 'WARNING' | 'INFO'
      component  : human-readable subsystem name
      problem    : description of detected anomaly
      solutions  : list of actionable remediation steps
    """
    issues = []
    is_sentinel = 'Voltage (V)' in row.index

    if is_sentinel:

        # ── Voltage ──────────────────────────────────────────────────────────
        v = float(row.get('Voltage (V)', V_NOMINAL))
        if v < 109 or v > 122:
            issues.append({
                'severity':  'CRITICAL',
                'component': 'Power Supply / Voltage Regulator',
                'problem':   f'Voltage critically out of range: {v:.1f}V (nominal {V_NOMINAL}V)',
                'solutions': [
                    'Shut down non-essential loads immediately',
                    'Inspect power supply unit for internal failure',
                    'Verify mains input voltage and phase balance',
                    'Test and replace voltage regulator module if faulty',
                    'Connect to backup UPS and contact electrician',
                ],
            })
        elif v < 111 or v > 119:
            issues.append({
                'severity':  'WARNING',
                'component': 'Power Supply / Voltage Regulator',
                'problem':   f'Voltage slightly outside optimal band: {v:.1f}V',
                'solutions': [
                    'Monitor for next 24 hours and log readings',
                    'Inspect cable connections and grounding circuit',
                    'Schedule preventive electrical inspection',
                ],
            })

        # ── Current ───────────────────────────────────────────────────────────
        i = float(row.get('Current (A)', I_NOMINAL))
        if i > 0.88:
            issues.append({
                'severity':  'CRITICAL',
                'component': 'Motor / Load Circuit',
                'problem':   f'Overcurrent: {i:.3f}A — motor burnout and fire risk',
                'solutions': [
                    'STOP MACHINE if current exceeds rated nameplate value',
                    'Inspect motor windings for shorts or insulation breakdown',
                    'Megohm test on motor and cabling',
                    'Check load for mechanical jamming or seized components',
                    'Verify protection relay and fuse ratings are correct',
                ],
            })
        elif i > 0.82:
            issues.append({
                'severity':  'WARNING',
                'component': 'Motor / Load Circuit',
                'problem':   f'Elevated current draw: {i:.3f}A — approaching rated limit',
                'solutions': [
                    'Monitor motor temperature every 15 minutes',
                    'Reduce load and check for partial mechanical binding',
                    'Inspect drive belt or coupling for wear',
                ],
            })

        # ── Temperature ───────────────────────────────────────────────────────
        t = float(row.get('Temperature (°C)', T_NOMINAL))
        if t > 28:
            issues.append({
                'severity':  'CRITICAL',
                'component': 'Thermal Management System',
                'problem':   f'Critical overheating: {t:.1f}°C — component damage imminent',
                'solutions': [
                    'Activate emergency cooling immediately',
                    'Reduce duty cycle or shut down if temperature exceeds 30°C',
                    'Inspect cooling fans — check RPM and airflow direction',
                    'Clean heat exchangers, fins, and air filter meshes',
                    'Verify coolant level and pump flow rate',
                ],
            })
        elif t > 26:
            issues.append({
                'severity':  'WARNING',
                'component': 'Thermal Management System',
                'problem':   f'Elevated temperature: {t:.1f}°C — monitor closely',
                'solutions': [
                    'Clean all ventilation grilles and dust filters',
                    'Verify cooling fan is operating at rated speed',
                    'Check ambient room temperature does not exceed spec',
                ],
            })

        # ── Vibration ────────────────────────────────────────────────────────
        vib = float(row.get('Vibration (m/s²)', VIB_NOMINAL))
        if vib > 0.38:
            issues.append({
                'severity':  'CRITICAL',
                'component': 'Mechanical Structure / Bearings',
                'problem':   f'Severe vibration: {vib:.3f} m/s² — risk of structural damage',
                'solutions': [
                    'Stop machine and perform emergency bearing inspection',
                    'Check rotor balance and perform dynamic balancing if needed',
                    'Inspect all fasteners, mounting bolts, and anti-vibration mounts',
                    'Perform vibration frequency analysis (FFT) to identify resonance',
                    'Replace worn bearings or damaged couplings before restart',
                ],
            })
        elif vib > 0.33:
            issues.append({
                'severity':  'WARNING',
                'component': 'Mechanical Structure / Bearings',
                'problem':   f'Increased vibration: {vib:.3f} m/s² — early bearing wear indicated',
                'solutions': [
                    'Lubricate bearings with recommended grease',
                    'Check rotating component alignment',
                    'Schedule precision alignment measurement within 72 hours',
                ],
            })

        # ── Humidity ─────────────────────────────────────────────────────────
        h = float(row.get('Humidity (%)', H_NOMINAL))
        if h > 50:
            issues.append({
                'severity':  'WARNING',
                'component': 'Environmental Control / Enclosure',
                'problem':   f'High humidity: {h:.1f}% — condensation and corrosion risk',
                'solutions': [
                    'Activate dehumidification system',
                    'Inspect enclosure seals and gaskets for ingress',
                    'Check HVAC humidity control settings',
                    'Monitor PCB and connector integrity for moisture damage',
                ],
            })
        elif h < 39:
            issues.append({
                'severity':  'WARNING',
                'component': 'Environmental Control / Enclosure',
                'problem':   f'Low humidity: {h:.1f}% — static discharge risk',
                'solutions': [
                    'Check humidifier operation',
                    'Ensure operators use anti-static precautions',
                ],
            })

        # ── Power Consumption ─────────────────────────────────────────────────
        p = float(row.get('Power (W)', P_NOMINAL))
        if p > 108:
            issues.append({
                'severity':  'WARNING',
                'component': 'Power Consumption Monitor',
                'problem':   f'Power consumption elevated: {p:.1f}W (nominal ~{P_NOMINAL}W)',
                'solutions': [
                    'Cross-check current and voltage readings for consistency',
                    'Investigate whether additional loads are connected',
                    'Review energy audit and compare against baseline',
                ],
            })

        # ── Active Fault from Dataset Column ─────────────────────────────────
        fault_status  = str(row.get('Fault Status', 'No Fault'))
        failure_type  = str(row.get('Failure Type', 'None'))
        op_status     = str(row.get('Operational Status', 'Operational'))

        if fault_status == 'Fault Detected' and failure_type not in ('None', 'nan', ''):
            issues.append({
                'severity':  'CRITICAL',
                'component': 'Fault Management System',
                'problem':   f'Active recorded fault: {failure_type} — device status: {op_status}',
                'solutions': [
                    f'Root-cause analysis for {failure_type} fault type required',
                    'Review maintenance logbook for recurring fault patterns',
                    'Run full self-diagnostic cycle if available',
                    'Contact OEM technical support if fault persists after reset',
                ],
            })

    # ── Legacy pCut Diagnostics ───────────────────────────────────────────────
    else:
        motor_torque = abs(float(row.get('pCut::Motor_Torque', 0)))
        lag_error    = abs(float(row.get('pCut::CTRL_Position_controller::Lag_error', 0)))
        speed        = float(row.get('pSpintor::VAX_speed', 1380))

        if motor_torque > 0.5:
            issues.append({
                'severity': 'CRITICAL', 'component': 'Motor Drive System',
                'problem': 'Excessive motor torque detected',
                'solutions': [
                    'STOP MACHINE IMMEDIATELY',
                    'Inspect for mechanical obstructions or debris',
                    'Check and lubricate all bearings',
                    'Verify shaft alignment using dial indicators',
                    'Inspect coupling for wear or damage',
                ],
            })
        elif motor_torque > 0.3:
            issues.append({
                'severity': 'WARNING', 'component': 'Motor Drive System',
                'problem': 'Elevated motor torque',
                'solutions': [
                    'Schedule maintenance within 24-48 hours',
                    'Check lubrication levels and quality',
                    'Inspect for minor obstructions',
                ],
            })

        if lag_error > 0.05:
            issues.append({
                'severity': 'CRITICAL', 'component': 'Position Control System',
                'problem': 'Significant position lag error',
                'solutions': [
                    'Stop production and recalibrate position encoders',
                    'Adjust PID controller gains',
                    'Check encoder wiring and connections',
                ],
            })
        elif lag_error > 0.02:
            issues.append({
                'severity': 'WARNING', 'component': 'Position Control System',
                'problem': 'Moderate position lag error',
                'solutions': [
                    'Fine-tune PID parameters during next maintenance window',
                    'Check encoder signal quality',
                ],
            })

        if abs(speed - 1380) > 200:
            issues.append({
                'severity': 'WARNING', 'component': 'Spindle Drive',
                'problem': 'Speed deviation from optimal operating point',
                'solutions': [
                    'Check VFD parameters and reset to factory defaults if needed',
                    'Measure input voltage stability',
                    'Check motor temperature and cooling system',
                ],
            })

    # ── All-Clear ─────────────────────────────────────────────────────────────
    if not issues:
        issues.append({
            'severity':  'INFO',
            'component': 'All Systems',
            'problem':   'All sensors operating within normal parameters',
            'solutions': [
                'No immediate action required.',
                'Continue scheduled monitoring and preventive maintenance.',
            ],
        })

    return issues