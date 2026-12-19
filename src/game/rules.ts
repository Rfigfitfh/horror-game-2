import { CONTAINERS, ROOF_YARD_LIFT, WAYPOINTS } from './houseLayout';
import { ClosedDoorBox, getActiveStairAtPosition, hasLineOfSightWalls } from './physics';
import {
  FrontDoorLocks,
  GameDifficulty,
  ItemType,
  NoiseEvent,
  RoomId,
  StalkerState,
  TrainEscapeState,
  Vec3,
  WaypointNode,
  YardGateState,
} from './types';

export const ITEM_LABELS: Record<ItemType, string> = {
  crowbar: 'Iron Crowbar',
  fuse: 'Power Fuse',
  master_key: 'Master Exit Key',
  rusty_key: 'Rusty Key',
  bolt_cutters: 'Bolt Cutters',
  spark_plug: 'Spark Plug',
  gasoline_can: 'Gasoline Can',
  railway_lever: 'Railway Lever',
  gun_cabinet_key: 'Gun Cabinet Key',
  basement_secret_key: 'Basement Secret Key',
  skeleton_key: 'Skeleton Key',
  bandage: 'Bandage',
  medkit: 'First Aid Kit',
  adrenaline_shot: 'Adrenaline Syringe',
  tranquilizer_gun: 'Tranquilizer Pistol',
  dart: 'Tranquilizer Dart',
  glass_bottle: 'Glass Bottle',
  brick: 'Heavy Brick',
  tin_can: 'Tin Can',
};

export interface SpawnPlacement {
  item: ItemType;
  containerId: string;
}

export const THROWABLE_ITEMS: ItemType[] = ['glass_bottle', 'brick', 'tin_can'];
export const MAX_THROWABLES = 3;

export function isThrowableItem(item: ItemType): boolean {
  return item === 'glass_bottle' || item === 'brick' || item === 'tin_can';
}

// Zombie Stealth, Vision & Chase Constants
export const ZOMBIE_VISION_ANGLE_DEG = 75;
export const ZOMBIE_VISION_HALF_FOV_COS = Math.cos(((ZOMBIE_VISION_ANGLE_DEG / 2) * Math.PI) / 180);
export const ZOMBIE_VISION_RANGE = 15.0;
export const ZOMBIE_PROXIMITY_DETECT_RADIUS = 14.0;
export const ZOMBIE_LOOK_AT_DETECT_RANGE = 14.0;
export const ZOMBIE_LOOK_AT_MIN_DOT = Math.cos((15 * Math.PI) / 180);
export const ZOMBIE_MAX_CHASE_DIST = 15.0;
export const ZOMBIE_LOST_LOS_TIMEOUT = 1.25;
export const ZOMBIE_SOUND_HEAR_RADIUS = 5.5;
export const ZOMBIE_MAX_SOUND_HEAR_RADIUS = 6.0;
export const ZOMBIE_NOISE_INVESTIGATE_RADIUS = ZOMBIE_SOUND_HEAR_RADIUS;
export const ZOMBIE_THROW_INVESTIGATE_RADIUS = ZOMBIE_SOUND_HEAR_RADIUS;
export const ZOMBIE_PAINTING_NOISE_RADIUS = ZOMBIE_SOUND_HEAR_RADIUS;
export const ZOMBIE_GUNSHOT_NOISE_RADIUS = ZOMBIE_SOUND_HEAR_RADIUS;
export const ZOMBIE_DOG_NOISE_RADIUS = ZOMBIE_SOUND_HEAR_RADIUS;
export const ZOMBIE_INVESTIGATE_IDLE_SECONDS = 4.0;
export const ZOMBIE_HIDING_SEARCH_RADIUS = 7.5;
export const ZOMBIE_TENSION_MUSIC_RADIUS = 12.0;
export const ZOMBIE_START_ROOM_CHECK_DELAY = 5.0;
export const ZOMBIE_ROOM_STAY_TIMEOUT = 7.5;
export const ZOMBIE_SPEEDS_BY_DIFFICULTY: Record<
  GameDifficulty,
  { patrol: number; chase: number }
