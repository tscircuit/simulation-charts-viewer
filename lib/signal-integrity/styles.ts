export const signalIntegrityStyles = `
.simv-si{container:simv-si / inline-size;display:flex;min-width:0;background:#fff;color:#1f2937;font:12px/1.5 system-ui,sans-serif;box-sizing:border-box;overflow:hidden;color-scheme:light}
.simv-si *{box-sizing:border-box}.simv-si button,.simv-si select{font:inherit;color:inherit}
.simv-si button{cursor:pointer}.simv-si button:focus-visible,.simv-si select:focus-visible{outline:2px solid #2563eb;outline-offset:-2px}
.simv-si-channels{width:160px;flex:none;border-right:1px solid #e5e7eb;overflow:auto;padding:10px 0}
.simv-si-channels h2{font:500 12px/1.5 system-ui,sans-serif;color:#64748b;margin:0 12px 10px}
.simv-si-channel{display:block;width:100%;background:transparent;border:0;border-left:2px solid transparent;text-align:left;padding:10px}
.simv-si-channel[aria-pressed=true]{background:#eff6ff;border-left-color:#2563eb;color:#1d4ed8}
.simv-si-channel small{display:block;color:#526176;font-size:10px;overflow-wrap:anywhere}
.simv-si-main{display:flex;flex:1;flex-direction:column;min-width:0;min-height:0}
.simv-si-geometry{flex:none;min-height:0;border-bottom:1px solid #e5e7eb;overflow:hidden;display:flex;flex-direction:column}
.simv-si-toolbar{display:flex;align-items:center;gap:12px;min-height:38px;border-bottom:1px solid #edf0f3;padding:0 10px;flex-wrap:wrap;flex:none}
.simv-si-tabs{display:flex;gap:16px}.simv-si-tabs button{padding:10px 0 8px;background:none;border:0;border-bottom:2px solid transparent;color:#64748b}
.simv-si-tabs button[aria-selected=true]{color:#1f2937;border-bottom-color:#2563eb}.simv-si-tabs button:disabled{cursor:default;opacity:.45}
.simv-si-section-select{display:flex;align-items:center;gap:6px;margin-left:auto;color:#64748b}
.simv-si-section-select select,.simv-si-eye-select{border:1px solid #e5e7eb;background:#fff;padding:3px;max-width:150px}
.simv-si-board{flex:1;min-height:0;overflow:hidden}.simv-si-board>p,.simv-si-empty{padding:16px;color:#64748b;margin:0}
.simv-si-section{display:flex;align-items:flex-start;gap:16px;padding:12px;min-height:0;height:100%;overflow:auto}
.simv-si-section svg{display:block;min-width:240px;flex:1;width:0;height:100%;min-height:280px;max-height:100%;font:12px system-ui,sans-serif;fill:#475569}
.simv-si-properties{border-collapse:collapse;flex:none;font-size:11px;min-width:205px;align-self:flex-start}
.simv-si-properties th,.simv-si-properties td{padding:3px 0;border-bottom:1px solid #edf0f3;text-align:left;white-space:nowrap}
.simv-si-properties th{font-weight:400;color:#64748b;padding-right:18px}.simv-si-properties td{text-align:right;font-variant-numeric:tabular-nums}
.simv-si-results{display:flex;flex:1;min-height:0;flex-direction:column}.simv-si-chart{flex:1;min-height:0;overflow:auto}
.simv-si-only-channel{color:#64748b;margin-left:auto;font-size:11px}
@container simv-si (max-width:640px){.simv-si-channels{width:100px}.simv-si-channel{padding:8px 6px}.simv-si-channel small{font-size:9px}.simv-si-section{flex-direction:column;align-items:stretch;gap:0}.simv-si-section svg{width:100%;min-width:0;height:180px;min-height:180px;flex:none}.simv-si-properties{width:100%;min-width:0;align-self:stretch}.simv-si-properties th{white-space:normal;padding-right:8px}.simv-si-toolbar{gap:8px}.simv-si-section-select{font-size:10px}.simv-si-tabs{gap:12px}}
`
