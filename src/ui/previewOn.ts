import type { CardId } from '../engine/types'

/** Props that preview a card while the mouse or keyboard focus is on an element. */
export const previewOn = (card: CardId, onPreview: (card: CardId | null) => void) => ({
  onMouseEnter: () => onPreview(card),
  onMouseLeave: () => onPreview(null),
  onFocus: () => onPreview(card),
  onBlur: () => onPreview(null),
})
