// One camera per catalogue sub-category, keyed by its id in catalog.js. Metres, nose at +x, y up, driver at +z.
// eye/look/fov: the camera. w: metres that must fit across the screen (phones step back, or widen the lens when inside).
// at: where the pointer lands. slot: the card, as a share of the screen, [wide, phone].
// inside: camera sits in the cabin, doors shut. solid: car turns to glass and only these mesh tags stay. panel: only these tags turn to glass.
// ajar: the doors stand open. phone: another camera for tall screens. sx: moves the picture sideways, clear of the text. light: extra lamp [x, y, z, strength]. lamps/tail: which of the car's own lights to use.
const DOOR = ['lining', 'doorL:doorcard', 'doorL:red', 'doorL:trim', 'doorL:paint', 'doorL:carbon', 'handles'];
// the three category pointers on the open car. door: the point moves with the raised door
export const CAT_AT = {
  mechanical: { at: [-.83, .79, -.52], slot: [[.79, .22], [.6, .2]] },
  interior: { at: [.126, 1.076, -.274], door: 1, slot: [[.13, .2], [.04, .2]] },
  exterior: { at: [1.68, .675, -.02], slot: [[.05, .4], [.04, .665]] },
};
export const SHOTS = {
  // mechanical
  engine: { eye: [-.73, 1.95, -.72], look: [-.88, .45, 0], fov: 25, w: 1.05, phone: { eye: [-.1, 1.95, -.35], look: [-.86, .45, 0], w: .8 }, sx: -.1, solid: ['engine', 'x:timing', 'plenum'], at: [-.72, .555, -.17], slot: [[.85, .6], [.5, .13]], light: [.2, 1.3, -1.5, 9] },
  cooling: { eye: [2.68, 1.6, -.68], look: [1.6, .47, -.04], fov: 34, w: 1.36, solid: ['x:cool'], at: [1.8, .45, -.18], slot: [[.85, .55], [.5, .13]], light: [2.7, 1.1, -1.1, 7] },
  ac: { eye: [2.66, 1.55, -.72], look: [1.58, .44, -.07], fov: 33.5, w: 1.2, solid: ['x:ac'], at: [1.42, .43, -.27], slot: [[.74, .15], [.52, .13]], light: [2.7, 1.1, -1.1, 7] },
  fuel: { eye: [-1.28, 1.92, -1.18], look: [-.76, .76, -.27], fov: 26, w: 1.08, solid: ['x:fuel', 'engine', 'plenum'], at: [-.62, .83, -.43], slot: [[.12, .16], [.05, .13]], light: [-1.6, 1.4, -1.5, 8] },
  suspension: { eye: [2.4, 1.4, -1.35], look: [1.38, .5, -.4], fov: 37, w: 1.62, solid: ['x:susp', 'brake-fl', 'brake-fr'], at: [1.359, .554, -.495], slot: [[.76, .13], [.5, .13]], light: [2.7, 1.1, -1.2, 8] },
  brakes: { eye: [2.0, .72, -2.3], look: [1.36, .39, -.85], fov: 20, w: .62, solid: ['x:brake', 'brake-fl'], at: [1.15, .37, -.89], slot: [[.84, .24], [.5, .13]], light: [1.9, 1, -1.9, 5] },
  transmission: { eye: [-1.82, 1.5, -1.0], look: [-1.56, .36, 0], fov: 25, w: 1.05, phone: { eye: [-2.35, 1.5, -.75], look: [-1.62, .36, 0], w: .85 }, solid: ['x:trans'], at: [-1.708, .444, -.052], slot: [[.74, .15], [.5, .13]], light: [-2.5, 1.2, -1.2, 9] },
  sensors: { eye: [-1.28, 1.92, -1.05], look: [-.82, .7, -.2], fov: 26, w: 1.08, solid: ['x:sens', 'engine'], at: [-.68, .81, -.33], slot: [[.1, .15], [.05, .13]], light: [-1.6, 1.4, -1.5, 8] },
  // interior: seen from the seats
  'upgrade-kits': { eye: [-.14, .92, .279], look: [.5, .7, .279], fov: 40, w: .6, inside: 1, sx: -.13, at: [.72, .775, .2], slot: [[.12, .16], [.05, .14]], light: [-.05, .98, .1, .75] },
  'ac-vents': { eye: [.16, .87, .05], look: [.66, .772, .066], fov: 27, w: .24, phone: { eye: [.16, .87, .05], look: [.66, .772, .066], w: .17 }, inside: 1, at: [.638, .782, .064], slot: [[.72, .14], [.5, .13]], light: [.1, .95, -.05, .8] },
  switches: { eye: [.13, .84, .03], look: [.53, .553, .015], fov: 40, w: .3, inside: 1, at: [.508, .575, .066], slot: [[.72, .16], [.5, .13]], light: [.2, .92, -.05, .6] },
  'door-handles': { eye: [.36, .86, -.27], look: [.31, .405, -.67], fov: 30, w: .36, phone: { eye: [.36, .93, -.16], look: [.328, .42, -.67], w: .38 }, inside: 1, ajar: 1, at: [.3, .437, -.668], slot: [[.7, .16], [.5, .13]], light: [.3, .95, -.4, .5] },   // the lock on the sill, seen from the seat
  'window-lifters': { eye: [.16, .8, .02], look: [.25, .6, -.77], fov: 46, w: .62, inside: 1, panel: DOOR, solid: ['x:lift'], at: [.08, .69, -.745], slot: [[.1, .16], [.05, .14]], light: [.25, .8, -.35, .9] },
  trims: { eye: [-.13, .85, .13], look: [.19, .475, 0], fov: 41, w: .38, inside: 1, sx: -.13, at: [.056, .513, .041], slot: [[.7, .14], [.5, .13]], light: [.05, .92, -.08, .55] },
  // exterior
  'head-lights': { eye: [3.7, .95, -1.6], look: [2.0, .5, -.66], fov: 19, w: .8, lamps: 1, at: [2.0, .53, -.72], slot: [[.7, .2], [.5, .16]] },
  'tail-lights': { eye: [-4.0, 1.0, -1.7], look: [-2.12, .67, -.58], fov: 18, w: .8, tail: 1, at: [-2.151, .68, -.65], slot: [[.7, .18], [.5, .16]] },
  bonnets: { eye: [3.55, 2.45, -.95], look: [1.5, .58, -.05], fov: 27, w: 1.9, at: [1.6, .7, 0], slot: [[.12, .2], [.05, .16]] },
  bumpers: { eye: [4.4, .72, -1.3], look: [2.12, .35, -.24], fov: 23, w: 1.8, at: [2.3, .19, -.38], slot: [[.72, .2], [.5, .16]], light: [3.6, .8, -.9, 7] },
  mirrors: { eye: [-.89, 1.12, -1.54], look: [.78, .87, -.94], fov: 14, w: .5, phone: { eye: [-.89, 1.12, -1.54], look: [.82, .87, -.96], w: .44 }, at: [.802, .895, -.995], slot: [[.7, .2], [.5, .15]] },   // from behind: the glass faces the driver
  'body-kits': { eye: [-4.8, 2.15, -1.5], look: [-2.0, .75, 0], fov: 25, w: 2.45, tail: 1, at: [-2.52, 1.09, -.55], slot: [[.7, .14], [.5, .15]] },
  'wheel-arches': { eye: [2.6, 1.0, -2.9], look: [1.38, .48, -.85], fov: 21, w: 1.05, at: [1.35, .74, -.98], slot: [[.7, .14], [.5, .15]] },
};