> = {
  easy: { patrol: 1.05, chase: 1.65 },
  hard: { patrol: 1.30, chase: 2.05 },
};
export const ZOMBIE_PATROL_SPEED = ZOMBIE_SPEEDS_BY_DIFFICULTY.easy.patrol;
export const ZOMBIE_CHASE_SPEED = ZOMBIE_SPEEDS_BY_DIFFICULTY.easy.chase;
export const ZOMBIE_RUSH_SPEED = ZOMBIE_SPEEDS_BY_DIFFICULTY.easy.chase;
export const ZOMBIE_HARD_PATROL_SPEED = ZOMBIE_SPEEDS_BY_DIFFICULTY.hard.patrol;
export const ZOMBIE_HARD_CHASE_SPEED = ZOMBIE_SPEEDS_BY_DIFFICULTY.hard.chase;
export const ENRAGE_SPEED_MULTIPLIER = 1.25;
export const ZOMBIE_STRIKE_RANGE = 1.55;
export const ZOMBIE_TURN_THRESHOLD_RAD = Math.PI / 4; // 45 degrees
export const ZOMBIE_TURN_RATE_CHASE = 10.0; // rad/s responsive tracking while chasing
export const ZOMBIE_TURN_RATE_PATROL = 5.0; // rad/s smooth curved turning while patrolling
export const ZOMBIE_REST_MIN_SECONDS = 44.0;
export const ZOMBIE_REST_MAX_SECONDS = 52.0;
export const ZOMBIE_ROAM_MIN_SECONDS = 10.0;
export const ZOMBIE_ROAM_MAX_SECONDS = 14.0;

// Tranquilizer Pistol & Guard Dog Constants
export const TRANQ_MAX_AMMO = 2;
export const GUARD_DOG_BARK_RADIUS = 6.0;

export function pickRestDuration(rng: () => number = Math.random): number {
  return ZOMBIE_REST_MIN_SECONDS + rng() * (ZOMBIE_REST_MAX_SECONDS - ZOMBIE_REST_MIN_SECONDS);
}

export function pickRoamDuration(rng: () => number = Math.random): number {
  return ZOMBIE_ROAM_MIN_SECONDS + rng() * (ZOMBIE_ROAM_MAX_SECONDS - ZOMBIE_ROAM_MIN_SECONDS);
}

export function getReloadedAmmoCount(
  currentAmmo: number,
  addCount = 1,
  maxAmmo = TRANQ_MAX_AMMO
): number {
  return Math.max(0, Math.min(maxAmmo, currentAmmo + addCount));
}

export function canTriggerGuardDogBark(
  distToDog: number,
  playerCrouching: boolean,
  dogDead: boolean
): boolean {
  if (dogDead) return false;
  if (playerCrouching) return false;
  return distToDog <= GUARD_DOG_BARK_RADIUS;
}

export function shouldPunishHidingPlayer(params: {
  isHiding: boolean;
  zombieSearchingNearby: boolean;
  playerMoved: boolean;
  exitedEarly: boolean;
  playerMadeNoise: boolean;
}): boolean {
  if (!params.isHiding || !params.zombieSearchingNearby) return false;
  return params.playerMoved || params.exitedEarly || params.playerMadeNoise;
}

/**
 * Randomizes all item spawns across drawers, tables, gun cabinet, yard/shed/rooftop containers,
 * and nailed crates while guaranteeing zero soft-locks:
 * - `tranquilizer_gun` always spawns inside `c_gun_cabinet` (unlocked by `gun_cabinet_key`)
 * - `crowbar`, `rusty_key`, and `gun_cabinet_key` never spawn inside nailed crates or the locked shed.
 */
