export const styles = `
.simv { --simv-bg:#fff; --simv-text:#222; --simv-muted:#626971; --simv-grid:#edf0f2; --simv-zero:#d6dbe0; --simv-border:#dde1e5; --simv-accent:#2563eb; position:relative; display:flex; flex-direction:column; min-width:0; min-height:200px; background:var(--simv-bg); color:var(--simv-text); font:13px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; color-scheme:light; overflow:hidden; }
.simv *, .simv *::before, .simv *::after { box-sizing:border-box; }
.simv button, .simv select { font:inherit; color:inherit; }
.simv button { cursor:pointer; }
.simv button:focus-visible, .simv select:focus-visible, .simv [tabindex]:focus-visible { outline:2px solid var(--simv-accent); outline-offset:-2px; }
.simv-selectors { display:flex; align-items:center; flex-wrap:wrap; gap:8px; padding:8px 12px 0; flex:none; }
.simv-selectors select { min-width:0; max-width:100%; border:1px solid var(--simv-border); border-radius:4px; background:var(--simv-bg); padding:5px 24px 5px 8px; font-size:12px; text-overflow:ellipsis; }
.simv-results { flex:1; min-height:0; min-width:0; overflow:auto; display:flex; flex-direction:column; padding:8px 12px; gap:12px; }
.simv-chart { flex:none; display:flex; flex-direction:column; min-width:0; min-height:228px; }
.simv-chart-heading { display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:24px; }
.simv-chart h3 { margin:0; font-size:12px; font-weight:500; color:var(--simv-muted); }
.simv-coordinate-actions { display:flex; align-items:center; gap:8px; }
.simv-coordinate { display:flex; align-items:center; min-height:24px; font:11px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace; color:var(--simv-muted); }
.simv .simv-unpin { min-width:44px; min-height:24px; border:0; border-radius:2px; background:transparent; padding:2px 4px; color:var(--simv-muted); font-size:12px; }
.simv .simv-unpin:hover { color:var(--simv-text); text-decoration:underline; text-underline-offset:3px; }
.simv-legend { display:flex; align-items:flex-start; flex-wrap:wrap; gap:4px 20px; padding:2px 0 5px; }
.simv-trace { display:flex; flex-direction:column; align-items:flex-start; min-width:0; max-width:100%; border:0; border-radius:2px; background:transparent; padding:2px 0; text-align:left; }
.simv-trace-label { display:flex; align-items:center; gap:6px; font-size:12px; overflow-wrap:anywhere; }
.simv-trace-line { display:inline-block; width:14px; height:2px; flex:none; vertical-align:middle; }
.simv-trace-value { display:block; padding-left:20px; font:11px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace; min-height:15px; }
.simv-trace[aria-pressed=false] { color:var(--simv-muted); }
.simv-trace[aria-pressed=false] .simv-trace-label { text-decoration:line-through; }
.simv-trace[aria-pressed=false] .simv-trace-line { background:var(--simv-muted) !important; }
.simv-plot { position:relative; flex:none; min-width:0; min-height:180px; aspect-ratio:16 / 10; max-height:360px; }
.simv-plot svg { display:block; overflow:hidden; font-family:ui-monospace,SFMono-Regular,Consolas,monospace; cursor:default; touch-action:pan-y; }
.simv-plot text { fill:var(--simv-muted); }
.simv-cursor line { stroke:var(--simv-muted); stroke-width:1; }
.simv-pane-empty { position:absolute; inset:0; display:flex; justify-content:center; align-items:center; background:var(--simv-bg); color:var(--simv-muted); font-size:12px; pointer-events:none; }
.simv-message { flex:1; min-height:180px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; padding:20px; text-align:center; overflow-wrap:anywhere; }
.simv-message strong { font-size:13px; font-weight:500; }
.simv-message p { margin:0; color:var(--simv-muted); max-width:52ch; }
.simv-notice { flex:none; padding:8px 0; margin:0; font-size:12px; overflow-wrap:anywhere; }
.simv-table { width:100%; border-collapse:collapse; font-size:13px; table-layout:fixed; }
.simv-table th, .simv-table td { padding:10px 8px; border-bottom:1px solid var(--simv-border); overflow-wrap:anywhere; }
.simv-table th { color:var(--simv-muted); font-weight:500; text-align:left; }
.simv-table td .simv-trace-line { margin-right:8px; }
.simv-table th:last-child, .simv-table td:last-child { text-align:right; }
.simv-table td:last-child { font-family:ui-monospace,SFMono-Regular,Consolas,monospace; font-variant-numeric:tabular-nums; }
.simv-sr-only { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
`
