import type { SimulationPcbDriverReceiverChannel } from "circuit-json"
import { type CSSProperties, useId, useMemo, useRef, useState } from "react"
import { SimulationChartsViewer } from "../components/SimulationChartsViewer"
import { getSimulationOptions } from "../data/get-simulation-result"
import { isSwitchingChannel } from "../data/is-switching-channel"
import type { SimulationCircuitJson } from "../data/types"
import { useContainerHeight } from "../utils/use-container-height"
import { channelCircuit, endpointLabel } from "./channel-circuit"
import { SignalIntegrityBoard } from "./SignalIntegrityBoard"
import { SignalIntegrityCrossSection } from "./SignalIntegrityCrossSection"
import { signalIntegrityStyles } from "./styles"
import { navigateTabs } from "./tab-navigation"
import type { SignalIntegritySection } from "./types"

export interface SignalIntegrityViewerProps {
  circuitJson: SimulationCircuitJson
  /** Host-provided extraction geometry and optional per-metre line parameters. */
  sections?: readonly SignalIntegritySection[]
  channelId?: SignalIntegrityChannelId
  onChannelChange?: (channelId: SignalIntegrityChannelId) => void
  sectionId?: string
  onSectionChange?: (sectionId: string) => void
  initialGeometryView?: "board" | "cross_section"
  initialResultView?: "waveform" | "eye"
  height?: number
  geometryHeight?: number
  containerStyle?: CSSProperties
  className?: string
}

type SignalIntegrityChannelId =
  SimulationPcbDriverReceiverChannel["simulation_pcb_driver_receiver_channel_id"]

const EMPTY_SECTIONS: readonly SignalIntegritySection[] = []
// Keep board controls usable while reserving a full chart in short hosts.
const MIN_GEOMETRY_HEIGHT = 120
const MIN_RESULTS_HEIGHT = 300

