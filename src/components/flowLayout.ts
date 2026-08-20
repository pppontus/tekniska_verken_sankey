export const FLOW_CARD_HEIGHT = 78
export const FLOW_CARD_GAP = 12
export const FLOW_COLUMN_WIDTH = 238
export const FLOW_COLUMN_GAP = 94

const MIN_CONTENT_HEIGHT = 620
const VERTICAL_BREATHING_ROOM = 48

export function calculateFlowContentHeight(itemCounts: number[]): number {
  const tallestColumn = Math.max(
    0,
    ...itemCounts.map((count) => count * FLOW_CARD_HEIGHT + Math.max(0, count - 1) * FLOW_CARD_GAP),
  )

  return Math.max(MIN_CONTENT_HEIGHT, tallestColumn + VERTICAL_BREATHING_ROOM)
}
