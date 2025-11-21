
export const GAME_CONFIG = {
  PLAYER_SPEED: 18,
  PLAYER_JUMP_FORCE: 24,
  PLAYER_DASH_FORCE: 60,
  GRAVITY: -60,
  PROJECTILE_SPEED: 90, 
  PROJECTILE_LIFETIME: 2000, // ms
  ENEMY_SPAWN_RATE: 1500, 
  MAX_ENEMIES: 30,
  MAX_PROJECTILES: 100,
  MAX_PICKUPS: 40, // Number of pickups in the city
  COLORS: {
    NEON_BLUE: '#00f3ff',
    NEON_PINK: '#ff00ff',
    NEON_GREEN: '#00ff41',
    NEON_RED: '#ff2a2a',
    NEON_YELLOW: '#ffee00',
    NEON_PURPLE: '#bd00ff',
    NEON_ORANGE: '#ff9500',
    DARK_BG: '#1a1c29', // Lighter background (was #0b0c15) to remove "dark system" fear
    BUILDING_BASE: '#151525',
    STREET_LIGHT: '#4444ff',
  },
  MAP_SIZE: 200,
  CAMERA_HEIGHT: 1.7, 
  MOUSE_SENSITIVITY: 0.006,
  TOUCH_SENSITIVITY: 0.005, // Base sensitivity, will be multiplied by user setting
};

export const ENEMY_STATS = {
  DRONE: { hp: 30, damage: 5, speed: 12, score: 100, flightHeight: 8, attackRange: 25, size: 0.8 },
  MECH: { hp: 150, damage: 20, speed: 5, score: 300, flightHeight: 0, attackRange: 35, size: 1.2 },
  HUNTER: { hp: 80, damage: 15, speed: 16, score: 500, flightHeight: 0, attackRange: 15, size: 1.0 },
  BOSS: { hp: 5000, damage: 50, speed: 10, score: 10000, flightHeight: 6, attackRange: 50, size: 3.5 },
};

export const WAVE_CONFIG = [
  {
    wave: 1,
    name: "INVASION BEGINS",
    message: "NCC DEFENSE: Massive alien mothership detected over the city sector! It's deploying Scout Drones. Intercept them!",
    enemies: [
      { type: 'DRONE', count: 8, interval: 1500 }
    ]
  },
  {
    wave: 2,
    name: "DROP PODS",
    message: "NCC DEFENSE: The Mothership is dropping heavy Mech units. They are slow but heavily armored. Watch your fire!",
    enemies: [
      { type: 'MECH', count: 5, interval: 3000 },
      { type: 'DRONE', count: 5, interval: 2000 }
    ]
  },
  {
    wave: 3,
    name: "ELITE SQUAD",
    message: "NCC DEFENSE: High-speed signatures detected. The Hunters have been released. Keep moving or die!",
    enemies: [
      { type: 'HUNTER', count: 8, interval: 1200 },
      { type: 'MECH', count: 3, interval: 4000 }
    ]
  },
  {
    wave: 4,
    name: "THE GENERAL",
    message: "WARNING: The Mothership hatch is opening. The Alien General is descending to the surface. DESTROY HIM.",
    enemies: [
      { type: 'BOSS', count: 1, interval: 100 },
      { type: 'DRONE', count: 8, interval: 4000 }
    ]
  }
];