export function randomizeItemSpawns(rng: () => number = Math.random): SpawnPlacement[] {
  const closedNonTable = CONTAINERS.filter((c) => c.kind !== 'table');
  const openAccessible = closedNonTable.filter(
    (c) =>
      !c.requiresTool &&
      c.kind !== 'gun_cabinet' &&
      c.room !== 'yard_shed' &&
      c.room !== 'train_tunnel' &&
      c.room !== 'secret_vault'
  );
  const lockedZoneContainers = closedNonTable.filter(
    (c) =>
      !c.requiresTool &&
      c.kind !== 'gun_cabinet' &&
      (c.room === 'yard_shed' || c.room === 'train_tunnel' || c.room === 'secret_vault')
  );
  const gunCabinet = closedNonTable.find((c) => c.kind === 'gun_cabinet');
  const houseCrates = closedNonTable.filter(
    (c) => c.requiresTool === 'crowbar' && c.room !== 'train_tunnel'
  );
  const tunnelCrates = closedNonTable.filter(
    (c) => c.requiresTool === 'crowbar' && c.room === 'train_tunnel'
  );

  const shuffledOpen = [...openAccessible].sort(() => rng() - 0.5);
  const shuffledHouseCrates = [...houseCrates].sort(() => rng() - 0.5);

  const crowbarContainer = shuffledOpen[0];
  const rustyKeyContainer = shuffledOpen[1];
  const gunCabinetKeyContainer = shuffledOpen[2];
  const basementSecretKeyContainer = shuffledOpen[3];
  const tranqContainer = gunCabinet ?? shuffledOpen[4];

  // Master Exit Key spawns inside a non-tunnel nailed crate so the Crowbar remains essential
  const masterKeyContainer = shuffledHouseCrates[0] ?? shuffledOpen[5];

  const placements: SpawnPlacement[] = [
    { item: 'crowbar', containerId: crowbarContainer.id },
    { item: 'rusty_key', containerId: rustyKeyContainer.id },
    { item: 'gun_cabinet_key', containerId: gunCabinetKeyContainer.id },
    { item: 'basement_secret_key', containerId: basementSecretKeyContainer.id },
    { item: 'tranquilizer_gun', containerId: tranqContainer.id },
    { item: 'master_key', containerId: masterKeyContainer.id },
  ];

  const usedIds = new Set(placements.map((p) => p.containerId));
  const remainingDrawers = closedNonTable
    .filter((c) => c.kind === 'drawer' && !usedIds.has(c.id))
    .sort(() => rng() - 0.5);
  const remainingOtherContainers = [
    ...shuffledOpen.slice(gunCabinet ? 4 : 5),
    ...lockedZoneContainers,
    ...shuffledHouseCrates.slice(1),
    ...tunnelCrates,
  ]
    .filter((c) => c.kind !== 'drawer' && !usedIds.has(c.id))
    .sort(() => rng() - 0.5);

  // Fill every single remaining drawer first (0 empty drawers), then populate other containers
  const orderedContainers = [...remainingDrawers, ...remainingOtherContainers];

  const mandatoryItems: ItemType[] = [
    'fuse',
    'bolt_cutters',
    'spark_plug',
    'gasoline_can',
    'railway_lever',
    'skeleton_key',
    'adrenaline_shot',
    'medkit',
    'bandage',
    'dart',
    'dart',
  ];

  const bonusVarietyPool: ItemType[] = [
    'adrenaline_shot',
    'medkit',
    'bandage',
    'dart',
    'glass_bottle',
    'tin_can',
    'brick',
    'fuse',
    'spark_plug',
    'bolt_cutters',
    'adrenaline_shot',
    'medkit',
    'bandage',
    'glass_bottle',
    'tin_can',
    'brick',
  ];

  const itemQueue: ItemType[] = [...mandatoryItems, ...bonusVarietyPool];
  for (let i = 0; i < orderedContainers.length; i++) {
    const item = itemQueue[i] ?? bonusVarietyPool[i % bonusVarietyPool.length];
    placements.push({
      item,
      containerId: orderedContainers[i].id,
    });
  }

  return placements;
}

export interface ThrowableSpawnDef {
  id: string;
  item: ItemType;
  x: number;
  y: number;
  z: number;
}

export function getThrowableWorldSpawns(): ThrowableSpawnDef[] {
  return [
    { id: 'throw_master_bottle', item: 'glass_bottle', x: -9.0, y: 4.5, z: 7.0 },
    { id: 'throw_upper_can', item: 'tin_can', x: 1.4, y: 3.72, z: 4.2 },
    { id: 'throw_dining_bottle', item: 'glass_bottle', x: -9.5, y: 0.85, z: 5.5 },
    { id: 'throw_kitchen_can', item: 'tin_can', x: 9.8, y: 0.85, z: -2.9 },
    { id: 'throw_trophy_bottle', item: 'glass_bottle', x: 9.2, y: 0.85, z: 6.4 },
    { id: 'throw_yard_brick', item: 'brick', x: -12.0, y: 0.85, z: -18.7 },
    { id: 'throw_yard_can', item: 'tin_can', x: 1.5, y: 0.08, z: -17.5 },
    { id: 'throw_boiler_brick', item: 'brick', x: 1.7, y: -2.8, z: -12.5 },
    { id: 'throw_wine_bottle', item: 'glass_bottle', x: -5.4, y: -2.95, z: -6.3 },
    { id: 'throw_tunnel_brick', item: 'brick', x: -20.5, y: -3.58, z: -9.5 },
    { id: 'throw_rooftop_brick', item: 'brick', x: 2.6, y: 11.35, z: -4.1 },
  ];
}

export function createInitialLocks(): FrontDoorLocks {
  return {
    planksRemaining: 2,
    breakerPowered: false,
    masterLocked: true,
  };
}

