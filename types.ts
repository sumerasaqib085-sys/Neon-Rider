
export type Vector3 = [number, number, number];

export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export enum EnemyType {
  DRONE = 'DRONE',
  MECH = 'MECH',
  HUNTER = 'HUNTER',
  BOSS = 'BOSS'
}

export enum AIState {
  IDLE = 'IDLE',
  CHASE = 'CHASE',
  ATTACK = 'ATTACK',
  RETREAT = 'RETREAT',
  STUNNED = 'STUNNED'
}

export enum CameraMode {
  FPS = 'FPS',
  TPS = 'TPS'
}

export enum PickupType {
  HEALTH = 'HEALTH',
  WEAPON = 'WEAPON'
}

export interface Entity {
  id: string;
  position: Vector3;
  rotation: number; // Y-axis rotation
  health: number;
  maxHealth: number;
  active: boolean;
}

export interface PlayerState extends Entity {
  energy: number;
  maxEnergy: number;
  xp: number;
  level: number;
  isDead: boolean;
  score: number;
  velocity: Vector3;
  isGrounded: boolean;
  pitch: number; // Vertical look angle for FPS
  wave: number;
  maxWaves: number;
  waveName: string;
  storyMessage: string | null; // To display story dialogue
}

export interface EnemyState extends Entity {
  type: EnemyType;
  speed: number;
  damage: number;
  aiState: AIState;
  stateTimer: number;
  attackCooldown: number;
  velocity: Vector3;
  targetY: number; // For flying height
}

export interface Projectile {
  id: string;
  position: Vector3;
  velocity: Vector3;
  damage: number;
  owner: 'PLAYER' | 'ENEMY';
  color: string;
  createdAt: number;
  active: boolean;
}

export interface Pickup {
  id: string;
  type: PickupType;
  position: Vector3;
  active: boolean;
  rotation: number;
}

export interface JoystickData {
  x: number; // -1 to 1
  y: number; // -1 to 1
  active: boolean;
}

export interface LookData {
  dx: number;
  dy: number;
  active: boolean;
}

export interface BuildingData {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: string;
}

// NEW: Container for all input state to avoid React re-renders
export interface ControlsState {
  joystick: JoystickData;
  look: LookData;
  actions: {
    jump: boolean;
    shoot: boolean;
    dash: boolean;
    skill: boolean;
  };
}
