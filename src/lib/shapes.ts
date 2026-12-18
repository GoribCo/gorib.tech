/** Stitched topic covers: a shape (contents/topics.json → "shape") repeated outwards on a sari colour ("color"). */

// Paths are about 72 units wide, centred on 0,0. Every edge must face away from the centre, or the enlarged outlines cross
export const SHAPES: Record<string, string> = {
  diamond: 'M0 -34L34 0L0 34L-34 0Z',
  cylinder: 'M-30 -22A30 10 0 0 1 30 -22V22A30 10 0 0 1 -30 22Z',
  triangle: 'M-20 -35L36 0L-20 35Z',
  circle: 'M-32 0A32 32 0 1 1 32 0A32 32 0 1 1 -32 0Z',
  block: 'M-32 -20H32V20H-32Z',
  hexagon: 'M0 -32L28 -16V16L0 32L-28 16V-16Z',
  octagon: 'M-13 -32H13L32 -13V13L13 32H-13L-32 13V-13Z',
  cloud: 'M-22 20A15 15 0 0 1 -22 -8A20 20 0 0 1 14 -14A17 17 0 0 1 22 20Z',
  funnel: 'M-34 -26H34L9 6V30H-9V6Z',
  star: 'M0 -36L9 -9L36 0L9 9L0 36L-9 9L-36 0L-9 -9Z',
  shield: 'M0 -32L28 -20V4C28 20 12 30 0 34C-12 30 -28 20 -28 4V-20Z',
  cross: 'M-12 -32H12V-12H32V12H12V32H-12V12H-32V-12H-12Z',
  pentagon: 'M0 -36L30 -8V30H-30V-8Z',
}

export const CLOTH: Record<string, { bg: string; thread: string }> = {
  red: { bg: '#b3203a', thread: '#ffffff' },
  blue: { bg: '#1f3f7a', thread: '#ffffff' },
  green: { bg: '#1d6350', thread: '#ffffff' },
  gold: { bg: '#e3a21a', thread: '#17203a' },
}

/** Sizes of the stitched outlines around the shape (1 = the shape itself). */
export const RINGS = [0.77, 1.19, 1.61, 2.03, 2.45, 2.87, 3.29]
export const CORE = 0.35

export const shapeOf = (name: string) => SHAPES[name] ?? SHAPES.circle
export const clothOf = (name: string) => CLOTH[name] ?? CLOTH.blue