export function isFrontDoorFullyUnlocked(locks: FrontDoorLocks): boolean {
  return locks.planksRemaining === 0 && locks.breakerPowered && !locks.masterLocked;
}

export function countClearedLocks(locks: FrontDoorLocks): number {
  let count = 0;
  if (locks.planksRemaining === 0) count++;
  if (locks.breakerPowered) count++;
  if (!locks.masterLocked) count++;
  return count;
}

export function createInitialTrainEscape(): TrainEscapeState {
  return {
    tunnelGatePried: false,
    sparkPlugInstalled: false,
    gasolineAdded: false,
    leverInstalled: false,
    trainStarted: false,
  };
}

export function countTrainEscapeParts(train: TrainEscapeState): number {
  let count = 0;
  if (train.sparkPlugInstalled) count++;
  if (train.gasolineAdded) count++;
  if (train.leverInstalled) count++;
  return count;
}

export function isTrainEscapeReady(train: TrainEscapeState): boolean {
  return (
    train.sparkPlugInstalled &&
    train.gasolineAdded &&
    train.leverInstalled
  );
}

export function createInitialYardGate(): YardGateState {
  return {
    shedUnlocked: false,
    chainCut: false,
    padlockUnlocked: false,
  };
}

export function isYardGateUnlocked(yardGate: YardGateState): boolean {
  return yardGate.chainCut && yardGate.padlockUnlocked;
}

/**
 * Only loud disturbances (dropping/throwing objects, knocking paintings off walls,
 * firing the tranquilizer gun, or triggering the yard dog bark) propagate to the zombie.
 * Small sounds (walking/sprinting footsteps, creaks, opening/closing doors or drawers, planks) produce 0 radius.
 */
export const LOUD_NOISE_SOURCES: ReadonlySet<NoiseEvent['source']> = new Set([
  'drop',
  'throw',
  'painting',
  'gunshot',
  'dog',
]);

export function computeSoundRadius(
  source: NoiseEvent['source'],
  _isCrouching: boolean,
  _isSprinting = false
): { radius: number; intensity: number } {
  switch (source) {
    case 'footstep':
    case 'creak':
    case 'door':
    case 'break':
      return { radius: 0, intensity: 0 };
    case 'drop':
      return { radius: ZOMBIE_NOISE_INVESTIGATE_RADIUS, intensity: 0.9 };
    case 'throw':
      return { radius: ZOMBIE_THROW_INVESTIGATE_RADIUS, intensity: 1.0 };
    case 'painting':
      return { radius: ZOMBIE_PAINTING_NOISE_RADIUS, intensity: 1.0 };
    case 'gunshot':
      return { radius: ZOMBIE_GUNSHOT_NOISE_RADIUS, intensity: 1.0 };
    case 'dog':
      return { radius: ZOMBIE_DOG_NOISE_RADIUS, intensity: 1.0 };
  }
}

export function distance3D(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Only loud noises (drop, throw, falling painting, gunshot, dog bark) within 5.5m (6m max) alert the zombie.
 */
export function canStalkerHearNoise(stalkerPos: Vec3, noise: NoiseEvent): boolean {
  if (!LOUD_NOISE_SOURCES.has(noise.source) || noise.radius <= 0 || noise.intensity <= 0) {
    return false;
  }
  const effectiveRadius = Math.min(noise.radius, ZOMBIE_MAX_SOUND_HEAR_RADIUS);
  return distance3D(stalkerPos, noise) <= effectiveRadius;
}

/**
 * Checks whether a target position falls within the viewer's front vision cone and range.
 */
export function isTargetInFrontCone(
  viewerPos: Vec3,
  viewerYaw: number,
  targetPos: Vec3,
  maxRange = ZOMBIE_VISION_RANGE,
  halfFovCos = ZOMBIE_VISION_HALF_FOV_COS
): boolean {
  const dx = targetPos.x - viewerPos.x;
  const dy = targetPos.y - viewerPos.y;
  const dz = targetPos.z - viewerPos.z;
  if (Math.abs(dy) > 2.8) return false;

  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (dist > maxRange) return false;
  if (dist < 0.01) return true;

  const horizDist = Math.sqrt(dx * dx + dz * dz);
  if (horizDist < 0.01) return true;

  const fwdX = Math.sin(viewerYaw);
  const fwdZ = Math.cos(viewerYaw);
  const dot = (dx / horizDist) * fwdX + (dz / horizDist) * fwdZ;
  return dot >= halfFovCos;
}

export function pickRandomZombieSpawn<T extends { id: string }>(
  spawns: T[],
  previousSpawnId: string | null,
  rng: () => number = Math.random
): T {
  const pool =
    spawns.length > 1 && previousSpawnId
      ? spawns.filter((s) => s.id !== previousSpawnId)
      : spawns;
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx];
}

