// Metres. Static gameplay envelopes shared by server, prediction, minimap and art.
// Every overhead lintel has its own lower bound. Glazing at the perimeter is sealed.
type Rect = (
  kind: string,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  hp?: number,
  base?: number,
) => void
export function schoolPlan(rect: Rect) {
  rect('canopy', 0, 0, 22.7, 0.28, 36, 0, 11.6)
  for (const s of [-1, 1]) {
    rect('end', 0, s * 30, 46, 6, 1)
    rect('side', s * 22, 0, 1, 7, 60)
    rect('canopy', 0, s * 23.75, 43, 0.24, 11.5, 0, 5.85)
    rect('canopy', s * 16.4, 0, 10.2, 0.24, 16, 0, 6.45)
    rect('portal', 0, s * 18, 9, 7.4, 0.32, 0, 4.2)
    rect('pad', s * 5, 0, 2.8, 1.65, 1.7)
    // The enclosed gallery has two routes through a breakable glazed screen.
    rect('deck', s * 15.88, 6.2, 11.24, 0.25, 3.6, 0, 3.05)
    rect('rail', s * 10.32, 6.2, 0.12, 1.05, 3.65, 0, 3.3)
    rect('rail', s * 14.5, 4.46, 8.45, 1.05, 0.12, 0, 3.3)
    rect('rail', s * 10.8, 7.94, 1.25, 1.05, 0.12, 0, 3.3)
    for (let i = 0; i < 18; i++) rect('rise', 20.12 * s, -4.35 + i * 0.5, 2.48, ((i + 1) * 3.3) / 18, 0.5)
    for (let i = 0; i < 6; i++)
      rect('baluster', s * 18.93, -3.85 + 1.5 * i, 0.09, 0.99, 1.5, 0, 0.36 + 0.55 * i)
    rect('spine', s * 11.25, -1.4, 0.36, 4.15, 6)
    rect('spine', s * 11.25, 4.8, 0.36, 3.05, 6.4)
    rect('overlook', s * 11.25, 0, 0.36, 4, 36, 0, 5.55)
    rect('pier', s * 11.25, 2.98, 0.36, 2.5, 2.93, 0, 3.05)
    rect('spandrel', s * 11.25, 0, 0.36, 2.05, 36, 0, 9.55)
    for (const t of [-1, 1]) {
      rect('facade', s * 6.3, t * 18, 3.6, 11.6, 0.32)
      rect('facade', s * 9.68, t * 18, 3.16, 11.6, 0.32)
      rect('bleachers', s * 7.45, t * 16.47, 5.55, 2.05, 2.86)
      rect('crate', s * 3.45, t * 9, 2.15, 1.23, 1.4, 90)
      rect('canopy', s * 16.43, t * 13.85, 10.15, 0.22, 11.7, 0, 4.2)
      rect('glass', s * 15, t * 4, 0.12, 3.05, 6, 35)
      rect('bay', s * 15, t * 7.5, 0.26, 6.45, 1)
      rect('bay', s * 15, t * 14, 0.26, 4.2, 6.8)
      rect('lockers', s * 14.61, t * 14, 0.48, 1.04, 4.82)
      rect('bay', s * 15, t * 19.35, 0.26, 4.2, 0.7)
      rect('header', s * 15, t * 9.3, 0.26, 1.45, 2.6, 0, 2.75)
      rect('header', s * 15, t * 18.2, 0.26, 1.45, 1.6, 0, 2.75)
      rect('partition', s * 18.25, t * 19.7, 6.5, 5.85, 0.28)
      rect('partition', s * 15.88, t * 8, 1.76, 6.45, 0.24)
      rect('partition', s * 20.42, t * 8, 2.16, 6.45, 0.24)
      rect('door', s * 18.05, t * 8, 2.58, 2.74, 0.16, 65)
      rect('header', s * 18.05, t * 8, 2.58, 3.71, 0.24, 0, 2.74)
      rect('spine', s * 11.25, t * 14.7, 0.36, 4.15, 6.6)
      rect('archBase', s * 11.25, t * 12.85, 0.36, 1.4, 10.3, 0, 4.15)
      rect('lintel', s * 11.25, t * 9.6, 0.36, 1.16, 3.6, 0, 2.99)
      rect('bench', s * 11.74, t * 14.3, 0.58, 0.9, 2.35)
      rect('bin', s * 11.77, t * 16.04, 0.54, 0.8, 0.54)
      rect('welcome', s * 14, t * 26, 5.3, 1.13, 1.4)
      rect('planter', s * 17.6, t * 26, 0.74, 0.88, 0.74)
    }
    rect('archBase', s * 11.25, -5.95, 0.36, 2.57, 3.7, 0, 2.98)
    rect('archBase', s * 11.25, -0.94, 0.36, 1.4, 6.35, 0, 4.15)
    rect('header', s * 15, -1.3, 0.26, 3.39, 11.4, 0, 3.06)
  }
  // Side rooms. Leave clear aisles through both hall doors.
  for (const x of [16.67, 18.22, 19.77])
    for (const z of [11.48, 13.17, 14.86, 16.55]) rect('pupil', x, z, 0.94, 0.87, 1.17)
  rect('lectern', 19.1, 18.23, 1.74, 0.82, 0.76)
  rect('shelf', 15.42, 12.85, 0.44, 1.87, 3.48)
  for (const z of [-12, -15.6, -18.85]) rect('stack', -17.03, z, 2.66, 2.1, 0.49)
  rect('shelf', -15.43, -13.95, 0.44, 2.06, 6.38)
  for (const z of [-12.5, -16.4]) rect('reading', -19.96, z, 1.68, 0.92, 2.36)
  for (const z of [11.45, 14.52, 17.6]) rect('dining', -19.45, z, 2.32, 0.9, 1.98)
  rect('serve', -15.97, 14.02, 1.14, 1.31, 6.25)
  rect('couch', 20.72, -14.65, 1.2, 1, 3.12)
  rect('couch', 15.83, -14.65, 1.2, 1, 3.12)
  rect('tea', 18.31, -14.65, 1.35, 0.52, 1.76)
  rect('relax', 18.3, -18.42, 1.15, 1.1, 1.17)
  rect('shelf', 15.38, -11.7, 0.43, 1.93, 1.89)
}
