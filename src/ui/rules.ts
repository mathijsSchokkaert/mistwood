import { createContext, useContext } from 'react'
import { whyIllegal } from '../engine/engine'

/**
 * What decides whether the player can do something: normally just the rules of the game.
 * A lesson provides a stricter version, which allows only what it asks for.
 */
export const RulesContext = createContext<typeof whyIllegal>(whyIllegal)

export const useWhyNot = () => useContext(RulesContext)