export function normalizeAngleDiff(fromYaw: number, toYaw: number): number {
  let diff = toYaw - fromYaw;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Rotates `currentYaw` smoothly toward `targetYaw` along the shortest angular arc,
 * capped to `maxTurnRateRadPerSec * dt` so steering never snaps or oscillates.
 */
export function lerpAngle(
  currentYaw: number,
  targetYaw: number,
  maxTurnRateRadPerSec: number,
  dt: number
): number {
  const diff = normalizeAngleDiff(currentYaw, targetYaw);
  const maxStep = Math.max(0, maxTurnRateRadPerSec) * Math.max(0, dt);
  if (Math.abs(diff) <= maxStep) {
    return normalizeAngleDiff(0, targetYaw);
  }
  return normalizeAngleDiff(0, currentYaw + Math.sign(diff) * maxStep);
}

/**
 * Selects a look-ahead waypoint index on the same floor to round corners smoothly
 * without cutting through walls, closed doors, stairs, or protected gallery nodes.
 */
export function selectLookAheadTargetIndex(
  pos: Vec3,
  path: WaypointNode[],
  currentIndex: number,
  canSeeDirect: (from: Vec3, to: Vec3) => boolean,
  protectedWpIds?: ReadonlySet<string>,
  maxLookAhead = 2
): number {
  if (currentIndex < 0 || currentIndex >= path.length - 1) {
    return currentIndex;
  }
  const currentNode = path[currentIndex];
  if (currentNode.doorId || protectedWpIds?.has(currentNode.id)) {
    return currentIndex;
  }
  const limit = Math.min(path.length - 1, currentIndex + Math.max(1, maxLookAhead));
  for (let candidateIdx = limit; candidateIdx > currentIndex; candidateIdx--) {
    const candidate = path[candidateIdx];
    if (Math.abs(candidate.y - pos.y) > 0.65 || Math.abs(candidate.y - currentNode.y) > 0.65) {
      continue;
    }
    let blockedIntermediate = false;
    for (let k = currentIndex; k < candidateIdx; k++) {
      const node = path[k];
      if (
        node.doorId ||
        protectedWpIds?.has(node.id) ||
        Math.abs(node.y - pos.y) > 0.65
      ) {
        blockedIntermediate = true;
        break;
      }
    }
    if (blockedIntermediate) continue;
    if (canSeeDirect(pos, candidate)) {
      return candidateIdx;
    }
  }
  return currentIndex;
}

export function classifyTurnAnimation(
  currentYaw: number,
  targetYaw: number,
  thresholdRad = ZOMBIE_TURN_THRESHOLD_RAD
): 'turn_left' | 'turn_right' | null {
  const diff = normalizeAngleDiff(currentYaw, targetYaw);
  if (Math.abs(diff) <= thresholdRad) return null;
  return diff > 0 ? 'turn_left' : 'turn_right';
}

/**
 * Checks whether the player camera is looking directly toward `targetPos` at close range.
 */
export function isPlayerLookingAtTarget(
  playerEye: Vec3,
  playerYaw: number,
  playerPitch: number,
  targetPos: Vec3,
  maxRange = ZOMBIE_LOOK_AT_DETECT_RANGE,
  minDot = ZOMBIE_LOOK_AT_MIN_DOT
): boolean {
  const dx = targetPos.x - playerEye.x;
  const dy = targetPos.y - playerEye.y;
  const dz = targetPos.z - playerEye.z;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (dist > maxRange) return false;
  if (dist < 0.05) return true;

  const cosPitch = Math.cos(playerPitch);
  const lookX = -Math.sin(playerYaw) * cosPitch;
  const lookY = Math.sin(playerPitch);
  const lookZ = -Math.cos(playerYaw) * cosPitch;
  const dot = (dx * lookX + dy * lookY + dz * lookZ) / dist;
  return dot >= minDot;
}

export function shouldEndChase(
  _distToPlayer: number,
  _distFromChaseOrigin: number,
  _lostLosTimer: number,
  _hasLos = false,
  playerIsHiding = false
): boolean {
  return Boolean(playerIsHiding);
}

export function findWaypointPath(
  startId: string,
  goalId: string,
  excludedRooms?: Set<RoomId>
): WaypointNode[] {
  const byId = new Map<string, WaypointNode>();
  for (const wp of WAYPOINTS) byId.set(wp.id, wp);

  const startNode = byId.get(startId);
  const goalNode = byId.get(goalId);
  if (!startNode || !goalNode) return [];
  if (startId === goalId) return [startNode];

  const allowed = new Set<string>();
  for (const wp of WAYPOINTS) {
    if (excludedRooms && wp.id !== startId && wp.id !== goalId && excludedRooms.has(wp.room)) {
      continue;
    }
    allowed.add(wp.id);
  }

  const gScore = new Map<string, number>();
  const fScore = new Map<string, number>();
  const prev = new Map<string, string>();
  const openSet = new Set<string>([startId]);
  const closedSet = new Set<string>();

  gScore.set(startId, 0);
  fScore.set(startId, distance3D(startNode, goalNode));

  while (openSet.size > 0) {
    let uId: string | null = null;
    let bestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        uId = id;
      }
    }
    if (!uId || bestF === Infinity) break;
    if (uId === goalId) break;

    openSet.delete(uId);
    closedSet.add(uId);

    const u = byId.get(uId)!;
    const uG = gScore.get(uId) ?? Infinity;

    for (const vId of u.neighbors) {
      if (!allowed.has(vId) || closedSet.has(vId)) continue;
      const v = byId.get(vId);
      if (!v) continue;

      const tentativeG = uG + distance3D(u, v);
      if (tentativeG < (gScore.get(vId) ?? Infinity)) {
        prev.set(vId, uId);
        gScore.set(vId, tentativeG);
        fScore.set(vId, tentativeG + distance3D(v, goalNode));
        openSet.add(vId);
      }
    }
  }

  const path: WaypointNode[] = [];
  let curr: string | undefined = goalId;
  while (curr) {
    const node = byId.get(curr);
    if (node) path.unshift(node);
    if (curr === startId) break;
    curr = prev.get(curr);
  }
  return path.length > 0 && path[0].id === startId ? path : [];
}

