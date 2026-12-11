import type { SimulationPcbDriverReceiverChannel } from "circuit-json"

/** A disabled or constant driver has no transitions to fold into an eye. */
export function isSwitchingChannel(
  channel: SimulationPcbDriverReceiverChannel,
): boolean {
  return (
    channel.driver_disabled !== true &&
    !/^0+$|^1+$/.test(channel.pattern.replaceAll(/\s/g, ""))
  )
}
