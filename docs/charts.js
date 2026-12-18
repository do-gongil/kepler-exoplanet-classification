// Charts overlay for the space map: the same Kepler objects as two 2D plots in
// draggable/resizable widgets (gridstack). Filters are shared with the map
// (passed in), and clicking a dot hands the star to the map's panel preview.
// Plotly and gridstack load on first open.
import { CAND_SCALE } from "./points.js";
import { FIELD } from "./geo.js";

const PLOTLY = "https://cdn.plot.ly/plotly-2.35.2.min.js";
const GRIDSTACK_JS = "https://cdn.jsdelivr.net/npm/gridstack@10.3.1/dist/gridstack-all.js";
const GRIDSTACK_CSS = "https://cdn.jsdelivr.net/npm/gridstack@10.3.1/dist/gridstack.min.css";
const LAYOUT_KEY = "kepler-chart-layout-v1";
const VIEWS = {
  pr: { title: "Orbital period × planet radius", hover: "Orbit %{x:.2f} days · Radius %{y:.2f}× Earth" },
  sky: { title: "Where they are on the sky", hover: "RA %{x:.2f}° · Dec %{y:.2f}°" },
};

export function createCharts({ D, STATUS, filters, onPick, selectedRows }) {
  const el = document.getElementById("charts"), gridEl = document.getElementById("chartGrid");
  let loading = null, grid = null;
  const plots = {};
  const narrowMq = matchMedia("(max-width: 860px)");
  const narrow = () => narrowMq.matches;
  const pct = p => Math.round(p * 100) + "%";
  const idx = pred => { const out = []; for (let i = 0; i < D.kepid.length; i++) if (pred(i)) out.push(i); return out; };

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => rej(new Error(src + " failed to load"));
      document.head.append(s);
    });
  }
  function load() {
    loading ??= (async () => {
      const link = document.createElement("link");
      link.rel = "stylesheet"; link.href = GRIDSTACK_CSS;
      document.head.append(link);
      await Promise.all([loadScript(PLOTLY), loadScript(GRIDSTACK_JS)]);
    })().catch(e => { loading = null; throw e; });
    return loading;
  }

  function setupGrid() {
    if (grid) return;
    const GS = window.GridStack.GridStack || window.GridStack;
    grid = GS.init({
      column: 12, cellHeight: 90, margin: 8, float: false,
      columnOpts: { breakpointForWindow: true, breakpoints: [{ w: 860, c: 1 }] },
      handle: ".chart-widget h3", staticGrid: narrow(),
    }, gridEl);
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LAYOUT_KEY) || "null"); }
    catch { localStorage.removeItem(LAYOUT_KEY); }
    for (const view of Object.keys(VIEWS)) {
      const pos = (Array.isArray(saved) && saved.find(l => l.id === view)) ||
        (view === "pr" ? { x: 0, y: 0, w: 12, h: 4 } : { x: 0, y: 4, w: 12, h: 4 });
      grid.addWidget({
        id: view, ...pos,
        content: `<div class="chart-widget"><h3>${VIEWS[view].title}</h3>` +
          `<div class="plot" role="img" aria-label="${VIEWS[view].title}. Plot of Kepler objects; click a dot to preview its star in the panel"></div></div>`,
      });
      plots[view] = gridEl.querySelector(`[gs-id="${view}"] .plot`);
      let timer = null;
      new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => { if (window.Plotly) Plotly.Plots.resize(plots[view]); }, 120);
      }).observe(plots[view]);
    }
    grid.on("change", () => {
      if (narrow()) return;  // keep the desktop layout; the 1-column phone layout is not saved
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(grid.save(false)));
    });
    narrowMq.addEventListener("change", e => grid.setStatic(e.matches));
    document.getElementById("layoutReset").onclick = () => {
      localStorage.removeItem(LAYOUT_KEY);
      grid.update(gridEl.querySelector('[gs-id="pr"]'), { x: 0, y: 0, w: 12, h: 4 });
      grid.update(gridEl.querySelector('[gs-id="sky"]'), { x: 0, y: 4, w: 12, h: 4 });
    };
  }

  const xy = (view, ids) => view === "sky"
    ? { x: ids.map(i => D.ra[i]), y: ids.map(i => D.dec[i]) }
    : { x: ids.map(i => D.koi_period[i]), y: ids.map(i => D.koi_prad[i]) };
  const trace = (view, ids, marker) => ({
    type: "scattergl", mode: "markers", ...xy(view, ids), marker,
    customdata: ids.map(i => D.kepid[i]),
    text: ids.map(i => `<b>${D.kepoi_name[i]}</b>  ${STATUS[D.koi_disposition[i]][0]}` + (D.p_confirmed_like[i] != null ? `<br>Resembles known planets: ${pct(D.p_confirmed_like[i])}` : "")),
    hovertemplate: `%{text}<br>${VIEWS[view].hover}<extra></extra>`,
  });

  function drawView(view, f, k, c) {
    const traces = [
      trace(view, f, { size: 4, color: "#5a5379", opacity: 0.55 }),
      trace(view, k, { size: 6, symbol: "diamond", color: k.map(i => D.p_confirmed_like[i]), opacity: k.map(i => 0.6 + 0.4 * D.p_confirmed_like[i]), colorscale: CAND_SCALE, cmin: 0, cmax: 1, line: { width: 0 } }),
      trace(view, c, narrow() ? { size: 4, color: "#d9d2ff", opacity: 0.6 } : { size: 5, color: "#d9d2ff", opacity: 0.85 }),
    ];
    const sel = selectedRows();
    if (sel.length) {
      const s = xy(view, view === "sky" ? sel.slice(0, 1) : sel);
      traces.push({ type: "scatter", mode: "markers", hoverinfo: "skip", ...s, marker: { size: 16, symbol: "circle-open", color: "#ffffff", line: { width: 1.5 } } });
    }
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
      // ponytail: clips 2 objects past 2,500 d; pan to see them
      layout.xaxis = { ...axis, type: "log", title: { text: "Orbital period (days)", font: { size: 13 } }, range: [-0.45, 3.4], tickvals: [1, 10, 100, 1000], ticktext: ["1", "10", "100", "1,000"] };
      layout.yaxis = { ...axis, type: "log", title: { text: "Planet radius (Earth = 1)", font: { size: 13 } }, range: [-0.5, 2], tickvals: [0.5, 1, 2, 4, 10, 20, 50, 100], ticktext: ["0.5", "1", "2", "4", "10", "20", "50", "100"] };
    } else {
      // east is left on a sky map; one degree of RA is cos(dec) degrees of sky
      layout.xaxis = { ...axis, autorange: "reversed", title: { text: "Right ascension (°) · east ←", font: { size: 13 } }, ticksuffix: "°" };
      layout.yaxis = { ...axis, title: { text: "Declination (°)", font: { size: 13 } }, ticksuffix: "°", scaleanchor: "x", scaleratio: 1 / Math.cos(FIELD.dec * Math.PI / 180) };
    }
    Plotly.react(plots[view], traces, layout, { responsive: true, displaylogo: false, modeBarButtonsToRemove: ["select2d", "lasso2d", "autoScale2d"] });
    if (!plots[view].dataset.bound) {
      plots[view].dataset.bound = "1";
      plots[view].on("plotly_click", e => {
        const id = e.points[0]?.customdata;
        if (id != null) onPick(id);
      });
    }
  }

  function draw() {
    const { show, pMin } = filters;
    const f = idx(i => show.F && D.koi_disposition[i] === "F");
    const k = idx(i => show.K && D.koi_disposition[i] === "K" && (D.p_confirmed_like[i] ?? 0) >= pMin);
    const c = idx(i => show.C && D.koi_disposition[i] === "C");
    document.getElementById("shown").textContent = `${(f.length + k.length + c.length).toLocaleString("en")} shown`;
    for (const view of Object.keys(VIEWS)) drawView(view, f, k, c);
  }

  return {
    get open() { return !el.hidden; },
    async show() {
      el.hidden = false;
      try { await load(); setupGrid(); draw(); }
      catch { document.getElementById("shown").textContent = "Charts could not load. Check your connection and try again."; }
    },
    hide() { el.hidden = true; },
    redraw() { if (!el.hidden && window.Plotly && grid) draw(); },
  };
}
