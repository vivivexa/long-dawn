// LONG DAWN tuning: every number the dawn expedition balances on lives here,
// so the route economy can be read in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const ZOOM = 0.55;               // world units -> screen pixels
export const WORLD_W = 4600;            // moonlet Sable surface arc, in units
export const GROUND_BASE = 920;         // mean terrain height (world y, down is +)

export const DAWN_WINDOW_MIN = 90;      // the terminator window, in game minutes
export const SECONDS_PER_MINUTE = 2.2;  // real seconds per game minute
export const SHADOW_START_X = 4700;     // dawn shadow front begins beyond Far Vent
export const SHADOW_END_X = 900;        // ...and sweeps toward the lander by minute 90

export const CHARGE_MAX = 100;
export const CHARGE_PER_UNIT = 0.036;   // driving drain, quoted by the route chip
export const CHARGE_IDLE_DRAIN = 0.12;  // per second, systems only
export const SOLAR_REGEN = 4.6;         // per second in dawn light
export const SAIL_REGEN = 8.6;          // per second with the Tern solar sail fitted
export const SHADOW_DRAIN = 1.6;        // extra per second inside the dawn shadow
export const BATTERY_BONUS = 45;        // refit: spare battery pack

export const ROVER_ACCEL = 460;
export const ROVER_MAX_SPEED = 330;
export const ROVER_DRAG = 0.55;
export const SLOPE_PULL = 430;          // gravity along the terrain slope (always climbable)
export const SAMPLE_RANGE = 120;        // units from a site where E starts sampling
export const SAMPLE_SECONDS = 1.3;      // sampling channel time
export const SCAN_RANGE = 1050;         // units a scan pulse can answer across
export const SCAN_COOLDOWN = 2.4;       // seconds between pulses

export const HULL_MAX = 100;
export const ROCK_HIT_SPEED = 305;      // faster than this, a rock strike costs hull
export const ROCK_HIT_DAMAGE = 7;

export const COLORS = {
  ink: '#26303a',
  inkSoft: 'rgba(38,48,58,0.82)',
  cream: '#fdf6e3',
  peach: '#f7c08a',
  rust: '#c96f3f',
  rustDark: '#9a4f2a',
  sage: '#8fae94',
  sageDark: '#5f7f66',
  cyan: '#57e6d9',
  gold: '#f2b04e',
  panel: 'rgba(24,32,42,0.88)',
  panelEdge: '#f2b04e',
};