/** Coordinate existing board and chart viewers around one selected channel. */
export function SignalIntegrityViewer({
  circuitJson,
  sections = EMPTY_SECTIONS,
  channelId,
  onChannelChange,
  sectionId,
  onSectionChange,
  initialGeometryView = "board",
  initialResultView = "waveform",
  height = 760,
  geometryHeight = 360,
  containerStyle,
  className = "",
}: SignalIntegrityViewerProps): React.JSX.Element {
  const id = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const containerHeight = useContainerHeight({
    containerRef,
    initialHeight: height,
  })
  const channels = useMemo(
    () =>
      circuitJson.filter(
        (record): record is SimulationPcbDriverReceiverChannel =>
          record.type === "simulation_pcb_driver_receiver_channel",
      ),
    [circuitJson],
  )
  const [localChannelId, setLocalChannelId] =
    useState<SignalIntegrityChannelId>()
  const [localSectionId, setLocalSectionId] = useState<string>()
  const [localEyeId, setLocalEyeId] = useState<string>()
  const [geometryView, setGeometryView] = useState(initialGeometryView)
  const [resultView, setResultView] = useState(initialResultView)
  const activeChannelId =
    channelId ??
    (channels.some(
      (channel) =>
        channel.simulation_pcb_driver_receiver_channel_id === localChannelId,
    )
      ? localChannelId
      : channels[0]?.simulation_pcb_driver_receiver_channel_id)
  const channel = channels.find(
    (entry) =>
      entry.simulation_pcb_driver_receiver_channel_id === activeChannelId,
  )
  const channelSections = useMemo(
    () => sections.filter((section) => section.channelId === activeChannelId),
    [sections, activeChannelId],
  )
  const activeSectionId =
    sectionId ??
    (channelSections.some((section) => section.id === localSectionId)
      ? localSectionId
      : channelSections[0]?.id)
  const section = channelSections.find((entry) => entry.id === activeSectionId)
  const plottedCircuit = useMemo(
    () => (channel ? channelCircuit({ circuitJson, channel }) : []),
    [circuitJson, channel],
  )
  const eyes =
    channel && isSwitchingChannel(channel)
      ? (getSimulationOptions(plottedCircuit).find(
          (option) => option.kind === "channel",
        )?.eyes ?? [])
      : []
  const eye = eyes.find((entry) => entry.id === localEyeId) ?? eyes[0]
  const activeResultView = resultView === "eye" && eye ? "eye" : "waveform"
  const diagramHeight = Math.min(
    geometryHeight,
    Math.max(MIN_GEOMETRY_HEIGHT, containerHeight - MIN_RESULTS_HEIGHT),
  )
  if (!channel)
    return (
      <div
        ref={containerRef}
        className={`simv-si ${className}`}
        style={{ height, ...containerStyle }}
      >
        <style>{signalIntegrityStyles}</style>
        <p className="simv-si-empty" role="status">
          {channelId
            ? "Selected channel was not found."
            : "No PCB channel simulations found."}
        </p>
      </div>
    )
  return (
    <div
      ref={containerRef}
      className={`simv-si ${className}`}
      style={{ height, ...containerStyle }}
      aria-label="Signal integrity inspection"
    >
      <style>{signalIntegrityStyles}</style>
      {channels.length > 1 && (
        <div className="simv-si-channels" role="group" aria-label="Channels">
          <h2>Channels</h2>
          {channels.map((entry) => {
            const entryId = entry.simulation_pcb_driver_receiver_channel_id
            return (
              <button
                type="button"
                key={entryId}
                className="simv-si-channel"
                aria-pressed={entryId === activeChannelId}
                onClick={() => {
                  setLocalChannelId(entryId)
                  setLocalSectionId(undefined)
                  setLocalEyeId(undefined)
                  onChannelChange?.(entryId)
                }}
              >
                {entry.name}
                <small>
                  {endpointLabel({ circuitJson, endpoint: entry.driver })} →{" "}
                  {entry.receivers
                    .map((endpoint) => endpointLabel({ circuitJson, endpoint }))
                    .join(", ")}
                </small>
              </button>
            )
          })}
        </div>
      )}
      <div className="simv-si-main">
        <div className="simv-si-geometry" style={{ height: diagramHeight }}>
          <div className="simv-si-toolbar">
            <div
              className="simv-si-tabs"
              role="tablist"
              aria-label="Geometry view"
              onKeyDown={navigateTabs}
            >
              {(["board", "cross_section"] as const).map((view) => (
                <button
                  type="button"
                  role="tab"
                  id={`${id}-${view}`}
                  aria-controls={`${id}-geometry`}
                  aria-selected={geometryView === view}
                  tabIndex={geometryView === view ? 0 : -1}
                  key={view}
                  onClick={() => setGeometryView(view)}
                >
                  {view === "board" ? "Board" : "Cross-section"}
                </button>
              ))}
            </div>
            {channelSections.length > 0 && (
              <label className="simv-si-section-select">
                Section
                <select
                  aria-label="Route section"
                  value={activeSectionId}
                  onChange={(event) => {
                    setLocalSectionId(event.target.value)
                    onSectionChange?.(event.target.value)
                  }}
                >
                  {channelSections.map((entry, index) => (
                    <option key={entry.id} value={entry.id}>
                      {index + 1} · {entry.layer}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div
            className="simv-si-board"
            role="tabpanel"
            id={`${id}-geometry`}
            aria-labelledby={`${id}-${geometryView}`}
          >
            {geometryView === "board" ? (
              <SignalIntegrityBoard
                circuitJson={circuitJson}
                selectedSection={section}
              />
            ) : section ? (
              <SignalIntegrityCrossSection section={section} />
            ) : (
              <p role="status">
                {sectionId
                  ? "Selected section was not found in this channel."
                  : "No extracted cross-sections available for this channel."}
              </p>
            )}
          </div>
        </div>
        <div className="simv-si-results">
          <div className="simv-si-toolbar">
            <div
              className="simv-si-tabs"
              role="tablist"
              aria-label="Result view"
              onKeyDown={navigateTabs}
            >
              {(["waveform", "eye"] as const).map((view) => (
                <button
                  type="button"
                  role="tab"
                  key={view}
                  id={`${id}-${view}`}
                  aria-controls={`${id}-results`}
                  aria-selected={activeResultView === view}
                  tabIndex={activeResultView === view ? 0 : -1}
                  disabled={view === "eye" && !eye}
                  onClick={() => setResultView(view)}
                >
                  {view === "waveform" ? "Waveform" : "Eye"}
                </button>
              ))}
            </div>
            {activeResultView === "eye" && eyes.length > 1 && (
              <select
                className="simv-si-eye-select"
                aria-label="Eye diagram"
                value={eye?.id}
                onChange={(event) => setLocalEyeId(event.target.value)}
              >
                {eyes.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            )}
            <span className="simv-si-only-channel">{channel.name}</span>
          </div>
          <div
            className="simv-si-chart"
            role="tabpanel"
            id={`${id}-results`}
            aria-labelledby={`${id}-${activeResultView}`}
          >
            <SimulationChartsViewer
              key={activeChannelId}
              circuitJson={plottedCircuit}
              simulationExperimentId={
                channel.simulation_pcb_transient_channel_simulation_id
              }
              eyeDiagramId={activeResultView === "eye" ? eye?.id : ""}
              hideControls
              height={containerHeight - diagramHeight - 40}
              containerStyle={{ height: "100%", minHeight: 220 }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
