// Charts overlay for the space map: the same Kepler objects as 2D plots. Filters are shared with the
// map (passed in), and clicking a dot hands the star to the map. Plotly loads on first open.
const PLOTLY = "https://cdn.plot.ly/plotly-2.35.2.min.js";
const CAND_SCALE = [[0, "#5641c4"], [0.55, "#8b5cf6"], [0.8, "#d65fd0"], [1, "#ff8fd8"]];
const FIELD_DEC = 44.5;
const VIEWS = {
  pr: { title: "Orbital period × planet radius", hover: "Orbit %{x:.2f} days · Radius %{y:.2f}× Earth" },
  sky: { title: "Where they are on the sky", hover: "RA %{x:.2f}° · Dec %{y:.2f}°" },
};

export function createCharts({ D, STATUS, filters, onPick, selectedRows }) {
  const el = document.getElementById("charts"), plotEl = document.getElementById("plot");
  let view = "pr", loading = null, bound = false;
  const narrow = () => matchMedia("(max-width: 860px)").matches;
  const pct = p => Math.round(p * 100) + "%";
  const idx = pred => { const out = []; for (let i = 0; i < D.kepid.length; i++) if (pred(i)) out.push(i); return out; };

  function load() {
    loading ??= new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = PLOTLY; s.onload = res; s.onerror = () => { loading = null; rej(new Error("Plotly failed to load")); };
      document.head.append(s);
    });
    return loading;
  }
  const xy = ids => view === "sky" ? { x: ids.map(i => D.ra[i]), y: ids.map(i => D.dec[i]) } : { x: ids.map(i => D.koi_period[i]), y: ids.map(i => D.koi_prad[i]) };
  const trace = (ids, marker) => ({
    type: "scatter", mode: "markers", ...xy(ids), marker,  // ponytail: SVG renderer; fine for 9k points
    customdata: ids.map(i => D.kepid[i]),
    text: ids.map(i => `<b>${D.kepoi_name[i]}</b>  ${STATUS[D.koi_disposition[i]][0]}` + (D.p_confirmed_like[i] != null ? `<br>Resembles known planets: ${pct(D.p_confirmed_like[i])}` : "")),
    hovertemplate: `%{text}<br>${VIEWS[view].hover}<extra></extra>`,
  });

  function draw() {
    const { show, pMin } = filters;
    const f = idx(i => show.F && D.koi_disposition[i] === "F");
    const k = idx(i => show.K && D.koi_disposition[i] === "K" && (D.p_confirmed_like[i] ?? 0) >= pMin);
    const c = idx(i => show.C && D.koi_disposition[i] === "C");
    const traces = [
      trace(f, { size: 4, color: "#5a5379", opacity: 0.55 }),
      trace(k, { size: 6, symbol: "diamond", color: k.map(i => D.p_confirmed_like[i]), opacity: k.map(i => 0.6 + 0.4 * D.p_confirmed_like[i]), colorscale: CAND_SCALE, cmin: 0, cmax: 1, line: { width: 0 } }),
      trace(c, narrow() ? { size: 4, color: "#d9d2ff", opacity: 0.6 } : { size: 5, color: "#d9d2ff", opacity: 0.85 }),
    ];
    const sel = selectedRows();
    if (sel.length) {
      const s = xy(view === "sky" ? sel.slice(0, 1) : sel);
      traces.push({ type: "scatter", mode: "markers", hoverinfo: "skip", ...s, marker: { size: 16, symbol: "circle-open", color: "#ffffff", line: { width: 1.5 } } });
    }
    document.getElementById("chartsTitle").textContent = VIEWS[view].title;
    document.getElementById("shown").textContent = `${(f.length + k.length + c.length).toLocaleString("en")} shown`;
    const axis = { gridcolor: "rgba(255,255,255,0.05)", zeroline: false, linecolor: "rgba(255,255,255,0.12)", tickfont: { color: "rgba(239,237,253,0.64)", size: 12 } };
    const layout = {
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", showlegend: false, uirevision: view,
      font: { family: "Geist, system-ui, sans-serif", color: "#efedfd" },
      hoverlabel: { bgcolor: "#140b33", bordercolor: "#7c5cff", font: { family: "Geist, system-ui, sans-serif", color: "#efedfd", size: 13 } },
      modebar: { bgcolor: "rgba(0,0,0,0)", color: "rgba(239,237,253,0.45)", activecolor: "#a48fff" },
      hovermode: "closest", hoverdistance: 24, dragmode: narrow() ? false : "zoom",
      margin: { t: 12, r: 16, b: 52, l: 60 },
    };
    if (view === "pr") {
      layout.xaxis = { ...axis, type: "log", title: { text: "Orbital period (days)", font: { size: 13 } }, range: [-0.45, 3.4], tickvals: [1, 10, 100, 1000], ticktext: ["1", "10", "100", "1,000"] };  // ponytail: clips 2 objects past 2,500 d; pan to see them
      layout.yaxis = { ...axis, type: "log", title: { text: "Planet radius (Earth = 1)", font: { size: 13 } }, range: [-0.5, 2], tickvals: [0.5, 1, 2, 4, 10, 20, 50, 100], ticktext: ["0.5", "1", "2", "4", "10", "20", "50", "100"] };
    } else {
      // east is left on a sky map; one degree of RA is cos(dec) degrees of sky
      layout.xaxis = { ...axis, autorange: "reversed", title: { text: "Right ascension (°) · east ←", font: { size: 13 } }, ticksuffix: "°" };
      layout.yaxis = { ...axis, title: { text: "Declination (°)", font: { size: 13 } }, ticksuffix: "°", scaleanchor: "x", scaleratio: 1 / Math.cos(FIELD_DEC * Math.PI / 180) };
    }
    Plotly.react(plotEl, traces, layout, { responsive: true, displaylogo: false, modeBarButtonsToRemove: ["select2d", "lasso2d", "autoScale2d"] });
    if (!bound) {
      plotEl.on("plotly_click", e => { const id = e.points[0]?.customdata; if (id != null) onPick(id); });
      bound = true;
    }
  }

  for (const b of el.querySelectorAll(".views button")) b.onclick = () => {
    view = b.dataset.view;
    for (const o of el.querySelectorAll(".views button")) o.setAttribute("aria-pressed", o === b);
    draw();
  };

  return {
    get open() { return !el.hidden; },
    async show() {
      el.hidden = false;
      try { await load(); draw(); }
      catch { document.getElementById("shown").textContent = "Charts could not load. Check your connection and try again."; }
    },
    hide() { el.hidden = true; },
    redraw() { if (!el.hidden && window.Plotly) draw(); },
  };
}