export function findNearestWaypoint(
  pos: Vec3,
  excludedRooms?: Set<RoomId>,
  targetPos?: Vec3
): WaypointNode {
  const activeStair = getActiveStairAtPosition(pos.x, pos.y, pos.z);
  if (activeStair && activeStair.midRamp) {
    const goingUp = targetPos ? targetPos.y >= pos.y - 0.5 : true;
    const preferId = goingUp ? activeStair.topWpId : activeStair.bottomWpId;
    const stairWp = WAYPOINTS.find((w) => w.id === preferId);
    if (stairWp && (!excludedRooms || !excludedRooms.has(stairWp.room))) {
      return stairWp;
    }
  }

  let best = WAYPOINTS[0];
  let bestDist = Infinity;
  for (const wp of WAYPOINTS) {
    if (excludedRooms && excludedRooms.has(wp.room)) continue;
    const onSameStairEndpoint =
      activeStair !== null &&
      (wp.id === activeStair.bottomWpId || wp.id === activeStair.topWpId);
    const floorDiff = Math.abs(wp.y - pos.y);
    let penalty = !onSameStairEndpoint && floorDiff > 1.8 ? 16 : 0;
    if (!onSameStairEndpoint && floorDiff <= 1.8) {
      const waistBlocked = !hasLineOfSightWalls(
        { x: pos.x, y: pos.y + 0.55, z: pos.z },
        { x: wp.x, y: wp.y + 0.55, z: wp.z }
      );
      if (waistBlocked) {
        penalty += 14;
      }
    }
    const d = distance3D(pos, wp) + penalty;
    if (d < bestDist) {
      bestDist = d;
      best = wp;
    }
  }
  return best;
}

/**
 * Face-to-face vision cone range check (15m max range; crouching narrows detection).
 */
export function computeVisionRange(playerCrouching: boolean): number {
  return playerCrouching ? ZOMBIE_VISION_RANGE * 0.72 : ZOMBIE_VISION_RANGE;
}

export function nextDayOrGameOver(currentDay: number, maxDays = 5): {
  nextDay: number;
  isFinalCapture: boolean;
} {
  if (currentDay >= maxDays) {
    return { nextDay: maxDays, isFinalCapture: true };
  }
  return { nextDay: currentDay + 1, isFinalCapture: false };
}

export const GRANNY_KNOCKOUT_DURATION = 10.0;

