import { useState, useEffect, useRef } from "react";

// ─── CONSTANTS (identical to Python script) ───────────────────────────────
const STRENGTH_COEFF  = { cardboard: 0.8, paper: 0.6, leaves: 0.4 };
const DRYING_COEFF    = { cardboard: 0.03, paper: 0.02, leaves: 0.01 };
const MOISTURE_COEFF  = { cardboard: 0.10, paper: 0.15, leaves: 0.20 };
const MAX_DRYING_DAYS = 3.0;
const MAX_MOISTURE    = 20.0;
const TOTAL_MASS      = 100;

// ─── THEME ────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Mono:wght@300;400;500&family=DM+Sans:wght@300;400;600&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --char:  #f5ede0;
    --ember: #e85d2a;
    --coal:  #1a1410;
    --ash:   #2e2820;
    --smoke: #6b5e52;
    --glow:  #ffb347;
    --valid: #7ec98c;
    --warn:  #e85d2a;
  }

  body {
    background: var(--coal);
    color: var(--char);
    font-family: 'DM Sans', sans-serif;
    min-height: 100vh;
    overflow-x: hidden;
  
    display: flex;
    justify-content: center;
  }

  .app {
    max-width: 1100px;
    margin: 0 auto;
    padding: 0 20px 60px;
  }

  /* ── Header ── */
  .header {
    padding: 48px 0 32px;
    text-align: center;
    position: relative;
  }
  .header::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 60% 40% at 50% 0%, rgba(232,93,42,0.18) 0%, transparent 70%);
    pointer-events: none;
  }
  .logo-flame {
    font-size: 40px;
    animation: flicker 2.4s ease-in-out infinite;
    display: inline-block;
  }
  @keyframes flicker {
    0%,100% { transform: scaleY(1) rotate(-1deg); opacity: 1; }
    33%      { transform: scaleY(1.08) rotate(1deg); opacity: .9; }
    66%      { transform: scaleY(.96) rotate(0deg); opacity: 1; }
  }
  .logo-title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: clamp(52px, 10vw, 88px);
    letter-spacing: 6px;
    color: var(--ember);
    line-height: 1;
    text-shadow: 0 0 40px rgba(232,93,42,0.5), 0 2px 0 #7a2500;
    margin: 8px 0 4px;
  }
  .logo-sub {
    font-family: 'DM Mono', monospace;
    font-size: 11px;
    letter-spacing: 4px;
    text-transform: uppercase;
    color: var(--smoke);
  }

  /* ── Tab Nav ── */
  .nav {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    background: var(--ash);
    border-radius: 12px;
    padding: 4px;
    margin: 32px 0;
    border: 1px solid #3a3028;
  }
  .nav-btn {
    background: none;
    border: none;
    padding: 14px 20px;
    border-radius: 9px;
    font-family: 'DM Mono', monospace;
    font-size: 12px;
    letter-spacing: 2px;
    text-transform: uppercase;
    cursor: pointer;
    color: var(--smoke);
    transition: all .2s;
  }
  .nav-btn:hover { color: var(--char); }
  .nav-btn.active {
    background: var(--ember);
    color: #fff;
    text-shadow: 0 1px 2px rgba(0,0,0,.4);
  }

  /* ── Card ── */
  .card {
    background: var(--ash);
    border: 1px solid #3a3028;
    border-radius: 16px;
    padding: 28px 32px;
    margin-bottom: 16px;
  }
  .card-title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: 22px;
    letter-spacing: 3px;
    color: var(--glow);
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  /* ── Slider group ── */
  .slider-group { margin-bottom: 20px; }
  .slider-label {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 8px;
  }
  .slider-name {
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--char);
  }
  .slider-value {
    font-family: 'DM Mono', monospace;
    font-size: 18px;
    color: var(--glow);
  }
  .slider-value span { font-size: 12px; color: var(--smoke); margin-left: 2px; }
  input[type=range] {
    -webkit-appearance: none;
    width: 100%;
    height: 6px;
    border-radius: 3px;
    background: #3a3028;
    outline: none;
    cursor: pointer;
  }
  input[type=range]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 20px; height: 20px;
    border-radius: 50%;
    background: var(--ember);
    box-shadow: 0 0 8px rgba(232,93,42,.6);
    transition: transform .1s;
  }
  input[type=range]::-webkit-slider-thumb:active { transform: scale(1.2); }
  .remainder-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    background: var(--coal);
    border-radius: 8px;
    border: 1px solid #3a3028;
    font-family: 'DM Mono', monospace;
    font-size: 13px;
    margin-top: 4px;
  }
  .remainder-ok   { color: var(--valid); }
  .remainder-warn { color: var(--warn); }

  /* ── Metrics ── */
  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    margin-bottom: 16px;
  }
  @media (max-width:560px) { .metrics-grid { grid-template-columns: 1fr; } }

  .metric-box {
    background: var(--coal);
    border-radius: 12px;
    padding: 16px;
    border: 1px solid #3a3028;
    position: relative;
    overflow: hidden;
    transition: border-color .3s;
  }
  .metric-box.pass { border-color: var(--valid); }
  .metric-box.fail { border-color: var(--warn); }
  .metric-box::after {
    content: '';
    position: absolute;
    inset: 0;
    opacity: .06;
    border-radius: 12px;
  }
  .metric-box.pass::after { background: var(--valid); }
  .metric-box.fail::after { background: var(--warn); }
  .metric-label {
    font-size: 10px;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: var(--smoke);
    margin-bottom: 6px;
    font-family: 'DM Mono', monospace;
  }
  .metric-val {
    font-family: 'Bebas Neue', sans-serif;
    font-size: 34px;
    line-height: 1;
    letter-spacing: 1px;
  }
  .metric-box.pass .metric-val { color: var(--valid); }
  .metric-box.fail .metric-val { color: var(--warn); }
  .metric-box.neutral .metric-val { color: var(--glow); }
  .metric-unit { font-size: 12px; color: var(--smoke); margin-top: 2px; font-family: 'DM Mono', monospace; }
  .metric-limit { font-size: 10px; color: var(--smoke); margin-top: 4px; font-family: 'DM Mono', monospace; }

  /* ── Progress bar inside metric ── */
  .prog-track {
    height: 4px;
    background: #3a3028;
    border-radius: 2px;
    margin-top: 10px;
    overflow: hidden;
  }
  .prog-fill {
    height: 100%;
    border-radius: 2px;
    transition: width .5s cubic-bezier(.4,0,.2,1);
  }
  .pass .prog-fill { background: var(--valid); }
  .fail .prog-fill { background: var(--warn); }

  /* ── Verdict banner ── */
  .verdict {
    border-radius: 12px;
    padding: 20px 24px;
    display: flex;
    align-items: center;
    gap: 16px;
    margin-top: 8px;
    border: 1px solid;
    transition: all .4s;
  }
  .verdict.valid   { background: rgba(126,201,140,.08); border-color: var(--valid); }
  .verdict.invalid { background: rgba(232,93,42,.08);  border-color: var(--warn); }
  .verdict-icon { font-size: 28px; }
  .verdict-text h3 {
    font-family: 'Bebas Neue', sans-serif;
    letter-spacing: 3px;
    font-size: 20px;
    margin-bottom: 4px;
  }
  .verdict.valid   h3 { color: var(--valid); }
  .verdict.invalid h3 { color: var(--warn); }
  .verdict-text p { font-size: 13px; color: var(--smoke); line-height: 1.5; }

  /* ── Composition bar ── */
  .comp-bar {
    display: flex;
    height: 12px;
    border-radius: 6px;
    overflow: hidden;
    margin: 16px 0 6px;
  }
  .comp-seg { transition: width .4s cubic-bezier(.4,0,.2,1); }
  .comp-legend {
    display: flex;
    gap: 16px;
    font-size: 11px;
    font-family: 'DM Mono', monospace;
    color: var(--smoke);
  }
  .comp-dot { width:8px; height:8px; border-radius:50%; display:inline-block; margin-right:5px; vertical-align:middle; }

  /* ── Density section ── */
  .product-pills {
    display: flex;
    gap: 8px;
    margin-bottom: 24px;
    flex-wrap: wrap;
  }
  .pill {
    padding: 10px 20px;
    border-radius: 30px;
    border: 1px solid #3a3028;
    background: none;
    font-family: 'DM Mono', monospace;
    font-size: 12px;
    letter-spacing: 1px;
    text-transform: uppercase;
    cursor: pointer;
    color: var(--smoke);
    transition: all .2s;
  }
  .pill:hover { border-color: var(--ember); color: var(--char); }
  .pill.active { background: var(--ember); border-color: var(--ember); color: #fff; }

  .shape-toggle {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 24px;
  }
  .shape-btn {
    padding: 14px;
    border-radius: 10px;
    border: 1px solid #3a3028;
    background: none;
    cursor: pointer;
    color: var(--smoke);
    font-family: 'DM Mono', monospace;
    font-size: 11px;
    letter-spacing: 1px;
    text-transform: uppercase;
    text-align: center;
    transition: all .2s;
  }
  .shape-btn .shape-icon { display: block; font-size: 24px; margin-bottom: 6px; }
  .shape-btn:hover { border-color: var(--ember); color: var(--char); }
  .shape-btn.active { border-color: var(--glow); background: rgba(255,179,71,.08); color: var(--glow); }

  .field-row {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 12px;
    margin-bottom: 20px;
  }
  .field-group label {
    display: block;
    font-size: 10px;
    letter-spacing: 2px;
    text-transform: uppercase;
    font-family: 'DM Mono', monospace;
    color: var(--smoke);
    margin-bottom: 6px;
  }
  .field-group input {
    width: 100%;
    background: var(--coal);
    border: 1px solid #3a3028;
    border-radius: 8px;
    padding: 10px 14px;
    color: var(--char);
    font-family: 'DM Mono', monospace;
    font-size: 15px;
    outline: none;
    transition: border-color .2s;
  }
  .field-group input:focus { border-color: var(--ember); }
  .field-group input::placeholder { color: #4a3e35; }

  /* ── Density results ── */
  .density-table {
    width: 100%;
    border-collapse: collapse;
    font-family: 'DM Mono', monospace;
    font-size: 13px;
    margin-bottom: 16px;
  }
  .density-table th {
    text-align: left;
    padding: 8px 12px;
    font-size: 10px;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: var(--smoke);
    border-bottom: 1px solid #3a3028;
  }
  .density-table td {
    padding: 12px 12px;
    border-bottom: 1px solid #2a221a;
  }
  .density-table td:not(:first-child) { color: var(--glow); }
  .density-table tr:last-child td { border-bottom: none; }

  .delta-row {
    display: flex;
    align-items: center;
    gap: 16px;
    background: var(--coal);
    border-radius: 10px;
    padding: 16px 20px;
    border: 1px solid #3a3028;
    margin-top: 8px;
  }
  .delta-val {
    font-family: 'Bebas Neue', sans-serif;
    font-size: 36px;
    letter-spacing: 2px;
  }
  .delta-val.neg { color: var(--valid); }
  .delta-val.pos { color: var(--warn); }
  .delta-desc { font-size: 13px; color: var(--smoke); line-height: 1.6; }
  .delta-desc strong { color: var(--char); }

  /* ── Log ── */
  .log-section { margin-top: 32px; }
  .log-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }
  .log-title {
    font-family: 'Bebas Neue', sans-serif;
    font-size: 20px;
    letter-spacing: 3px;
    color: var(--smoke);
  }
  .log-clear {
    background: none;
    border: 1px solid #3a3028;
    border-radius: 6px;
    padding: 6px 12px;
    font-family: 'DM Mono', monospace;
    font-size: 10px;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: var(--smoke);
    cursor: pointer;
    transition: all .2s;
  }
  .log-clear:hover { border-color: var(--warn); color: var(--warn); }
  .log-empty {
    text-align: center;
    padding: 28px;
    font-family: 'DM Mono', monospace;
    font-size: 12px;
    color: #3a3028;
    letter-spacing: 2px;
  }
  .log-entry {
    background: var(--coal);
    border: 1px solid #3a3028;
    border-left: 3px solid var(--smoke);
    border-radius: 8px;
    padding: 12px 16px;
    margin-bottom: 8px;
    font-family: 'DM Mono', monospace;
    font-size: 12px;
    color: var(--smoke);
    line-height: 1.7;
    animation: slideIn .3s ease;
  }
  .log-entry.valid   { border-left-color: var(--valid); }
  .log-entry.invalid { border-left-color: var(--warn); }
  .log-entry.density { border-left-color: var(--glow); }
  @keyframes slideIn {
    from { opacity: 0; transform: translateY(-8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .log-entry-head {
    font-size: 10px;
    letter-spacing: 2px;
    text-transform: uppercase;
    margin-bottom: 4px;
    color: #4a3e35;
  }
  .log-save-btn {
    width: 100%;
    margin-top: 8px;
    padding: 14px;
    border-radius: 10px;
    border: 1px dashed #3a3028;
    background: none;
    font-family: 'DM Mono', monospace;
    font-size: 11px;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: var(--smoke);
    cursor: pointer;
    transition: all .2s;
  }
  .log-save-btn:hover { border-color: var(--ember); color: var(--ember); }
  .log-save-btn:disabled { opacity: .3; cursor: default; }

  /* ── Calc button ── */
  .calc-btn {
    width: 100%;
    padding: 16px;
    border-radius: 10px;
    border: none;
    background: var(--ember);
    color: #fff;
    font-family: 'Bebas Neue', sans-serif;
    font-size: 18px;
    letter-spacing: 4px;
    cursor: pointer;
    transition: all .2s;
    margin-top: 8px;
    box-shadow: 0 4px 20px rgba(232,93,42,.3);
  }
  .calc-btn:hover { background: #ff6b35; transform: translateY(-1px); box-shadow: 0 6px 24px rgba(232,93,42,.4); }
  .calc-btn:active { transform: translateY(0); }
`;

// ─── UTILS ────────────────────────────────────────────────────────────────
const fmt2 = n => Number(n).toFixed(2);
const fmt4 = n => Number(n).toFixed(4);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function calcStrength(x, y, z) {
  const strength = 0.8*x + 0.6*y + 0.4*z;
  const drying   = 0.03*x + 0.02*y + 0.01*z;
  const moisture = 0.10*x + 0.15*y + 0.20*z;
  return { strength, drying, moisture,
           dryingOk: drying <= MAX_DRYING_DAYS,
           moistureOk: moisture <= MAX_MOISTURE };
}

function now() {
  return new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit', second:'2-digit' });
}

// ─── STRENGTH PANEL ───────────────────────────────────────────────────────
function StrengthPanel({ onLog }) {
  const [x, setX] = useState(50);
  const [y, setY] = useState(30);
  const totalXY = x + y;
  const z = clamp(TOTAL_MASS - totalXY, 0, TOTAL_MASS);
  const balanced = Math.round(x + y + z) === TOTAL_MASS;
  const { strength, drying, moisture, dryingOk, moistureOk } = calcStrength(x, y, z);
  const valid = balanced && dryingOk && moistureOk;

  const handleX = v => {
    const nx = clamp(Number(v), 0, TOTAL_MASS);
    const maxY = TOTAL_MASS - nx;
    setX(nx);
    if (y > maxY) setY(maxY);
  };
  const handleY = v => {
    const ny = clamp(Number(v), 0, TOTAL_MASS - x);
    setY(ny);
  };

  const saveToLog = () => {
    onLog({
      type: "strength",
      label: valid ? "valid" : "invalid",
      time: now(),
      data: { x, y, z, strength, drying, moisture, valid }
    });
  };

  return (
    <div>
      <div className="card">
        <div className="card-title">🧱 Material Composition</div>

        {/* Composition bar */}
        <div className="comp-bar">
          <div className="comp-seg" style={{ width: `${x}%`, background: "#e85d2a" }} />
          <div className="comp-seg" style={{ width: `${y}%`, background: "#ffb347" }} />
          <div className="comp-seg" style={{ width: `${z}%`, background: "#7ec98c" }} />
        </div>
        <div className="comp-legend">
          <span><span className="comp-dot" style={{background:"#e85d2a"}}/>Cardboard {x.toFixed(0)}g</span>
          <span><span className="comp-dot" style={{background:"#ffb347"}}/>Paper {y.toFixed(0)}g</span>
          <span><span className="comp-dot" style={{background:"#7ec98c"}}/>Dry Leaves {z.toFixed(0)}g</span>
        </div>

        <div style={{ marginTop: 24 }}>
          {/* Cardboard slider */}
          <div className="slider-group">
            <div className="slider-label">
              <span className="slider-name">🟠 Cardboard (x)</span>
              <span className="slider-value">{x.toFixed(1)}<span>g</span></span>
            </div>
            <input type="range" min={0} max={100} step={0.5} value={x}
              onChange={e => handleX(e.target.value)} />
          </div>

          {/* Paper slider */}
          <div className="slider-group">
            <div className="slider-label">
              <span className="slider-name">🟡 Paper (y)</span>
              <span className="slider-value">{y.toFixed(1)}<span>g</span></span>
            </div>
            <input type="range" min={0} max={TOTAL_MASS - x} step={0.5} value={y}
              onChange={e => handleY(e.target.value)} />
          </div>

          {/* Leaves (locked) */}
          <div className="slider-group">
            <div className="slider-label">
              <span className="slider-name">🟢 Dry Leaves (z) — auto</span>
              <span className="slider-value">{z.toFixed(1)}<span>g</span></span>
            </div>
            <input type="range" min={0} max={100} step={0.5} value={z} readOnly
              style={{ opacity: .45, cursor: "default" }} />
          </div>

          <div className="remainder-bar">
            {balanced
              ? <span className="remainder-ok">✓ Total = {(x+y+z).toFixed(1)} g — balanced</span>
              : <span className="remainder-warn">⚠ Total = {(x+y+z).toFixed(1)} g (need exactly 100 g)</span>}
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="metrics-grid">
        <div className={`metric-box neutral`}>
          <div className="metric-label">Strength Score</div>
          <div className="metric-val" style={{color:"var(--glow)"}}>{fmt2(strength)}</div>
          <div className="metric-unit">pts  (0.8x + 0.6y + 0.4z)</div>
          <div className="prog-track">
            <div className="prog-fill" style={{ width: `${Math.min(100, (strength/80)*100)}%`, background:"var(--glow)" }} />
          </div>
        </div>

        <div className={`metric-box ${dryingOk ? "pass" : "fail"}`}>
          <div className="metric-label">Drying Time</div>
          <div className="metric-val">{fmt2(drying)}</div>
          <div className="metric-unit">days</div>
          <div className="metric-limit">Limit ≤ {MAX_DRYING_DAYS} days {dryingOk ? "✓" : "✗"}</div>
          <div className="prog-track">
            <div className="prog-fill" style={{ width: `${Math.min(100, (drying/MAX_DRYING_DAYS)*100)}%` }} />
          </div>
        </div>

        <div className={`metric-box ${moistureOk ? "pass" : "fail"}`}>
          <div className="metric-label">Moisture Content</div>
          <div className="metric-val">{fmt2(moisture)}</div>
          <div className="metric-unit">%</div>
          <div className="metric-limit">Limit ≤ {MAX_MOISTURE}% {moistureOk ? "✓" : "✗"}</div>
          <div className="prog-track">
            <div className="prog-fill" style={{ width: `${Math.min(100, (moisture/MAX_MOISTURE)*100)}%` }} />
          </div>
        </div>
      </div>

      {/* Verdict */}
      <div className={`verdict ${valid ? "valid" : "invalid"}`}>
        <div className="verdict-icon">{valid ? "✅" : "❌"}</div>
        <div className="verdict-text">
          <h3>{valid ? "Valid Composition" : "Not Valid Composition"}</h3>
          <p>{valid
            ? "All physical constraints are satisfied. Suitable for briquette, pellet, or brick production."
            : "One or more constraints are violated. Adjust the material ratios and try again."}</p>
        </div>
      </div>

      <button className="log-save-btn" onClick={saveToLog} disabled={!balanced}>
        + Save to Results Log
      </button>
    </div>
  );
}

// ─── DENSITY PANEL ────────────────────────────────────────────────────────
function DensityPanel({ onLog }) {
  const [product, setProduct] = useState("Briquette");
  const [shape, setShape] = useState("cylinder");
  const [massBefore, setMassBefore] = useState("");
  const [massAfter, setMassAfter]   = useState("");
  const [r, setR] = useState(""); const [h, setH] = useState("");
  const [l, setL] = useState(""); const [w, setW] = useState(""); const [bh, setBh] = useState("");
  const [result, setResult] = useState(null);

  const calculate = () => {
    const mb = parseFloat(massBefore), ma = parseFloat(massAfter);
    if (!mb || !ma || ma > mb) { alert("Enter valid masses (after ≤ before)."); return; }
    let volume;
    if (shape === "cylinder") {
      const rv = parseFloat(r), hv = parseFloat(h);
      if (!rv || !hv) { alert("Enter radius and height."); return; }
      volume = Math.PI * rv * rv * hv;
    } else {
      const lv = parseFloat(l), wv = parseFloat(w), hv = parseFloat(bh);
      if (!lv || !wv || !hv) { alert("Enter all block dimensions."); return; }
      volume = lv * wv * hv;
    }
    const rhoBefore = mb / volume;
    const rhoAfter  = ma / volume;
    const deltaRho  = rhoAfter - rhoBefore;
    const deltaPct  = (deltaRho / rhoBefore) * 100;
    setResult({ mb, ma, volume, rhoBefore, rhoAfter, deltaRho, deltaPct, product, shape });
  };

  const saveToLog = () => {
    if (!result) return;
    onLog({ type: "density", label: "density", time: now(), data: result });
  };

  return (
    <div>
      <div className="card">
        <div className="card-title">📦 Product Type</div>
        <div className="product-pills">
          {["Briquette","Pellet","Brick"].map(p => (
            <button key={p} className={`pill ${product===p?"active":""}`}
              onClick={() => { setProduct(p); setShape(p==="Brick"?"block":"cylinder"); setResult(null); }}>
              {p==="Briquette"?"🔶":p==="Pellet"?"⚪":"🧱"} {p}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-title">📐 Shape & Dimensions</div>
        {product !== "Brick" && (
          <div className="shape-toggle">
            <button className={`shape-btn ${shape==="cylinder"?"active":""}`} onClick={() => setShape("cylinder")}>
              <span className="shape-icon">🥫</span>Cylinder
            </button>
            <button className={`shape-btn ${shape==="block"?"active":""}`} onClick={() => setShape("block")}>
              <span className="shape-icon">📦</span>Block
            </button>
          </div>
        )}

        <div className="field-row">
          <div className="field-group">
            <label>Mass Before (g)</label>
            <input type="number" min={0} placeholder="e.g. 120" value={massBefore}
              onChange={e => { setMassBefore(e.target.value); setResult(null); }} />
          </div>
          <div className="field-group">
            <label>Mass After (g)</label>
            <input type="number" min={0} placeholder="e.g. 95" value={massAfter}
              onChange={e => { setMassAfter(e.target.value); setResult(null); }} />
          </div>
        </div>

        {shape === "cylinder" ? (
          <div className="field-row">
            <div className="field-group">
              <label>Radius (cm)</label>
              <input type="number" min={0} placeholder="e.g. 3.5" value={r}
                onChange={e => { setR(e.target.value); setResult(null); }} />
            </div>
            <div className="field-group">
              <label>Height (cm)</label>
              <input type="number" min={0} placeholder="e.g. 8.0" value={h}
                onChange={e => { setH(e.target.value); setResult(null); }} />
            </div>
          </div>
        ) : (
          <div className="field-row">
            <div className="field-group">
              <label>Length (cm)</label>
              <input type="number" min={0} placeholder="e.g. 10" value={l}
                onChange={e => { setL(e.target.value); setResult(null); }} />
            </div>
            <div className="field-group">
              <label>Width (cm)</label>
              <input type="number" min={0} placeholder="e.g. 5" value={w}
                onChange={e => { setW(e.target.value); setResult(null); }} />
            </div>
            <div className="field-group">
              <label>Height (cm)</label>
              <input type="number" min={0} placeholder="e.g. 4" value={bh}
                onChange={e => { setBh(e.target.value); setResult(null); }} />
            </div>
          </div>
        )}

        <button className="calc-btn" onClick={calculate}>Calculate Density</button>
      </div>

      {result && (
        <div className="card">
          <div className="card-title">📊 Density Results · {result.product}</div>
          <table className="density-table">
            <thead>
              <tr><th>Metric</th><th>Before Drying</th><th>After Drying</th></tr>
            </thead>
            <tbody>
              <tr><td>Mass (g)</td><td>{fmt2(result.mb)}</td><td>{fmt2(result.ma)}</td></tr>
              <tr><td>Volume (cm³)</td><td colSpan={2} style={{color:"var(--glow)"}}>{fmt4(result.volume)}</td></tr>
              <tr><td>Density (g/cm³)</td><td>{fmt4(result.rhoBefore)}</td><td>{fmt4(result.rhoAfter)}</td></tr>
            </tbody>
          </table>

          <div className="delta-row">
            <div className={`delta-val ${result.deltaRho < 0 ? "neg" : "pos"}`}>
              {result.deltaPct >= 0 ? "+" : ""}{fmt2(result.deltaPct)}%
            </div>
            <div className="delta-desc">
              <strong>Density {result.deltaRho < 0 ? "decreased" : "increased"} by {Math.abs(result.deltaPct).toFixed(2)}%</strong><br/>
              {result.deltaRho < 0
                ? "Water loss reduced mass; volume stayed constant → lower density, potentially higher porosity."
                : "Density increased, possibly due to significant shrinkage during drying."}
            </div>
          </div>

          <button className="log-save-btn" onClick={saveToLog}>+ Save to Results Log</button>
        </div>
      )}
    </div>
  );
}

// ─── RESULTS LOG ──────────────────────────────────────────────────────────
function LogPanel({ entries, onClear }) {
  return (
    <div className="log-section">
      <div className="log-header">
        <div className="log-title">Results Log</div>
        {entries.length > 0 && (
          <button className="log-clear" onClick={onClear}>Clear All</button>
        )}
      </div>

      {entries.length === 0
        ? <div className="log-empty">— No results saved yet —</div>
        : [...entries].reverse().map((e, i) => (
          <div key={i} className={`log-entry ${e.label}`}>
            <div className="log-entry-head">{e.time} · {e.type === "strength" ? "Part A · Strength" : "Part B · Density"}</div>
            {e.type === "strength"
              ? `x=${e.data.x.toFixed(1)}g  y=${e.data.y.toFixed(1)}g  z=${e.data.z.toFixed(1)}g  |  Strength: ${fmt2(e.data.strength)}  Drying: ${fmt2(e.data.drying)} days  Moisture: ${fmt2(e.data.moisture)}%  |  ${e.data.valid ? "✅ VALID" : "❌ INVALID"}`
              : `${e.data.product} · Vol: ${fmt4(e.data.volume)} cm³  |  ρ before: ${fmt4(e.data.rhoBefore)} g/cm³  ρ after: ${fmt4(e.data.rhoAfter)} g/cm³  |  Δ: ${e.data.deltaPct >= 0 ? "+" : ""}${fmt2(e.data.deltaPct)}%`
            }
          </div>
        ))}
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("strength");
  const [log, setLog] = useState([]);

  const addLog = entry => setLog(prev => [...prev, entry]);
  const clearLog = () => setLog([]);

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <header className="header">
          <div className="logo-flame">🔥</div>
          <div className="logo-title">BACKBURNER</div>
          <div className="logo-sub">Bringing Waste Back to the Burner · STEAM Project Analyzer</div>
        </header>

        <nav className="nav">
          <button className={`nav-btn ${tab==="strength"?"active":""}`} onClick={() => setTab("strength")}>
            Part A · Strength Calculator
          </button>
          <button className={`nav-btn ${tab==="density"?"active":""}`} onClick={() => setTab("density")}>
            Part B · Density Calculator
          </button>
        </nav>

        {tab === "strength"
          ? <StrengthPanel onLog={addLog} />
          : <DensityPanel onLog={addLog} />}

        <LogPanel entries={log} onClear={clearLog} />
      </div>
    </>
  );
}