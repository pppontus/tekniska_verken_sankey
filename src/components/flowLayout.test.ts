import { describe, expect, it } from 'vitest'
import { calculateFlowContentHeight } from './flowLayout'

describe('calculateFlowContentHeight', () => {
  it('behåller en lugn minimihöjd för små flöden', () => {
    expect(calculateFlowContentHeight([1, 3])).toBe(620)
  })

  it('växer när den högsta kolumnen behöver mer plats', () => {
    expect(calculateFlowContentHeight([1, 8, 4])).toBe(756)
  })
})