export function getStalkerSpeed(
  state: StalkerState,
  _day: number,
  enraged = false,
  difficulty: GameDifficulty = 'easy'
): number {
  const mult = enraged ? ENRAGE_SPEED_MULTIPLIER : 1.0;
  const speeds = ZOMBIE_SPEEDS_BY_DIFFICULTY[difficulty] ?? ZOMBIE_SPEEDS_BY_DIFFICULTY.easy;
  switch (state) {
    case 'PATROL':
      return speeds.patrol * mult;
    case 'INVESTIGATE':
      return speeds.patrol * mult;
    case 'CHASE':
      return speeds.chase * mult;
    case 'KNOCKED_OUT':
      return 0;
  }
}

export function getRushSpeed(
  enraged = false,
  difficulty: GameDifficulty = 'easy'
): number {
  const speeds = ZOMBIE_SPEEDS_BY_DIFFICULTY[difficulty] ?? ZOMBIE_SPEEDS_BY_DIFFICULTY.easy;
  return speeds.chase * (enraged ? ENRAGE_SPEED_MULTIPLIER : 1.0);
}

/**
 * Computes normalized heartbeat intensity, BPM-driven rate (Hz), and instantaneous lub-dub pulse (0..1)
 * for screen-edge vignette & audio synchronization within 12m of an active monster.
 */
export function computeHeartbeatPulse(
  timeSec: number,
  distToThreat: number,
  knockedOut = false,
  maxRange = ZOMBIE_TENSION_MUSIC_RADIUS
): { intensity: number; rateHz: number; pulse: number } {
  if (knockedOut || !Number.isFinite(distToThreat) || distToThreat > maxRange) {
    return { intensity: 0, rateHz: 1.0, pulse: 0 };
  }
  const proximity = Math.max(0, Math.min(1, 1 - distToThreat / maxRange));
  const intensity = Math.pow(proximity, 0.85);
  const rateHz = 1.05 + proximity * 1.45; // ~63 BPM up to 150 BPM
  const phase = (timeSec * rateHz) % 1;
  const lub = Math.exp(-Math.pow((phase - 0.12) / 0.06, 2));
  const dub = 0.72 * Math.exp(-Math.pow((phase - 0.30) / 0.055, 2));
  const pulse = Math.max(0, Math.min(1, intensity * Math.max(lub, dub)));
  return { intensity, rateHz, pulse };
}

/**
 * Returns true only when the player approaches within maxFrontDist (0.65m) on the front face
 * of a hanging painting on the same floor (never triggering through the back of a wall).
 */
export function evaluatePaintingProximityTrigger(
  playerPos: Vec3,
  painting: {
    x: number;
    floorY: number;
    z: number;
    rotY: number;
    w: number;
    fallen: boolean;
    falling: boolean;
  },
  maxFrontDist = 0.65
): boolean {
  if (painting.fallen || painting.falling) return false;
  if (Math.abs(playerPos.y - painting.floorY) > 1.2) return false;

  const nx = Math.sin(painting.rotY);
  const nz = Math.cos(painting.rotY);
  const tx = nz;
  const tz = -nx;

  const dx = playerPos.x - painting.x;
  const dz = playerPos.z - painting.z;
  const frontDist = dx * nx + dz * nz;
  const lateralDist = Math.abs(dx * tx + dz * tz);

  return frontDist >= -0.05 && frontDist <= maxFrontDist && lateralDist <= painting.w * 0.5 + 0.35;
}

/**
 * Returns true when the player stays continuously inside one room past ZOMBIE_ROOM_STAY_TIMEOUT (7.5s)
 * and the zombie is available to silently close in on that room's doorway.
 */
export function shouldDispatchRoomStayHunter(
  staySeconds: number,
  sameRoom: boolean,
  stalkerState: StalkerState,
  playerHiding: boolean
): boolean {
  if (!sameRoom || playerHiding) return false;
  if (stalkerState === 'CHASE' || stalkerState === 'KNOCKED_OUT') return false;
  return staySeconds >= ZOMBIE_ROOM_STAY_TIMEOUT;
}

