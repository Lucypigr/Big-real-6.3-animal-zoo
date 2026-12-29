// Time is measured in simulation ticks. These presentation-only values are
// never used for route reservations, consumption, or save migration.
export const angleDelta = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const ease = (x: number) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
export function steering() {
  let last: number | undefined,
    previousProgress = 0;
  let start = 0,
    heading = 0,
    began = 0,
    target = 0,
    duration = 0,
    approach = 0;
  return (
    now: number,
    desired: number | undefined,
    progress: number,
    swimming: boolean,
    speed: number,
  ) => {
    const initial = last === undefined || now < last;
    const old = heading;
    if (initial) {
      heading = start = target = desired ?? 0;
      duration = approach = 0;
    }
    if (progress < previousProgress) approach = 0;
    previousProgress = progress;
    if (desired !== undefined && Math.abs(angleDelta(target, desired)) > 1e-5) {
      start = heading;
      target = start + angleDelta(start, desired);
      // A render may first observe a new segment several ticks after
      // departure. Recover its onset from authoritative route progress.
      began = now - (progress * 10) / speed;
      // Larger changes of direction include a weight transfer before travel.
      duration = Math.abs(target - start) / (swimming ? 0.34 : 0.125);
      approach = Math.min(0.6, (duration * speed) / 10);
    }
    if (desired === undefined) approach = 0;
    if (now !== last && duration > 0)
      heading = start + (target - start) * ease((now - began) / duration);
    last = now;
    // Integrate a rising velocity through the pivot, then catch up at a
    // constant speed. Both endpoints still coincide with the navigation grid.
    if (progress === 0 && now > began + duration) approach = 0;
    const travel =
      approach === 0
        ? progress
        : (progress < approach
            ? (progress * progress) / (2 * approach)
            : progress - approach / 2) /
          (1 - approach / 2);
    const t = duration ? Math.min(1, Math.max(0, (now - began) / duration)) : 1;
    // Retain the inertial bow of the tail through a tight turn. Analytic
    // angular velocity gives exactly the same bend when paused or re-sampled.
    const bend = duration ? ((target - start) * 6 * t * (1 - t)) / duration : 0;
    return {
      heading,
      turn: initial ? 0 : angleDelta(old, heading),
      travel,
      bend,
    };
  };
}

export function waterDepth(start: boolean, end: boolean, progress: number) {
  if (start === end) return start ? 0.26 : 0;
  const into = end ? progress : 1 - progress;
  return 0.26 * ease((into - 0.5) / 0.34);
}

// The tray top is 84 mm above the soil with a raised lip. Keep the
// original 100 mm feeding pose, but step up only within the last 40 cm.
// Projected distances are measured along the approach, not in cells.
export function trayRise(distance: number) {
  return 0.1 * ease(1 - distance / 0.4);
}

// Aim from one flank only at selection time. Leave subsequent orbit input alone.
export function flank(yaw: number, x: number, z: number) {
  const face = Math.PI - yaw;
  const a = face + 1.27,
    b = face - 1.27;
  const outward = (angle: number) => x * Math.cos(angle) + z * Math.sin(angle);
  return outward(a) < outward(b) ? a : b;
}