export function shouldTriggerEnrageMode(
  pickedItem: ItemType,
  locks: FrontDoorLocks,
  yardGate: YardGateState,
  trainEscape: TrainEscapeState,
  discoveredItems: Set<ItemType>
): boolean {
  if (pickedItem === 'master_key' || pickedItem === 'rusty_key') {
    return true;
  }

  const known = new Set<ItemType>(discoveredItems);
  known.add(pickedItem);

  const frontMissing: ItemType[] = [];
  if (locks.planksRemaining > 0 && !known.has('crowbar')) frontMissing.push('crowbar');
  if (!locks.breakerPowered && !known.has('fuse')) frontMissing.push('fuse');
  if (locks.masterLocked && !known.has('master_key')) frontMissing.push('master_key');
  if (frontMissing.length === 0 && (pickedItem === 'crowbar' || pickedItem === 'fuse')) {
    return true;
  }

  const yardMissing: ItemType[] = [];
  if ((!yardGate.shedUnlocked || !yardGate.padlockUnlocked) && !known.has('rusty_key')) {
    yardMissing.push('rusty_key');
  }
  if (!yardGate.chainCut && !known.has('bolt_cutters')) {
    yardMissing.push('bolt_cutters');
  }
  if (yardMissing.length === 0 && pickedItem === 'bolt_cutters') {
    return true;
  }

  const trainMissing: ItemType[] = [];
  if (!trainEscape.tunnelGatePried && !known.has('crowbar')) trainMissing.push('crowbar');
  if (!trainEscape.sparkPlugInstalled && !known.has('spark_plug')) trainMissing.push('spark_plug');
  if (!trainEscape.gasolineAdded && !known.has('gasoline_can')) trainMissing.push('gasoline_can');
  if (!trainEscape.leverInstalled && !known.has('railway_lever')) trainMissing.push('railway_lever');
  if (
    trainMissing.length === 0 &&
    (pickedItem === 'crowbar' ||
      pickedItem === 'spark_plug' ||
      pickedItem === 'gasoline_can' ||
      pickedItem === 'railway_lever')
  ) {
    return true;
  }

  return false;
}

export interface FreightLiftState {
  currentY: number;
  targetY: number;
  moving: boolean;
}

export function createInitialFreightLift(): FreightLiftState {
  return {
    currentY: ROOF_YARD_LIFT.topY,
    targetY: ROOF_YARD_LIFT.topY,
    moving: false,
  };
}

export function isPlayerInsideLiftCab(
  x: number,
  y: number,
  z: number,
  liftY: number,
  yTol = 0.85
): boolean {
  return (
    Math.abs(x - ROOF_YARD_LIFT.x) <= ROOF_YARD_LIFT.halfW + 0.08 &&
    Math.abs(z - ROOF_YARD_LIFT.z) <= ROOF_YARD_LIFT.halfD + 0.08 &&
    Math.abs(y - liftY) <= yTol
  );
}

export function stepFreightLift(
  state: FreightLiftState,
  dt: number
): { arrived: boolean; prevY: number } {
  const prevY = state.currentY;
  const diff = state.targetY - state.currentY;
  if (Math.abs(diff) <= 0.005) {
    state.currentY = state.targetY;
    const arrived = state.moving;
    state.moving = false;
    return { arrived, prevY };
  }
  state.moving = true;
  const step = Math.sign(diff) * Math.min(Math.abs(diff), ROOF_YARD_LIFT.speed * dt);
  state.currentY += step;
  if (Math.abs(state.targetY - state.currentY) <= 0.005) {
    state.currentY = state.targetY;
    state.moving = false;
    return { arrived: true, prevY };
  }
  return { arrived: false, prevY };
}

export function getLiftDynamicColliders(liftY: number): ClosedDoorBox[] {
  const blockers: ClosedDoorBox[] = [];
  if (liftY < ROOF_YARD_LIFT.topY - 0.18) {
    blockers.push({
      id: 'lift_gate_rooftop',
      minX: ROOF_YARD_LIFT.x - ROOF_YARD_LIFT.halfW - 0.05,
      maxX: ROOF_YARD_LIFT.x + ROOF_YARD_LIFT.halfW + 0.05,
      minY: ROOF_YARD_LIFT.topY - 0.25,
      maxY: ROOF_YARD_LIFT.topY + 2.25,
      minZ: -12.76,
      maxZ: -12.45,
    });
  }
  if (liftY > ROOF_YARD_LIFT.bottomY + 0.18) {
    blockers.push({
      id: 'lift_gate_yard',
      minX: ROOF_YARD_LIFT.x - ROOF_YARD_LIFT.halfW - 0.05,
      maxX: ROOF_YARD_LIFT.x + ROOF_YARD_LIFT.halfW + 0.05,
      minY: ROOF_YARD_LIFT.bottomY,
      maxY: ROOF_YARD_LIFT.bottomY + 2.25,
      minZ: -15.2,
      maxZ: -14.95,
    });
  }
  return blockers;
}

