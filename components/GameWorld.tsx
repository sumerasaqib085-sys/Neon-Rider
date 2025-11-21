
import React, { useRef, useState, useEffect, useMemo, useLayoutEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { JoystickData, PlayerState, LookData, EnemyType, Vector3, BuildingData, ControlsState, Pickup, PickupType } from '../types';
import { GAME_CONFIG, ENEMY_STATS, WAVE_CONFIG } from '../constants';
import { audioManager } from '../services/audioService';

// --- OPTIMIZATION: SHARED MATERIALS (Zero Allocation) ---
const MAT_BODY = new THREE.MeshLambertMaterial({ color: '#2a2a35' });
const MAT_BOSS_BODY = new THREE.MeshLambertMaterial({ color: '#500000', emissive: '#200000' });
const MAT_JOINT = new THREE.MeshBasicMaterial({ color: '#111' });
const MAT_EYE_RED = new THREE.MeshBasicMaterial({ color: '#ff0055' });
const MAT_EYE_GOLD = new THREE.MeshBasicMaterial({ color: '#ffd700' });
const MAT_EYE_BLUE = new THREE.MeshBasicMaterial({ color: '#00f3ff' });
const MAT_GUN = new THREE.MeshLambertMaterial({ color: '#444' });
const MAT_DRONE_BODY = new THREE.MeshLambertMaterial({ color: '#1a1a2e' });
const MAT_ROTOR = new THREE.MeshBasicMaterial({ color: '#00ff41' });
const MAT_MOTHERSHIP = new THREE.MeshStandardMaterial({ 
    color: '#0a0a0a', 
    emissive: '#220044', 
    roughness: 0.4, 
    metalness: 0.8 
});
const MAT_HEALTH = new THREE.MeshBasicMaterial({ color: '#00ff00' });
const MAT_WEAPON = new THREE.MeshBasicMaterial({ color: '#ffaa00' });

// Scratch variables
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _forward = new THREE.Vector3(0, 0, -1);
const _right = new THREE.Vector3(1, 0, 0);
const _up = new THREE.Vector3(0, 1, 0);
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _q1 = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();

const MAX_PROJECTILES = GAME_CONFIG.MAX_PROJECTILES;
const MAX_ENEMIES = GAME_CONFIG.MAX_ENEMIES;
const MAX_PICKUPS = GAME_CONFIG.MAX_PICKUPS;

const sphereGeo = new THREE.SphereGeometry(1, 4, 4); 
const projMatPlayer = new THREE.MeshBasicMaterial({ color: GAME_CONFIG.COLORS.NEON_BLUE, toneMapped: false });
const projMatEnemy = new THREE.MeshBasicMaterial({ color: GAME_CONFIG.COLORS.NEON_RED, toneMapped: false });
const projMatBoss = new THREE.MeshBasicMaterial({ color: GAME_CONFIG.COLORS.NEON_ORANGE, toneMapped: false });

// --- COMPONENT: MOTHERSHIP ---
const Mothership: React.FC = () => {
    const mesh = useRef<THREE.Group>(null);
    useFrame((state, delta) => {
        if (mesh.current) {
            mesh.current.rotation.y += delta * 0.05;
        }
    });
    
    return (
        <group ref={mesh} position={[0, 150, 0]}>
             {/* Main Hull */}
             <mesh material={MAT_MOTHERSHIP}>
                 <cylinderGeometry args={[120, 40, 30, 16]} />
             </mesh>
             {/* Ring */}
             <mesh material={MAT_MOTHERSHIP} position={[0, 5, 0]}>
                 <torusGeometry args={[140, 10, 16, 100]} />
             </mesh>
             {/* Lights */}
             {[0, 1, 2, 3, 4, 5].map(i => (
                 <pointLight 
                    key={i} 
                    position={[Math.sin(i)*100, -20, Math.cos(i)*100]} 
                    color="#ff00ff" 
                    intensity={2} 
                    distance={200} 
                 />
             ))}
             <mesh position={[0, -20, 0]}>
                 <coneGeometry args={[20, 40, 32]} />
                 <meshBasicMaterial color="#ff0000" transparent opacity={0.3} />
             </mesh>
        </group>
    )
}

// --- COMPONENT: FPS WEAPON ---

const FPSWeapon: React.FC<{ recoil: number, level: number }> = ({ recoil, level }) => {
    const group = useRef<THREE.Group>(null);
    
    useFrame((state, delta) => {
        if (group.current) {
            const time = state.clock.elapsedTime;
            // Weapon sway
            group.current.rotation.z = Math.sin(time * 2) * 0.02;
            group.current.rotation.x = Math.cos(time * 1.5) * 0.02;
            
            const targetZ = 0;
            const targetRotX = 0;
            
            if (recoil > 0) {
                group.current.position.z = THREE.MathUtils.lerp(group.current.position.z, 0.15, delta * 40);
                group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, 0.1, delta * 40);
            } else {
                group.current.position.z = THREE.MathUtils.lerp(group.current.position.z, targetZ, delta * 8);
                group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, targetRotX + Math.cos(time * 1.5) * 0.02, delta * 8);
            }
        }
    });

    // Visual changes based on level
    const barrelColor = level > 1 ? "#ffaa00" : GAME_CONFIG.COLORS.NEON_BLUE;

    return (
        <group ref={group} position={[0.35, -0.35, -0.5]}>
             {/* Main Body */}
             <mesh position={[0, 0, 0.2]} material={MAT_BODY}>
                <boxGeometry args={[0.12, 0.15, 0.6]} />
             </mesh>
             {/* Barrel */}
             <mesh position={[0, 0.05, -0.3]} material={MAT_GUN}>
                <boxGeometry args={[0.06, 0.06, 0.6]} />
             </mesh>
             {/* Energy Core */}
             <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[0.04, 0.12, 0.3]} />
                <meshBasicMaterial color={barrelColor} />
             </mesh>
             {/* Glow */}
             <mesh position={[0, 0, 0.1]}>
                 <boxGeometry args={[0.13, 0.05, 0.2]} />
                 <meshBasicMaterial color={barrelColor} transparent opacity={0.5} />
             </mesh>
             {/* Side Details (upgrades) */}
             {level > 2 && (
                 <>
                     <mesh position={[0.08, 0, 0]}>
                         <boxGeometry args={[0.02, 0.1, 0.4]} />
                         <meshBasicMaterial color="#ff0000" />
                     </mesh>
                     <mesh position={[-0.08, 0, 0]}>
                         <boxGeometry args={[0.02, 0.1, 0.4]} />
                         <meshBasicMaterial color="#ff0000" />
                     </mesh>
                 </>
             )}
        </group>
    );
}

// --- COMPONENT: PICKUPS ---
const PickupPool: React.FC<{ pickupsRef: React.MutableRefObject<Pickup[]> }> = ({ pickupsRef }) => {
    const group = useRef<THREE.Group>(null);

    useFrame((state, delta) => {
        if (!group.current) return;
        const time = state.clock.elapsedTime;

        pickupsRef.current.forEach((pickup, i) => {
            const meshGroup = group.current?.children[i];
            if (meshGroup) {
                meshGroup.visible = pickup.active;
                if (pickup.active) {
                    meshGroup.position.set(pickup.position[0], pickup.position[1] + Math.sin(time * 3 + i)*0.3, pickup.position[2]);
                    meshGroup.rotation.y += delta * 2;
                    
                    // Toggle meshes based on type
                    const isHealth = pickup.type === PickupType.HEALTH;
                    meshGroup.children[0].visible = isHealth; // Health Mesh
                    meshGroup.children[1].visible = !isHealth; // Weapon Mesh
                }
            }
        });
    });

    const meshes = useMemo(() => {
        return new Array(MAX_PICKUPS).fill(0).map((_, i) => (
            <group key={i} visible={false}>
                {/* HEALTH: Plus Sign */}
                <group>
                    <mesh material={MAT_HEALTH}>
                        <boxGeometry args={[0.8, 0.3, 0.3]} />
                    </mesh>
                    <mesh material={MAT_HEALTH}>
                        <boxGeometry args={[0.3, 0.8, 0.3]} />
                    </mesh>
                </group>
                {/* WEAPON: Crate/Gun shape */}
                <group>
                    <mesh material={MAT_WEAPON}>
                        <boxGeometry args={[0.6, 0.4, 0.8]} />
                    </mesh>
                     <mesh material={MAT_WEAPON} position={[0, 0.3, 0]}>
                        <boxGeometry args={[0.2, 0.2, 0.6]} />
                    </mesh>
                </group>
            </group>
        ));
    }, []);

    return <group ref={group}>{meshes}</group>;
};

// --- COMPONENT: ENEMIES ---

const RobotMesh: React.FC = () => {
    return (
        <group name="robot_root">
            <mesh name="torso" material={MAT_BODY} position={[0, 0.3, 0]}>
                <boxGeometry args={[0.5, 0.6, 0.3]} />
            </mesh>
            <group position={[0, 0.75, 0]}>
                <mesh name="head" material={MAT_BODY}>
                    <boxGeometry args={[0.3, 0.3, 0.3]} />
                </mesh>
                <mesh name="eye" position={[0, 0, 0.16]} material={MAT_EYE_RED}>
                    <planeGeometry args={[0.2, 0.08]} />
                </mesh>
            </group>
            <group name="arm_l" position={[-0.35, 0.5, 0]}>
                <mesh position={[0, -0.2, 0]} material={MAT_BODY}>
                    <boxGeometry args={[0.15, 0.6, 0.15]} />
                </mesh>
            </group>
            <group name="arm_r" position={[0.35, 0.5, 0]}>
                <mesh position={[0, -0.2, 0]} material={MAT_BODY}>
                     <boxGeometry args={[0.15, 0.6, 0.15]} />
                </mesh>
                <group position={[0, -0.4, 0.2]}>
                     <mesh material={MAT_GUN}>
                        <boxGeometry args={[0.1, 0.1, 0.4]} />
                     </mesh>
                </group>
            </group>
            <group name="leg_l" position={[-0.15, 0, 0]}>
                <mesh position={[0, -0.3, 0]} material={MAT_BODY}>
                    <boxGeometry args={[0.15, 0.6, 0.15]} />
                </mesh>
            </group>
            <group name="leg_r" position={[0.15, 0, 0]}>
                <mesh position={[0, -0.3, 0]} material={MAT_BODY}>
                    <boxGeometry args={[0.15, 0.6, 0.15]} />
                </mesh>
            </group>
        </group>
    );
};

const DroneMesh: React.FC = () => {
    const rotor = useRef<THREE.Group>(null);
    useFrame((_, delta) => {
        if (rotor.current) rotor.current.rotation.y += delta * 15;
    });

    return (
        <group name="drone_root">
            <mesh material={MAT_DRONE_BODY}>
                <sphereGeometry args={[0.4, 6, 6]} />
            </mesh>
            <mesh material={MAT_EYE_BLUE} position={[0, 0, 0.3]}>
                <circleGeometry args={[0.15, 8]} />
            </mesh>
            <group ref={rotor}>
                {[0, 1, 2, 3].map(i => (
                    <mesh key={i} position={[Math.sin(i*Math.PI/2)*0.6, 0, Math.cos(i*Math.PI/2)*0.6]} material={MAT_ROTOR}>
                        <boxGeometry args={[0.4, 0.02, 0.1]} />
                    </mesh>
                ))}
            </group>
        </group>
    );
};

const EnemyPool: React.FC<{ enemiesRef: React.MutableRefObject<any[]> }> = ({ enemiesRef }) => {
    const group = useRef<THREE.Group>(null);
    
    useFrame((state) => {
        if (!group.current) return;
        const t = state.clock.elapsedTime;

        enemiesRef.current.forEach((enemy, i) => {
            const enemyGroup = group.current?.children[i];
            if (enemyGroup) {
                enemyGroup.visible = enemy.active;
                if (enemy.active) {
                    enemyGroup.position.set(enemy.position[0], enemy.position[1], enemy.position[2]);
                    
                    // Rotation
                    if (enemy.type !== 'DRONE') {
                        if (Math.abs(enemy.velocity[0]) > 0.1 || Math.abs(enemy.velocity[2]) > 0.1) {
                             enemyGroup.rotation.y = Math.atan2(enemy.velocity[0], enemy.velocity[2]);
                        }
                    } else {
                        enemyGroup.rotation.y = Math.atan2(enemy.velocity[0], enemy.velocity[2]);
                        enemyGroup.position.y += Math.sin(t * 3 + i) * 0.02; 
                    }

                    // Toggle & Scale
                    const isDrone = enemy.type === 'DRONE';
                    const isBoss = enemy.type === 'BOSS';
                    
                    enemyGroup.children[0].visible = !isDrone; // Robot
                    enemyGroup.children[1].visible = isDrone;  // Drone

                    let scale = 1;
                    if (isBoss) scale = 3.5;
                    else if (enemy.type === 'MECH') scale = 1.2;
                    else if (enemy.type === 'HUNTER') scale = 1.0;
                    else scale = 0.8;
                    
                    enemyGroup.scale.setScalar(scale);

                    // Material override for Boss (manual access to mesh materials)
                    if (!isDrone) {
                        const robotRoot = enemyGroup.children[0];
                        const torso = robotRoot.children[0] as THREE.Mesh;
                        const headGroup = robotRoot.children[1];
                        const head = headGroup.children[0] as THREE.Mesh;
                        const eye = headGroup.children[1] as THREE.Mesh;
                        
                        if (isBoss) {
                            torso.material = MAT_BOSS_BODY;
                            head.material = MAT_BOSS_BODY;
                            eye.material = MAT_EYE_GOLD;
                        } else {
                            torso.material = MAT_BODY;
                            head.material = MAT_BODY;
                            eye.material = MAT_EYE_RED;
                        }

                        // Animation
                        const armL = robotRoot.getObjectByName('arm_l');
                        const armR = robotRoot.getObjectByName('arm_r');
                        const legL = robotRoot.getObjectByName('leg_l');
                        const legR = robotRoot.getObjectByName('leg_r');
                        const isMoving = Math.abs(enemy.velocity[0]) > 0.1 || Math.abs(enemy.velocity[2]) > 0.1;
                        
                        if (isMoving) {
                            const walkSpeed = isBoss ? 6 : 12;
                            const angle = Math.sin(t * walkSpeed);
                            if (legL) legL.rotation.x = angle * 0.6;
                            if (legR) legR.rotation.x = -angle * 0.6;
                            if (armL) armL.rotation.x = -angle * 0.6;
                            if (armR) armR.rotation.x = -1.5 + (angle * 0.1); 
                        } else {
                            if (legL) legL.rotation.x = 0;
                            if (legR) legR.rotation.x = 0;
                            if (armR) armR.rotation.x = -1.5; 
                        }
                    }
                }
            }
        });
    });

    const meshes = useMemo(() => {
        return new Array(MAX_ENEMIES).fill(0).map((_, i) => (
            <group key={i} visible={false}>
                <RobotMesh />
                <DroneMesh />
            </group>
        ));
    }, []);

    return <group ref={group}>{meshes}</group>;
};

const ProjectilePool: React.FC<{ projectilesRef: React.MutableRefObject<any[]> }> = ({ projectilesRef }) => {
    const group = useRef<THREE.Group>(null);

    useFrame(() => {
         if (!group.current) return;
         projectilesRef.current.forEach((p, i) => {
             const mesh = group.current?.children[i];
             if (mesh) {
                 mesh.visible = p.active;
                 if (p.active) {
                     mesh.position.set(p.position[0], p.position[1], p.position[2]);
                     if (p.owner === 'PLAYER') {
                         (mesh as THREE.Mesh).material = projMatPlayer;
                     } else {
                         (mesh as THREE.Mesh).material = p.isBoss ? projMatBoss : projMatEnemy;
                     }
                     mesh.scale.set(0.2, 0.2, 0.8);
                     mesh.lookAt(mesh.position.x + p.velocity[0], mesh.position.y + p.velocity[1], mesh.position.z + p.velocity[2]);
                 }
             }
         });
    });

    const meshes = useMemo(() => {
        return new Array(MAX_PROJECTILES).fill(0).map((_, i) => (
            <mesh key={i} visible={false} geometry={sphereGeo}>
                <meshBasicMaterial />
            </mesh>
        ));
    }, []);

    return <group ref={group}>{meshes}</group>;
};

const City: React.FC<{ buildings: BuildingData[] }> = React.memo(({ buildings }) => {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const topRef = useRef<THREE.InstancedMesh>(null);

    useLayoutEffect(() => {
        if (!meshRef.current || !topRef.current) return;
        
        buildings.forEach((b, i) => {
            _dummy.position.set(b.x, b.height / 2, b.z);
            _dummy.scale.set(b.width, b.height, b.depth);
            _dummy.updateMatrix();
            meshRef.current!.setMatrixAt(i, _dummy.matrix);
            meshRef.current!.setColorAt(i, _color.set(b.color));
            
            _dummy.position.set(b.x, b.height + 0.05, b.z);
            _dummy.scale.set(b.width * 0.95, 0.1, b.depth * 0.95);
            _dummy.updateMatrix();
            topRef.current!.setMatrixAt(i, _dummy.matrix);
        });
        
        meshRef.current.instanceMatrix.needsUpdate = true;
        if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
        topRef.current.instanceMatrix.needsUpdate = true;

    }, [buildings]);

    return (
        <group>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
                <planeGeometry args={[400, 400]} />
                <meshLambertMaterial color="#1a1a2e" />
            </mesh>
            <gridHelper args={[400, 40, GAME_CONFIG.COLORS.NEON_PURPLE, '#2a2a35']} />
            <instancedMesh ref={meshRef} args={[undefined, undefined, buildings.length]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshLambertMaterial />
            </instancedMesh>
            <instancedMesh ref={topRef} args={[undefined, undefined, buildings.length]}>
                <boxGeometry args={[1, 1, 1]} />
                <meshBasicMaterial color={GAME_CONFIG.COLORS.NEON_BLUE} toneMapped={false} />
            </instancedMesh>
        </group>
    );
});

// --- GAME CONTROLLER ---

const GameController: React.FC<{
  controlsRef: React.MutableRefObject<ControlsState>;
  onUpdateHUD: (player: PlayerState) => void;
  onGameOver: (score: number, win: boolean) => void;
  sensitivity: number;
}> = ({ controlsRef, onUpdateHUD, onGameOver, sensitivity }) => {
    const { camera } = useThree();
    
    const playerRef = useRef<PlayerState>({
        id: 'p1', position: [0, 10, 0], rotation: 0, health: 100, maxHealth: 100,
        active: true, energy: 100, maxEnergy: 100, xp: 0, level: 1,
        isDead: false, score: 0, velocity: [0, 0, 0], isGrounded: false, pitch: 0,
        wave: 0, maxWaves: WAVE_CONFIG.length, storyMessage: "INITIALIZING...", waveName: ""
    });
    
    const enemiesRef = useRef<any[]>(new Array(MAX_ENEMIES).fill(null).map(() => ({ active: false })));
    const projectilesRef = useRef<any[]>(new Array(MAX_PROJECTILES).fill(null).map(() => ({ active: false })));
    const buildingsRef = useRef<BuildingData[]>([]);
    const pickupsRef = useRef<Pickup[]>([]);
    
    const lastShot = useRef(0);
    const recoilFrame = useRef(0);
    const frameCount = useRef(0);
    const camRot = useRef({ x: 0, y: 0 });

    // Wave Management Refs
    const waveState = useRef({
        index: 0,
        spawnQueue: [] as { type: string, time: number }[],
        startTime: 0,
        nextSpawnTime: 0,
        active: false,
        cleared: false,
        bossSpawned: false
    });

    useEffect(() => {
        const b: BuildingData[] = [];
        // Reduce buildings count slightly for performance if needed, but 50 is fine
        for (let i = 0; i < 50; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 30 + Math.random() * 100; // Clearer center area
            const w = 6 + Math.random() * 8;
            const d = 6 + Math.random() * 8;
            const h = 10 + Math.random() * 35;
            b.push({
                x: Math.sin(angle) * dist,
                z: Math.cos(angle) * dist,
                width: w, depth: d, height: h,
                color: Math.random() > 0.5 ? '#1a1a2e' : '#202030'
            });
        }
        buildingsRef.current = b;

        // Initialize Pickups (Health and Weapons scattered)
        const p: Pickup[] = [];
        for(let i=0; i<MAX_PICKUPS; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 20 + Math.random() * 80;
            p.push({
                id: `pickup_${i}`,
                active: true,
                type: i % 3 === 0 ? PickupType.WEAPON : PickupType.HEALTH, // 1/3 weapons, 2/3 health
                position: [Math.sin(angle) * dist, 1.5, Math.cos(angle) * dist],
                rotation: Math.random() * Math.PI
            });
        }
        pickupsRef.current = p;
        
        // Initialize Wave 1 after a short delay
        setTimeout(() => startWave(0), 100);
    }, []);

    const startWave = (index: number) => {
        if (index >= WAVE_CONFIG.length) {
            onGameOver(playerRef.current.score, true);
            return;
        }
        
        const config = WAVE_CONFIG[index];
        const queue: { type: string, time: number }[] = [];
        let currentTime = 0;
        
        config.enemies.forEach(group => {
            for(let i=0; i<group.count; i++) {
                currentTime += group.interval;
                queue.push({ type: group.type, time: currentTime });
            }
        });

        waveState.current = {
            index: index,
            spawnQueue: queue,
            startTime: Date.now(),
            nextSpawnTime: Date.now() + queue[0]?.time || 0,
            active: true,
            cleared: false,
            bossSpawned: false
        };

        playerRef.current.wave = index + 1;
        playerRef.current.waveName = config.name;
        playerRef.current.storyMessage = config.message;
        
        // Clear message after 6 seconds
        setTimeout(() => {
             if (playerRef.current.storyMessage === config.message) {
                 playerRef.current.storyMessage = null;
             }
        }, 6000);
    };

    const spawnEnemy = (type: string) => {
        const enemy = enemiesRef.current.find(x => !x.active);
        if (enemy) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 40 + Math.random() * 20;
            const p = playerRef.current;
            
            enemy.active = true;
            enemy.type = type;
            const stats = ENEMY_STATS[type as keyof typeof ENEMY_STATS];
            
            enemy.position = [p.position[0] + Math.sin(angle)*dist, stats.flightHeight, p.position[2] + Math.cos(angle)*dist];
            enemy.velocity = [0,0,0];
            enemy.health = stats.hp;
            enemy.speed = stats.speed;
            enemy.damage = stats.damage;
            enemy.attackCooldown = 2.0; // Initial delay
        }
    };

    const checkCollision = (pos: Vector3, r: number): number => {
        let groundY = 0;
        for (const b of buildingsRef.current) {
            if (Math.abs(pos[0] - b.x) < b.width/2 + r && Math.abs(pos[2] - b.z) < b.depth/2 + r) {
                if (pos[1] >= b.height) groundY = Math.max(groundY, b.height);
            }
        }
        return groundY;
    };
    
    const resolveWall = (pos: Vector3, r: number) => {
        for (const b of buildingsRef.current) {
            const dx = Math.abs(pos[0] - b.x);
            const dz = Math.abs(pos[2] - b.z);
            const hw = b.width/2 + r;
            const hd = b.depth/2 + r;
            if (dx < hw && dz < hd && pos[1] < b.height) {
                if (hw - dx < hd - dz) {
                    pos[0] = pos[0] > b.x ? b.x + hw : b.x - hw;
                } else {
                    pos[2] = pos[2] > b.z ? b.z + hd : b.z - hd;
                }
                return true; 
            }
        }
        return false;
    };

    useFrame((state, delta) => {
        const dt = Math.min(delta, 0.05);
        const p = playerRef.current;
        const ctrl = controlsRef.current;

        if (p.isDead) return;

        // Wave Logic
        const ws = waveState.current;
        if (ws.active) {
            const now = Date.now();
            
            // Spawning
            if (ws.spawnQueue.length > 0) {
                if (now >= ws.startTime + ws.spawnQueue[0].time) {
                    const next = ws.spawnQueue.shift();
                    if (next) spawnEnemy(next.type);
                }
            }

            // Check Clear Condition
            const activeEnemies = enemiesRef.current.filter(e => e.active).length;
            if (ws.spawnQueue.length === 0 && activeEnemies === 0 && !ws.cleared) {
                ws.cleared = true;
                p.storyMessage = "SECTOR CLEAR. REGROUPING...";
                setTimeout(() => startWave(ws.index + 1), 4000);
            }
        }

        // Improved Camera Smoothing with Sensitivity Multiplier
        if (ctrl.look.active) {
            // Higher lerp factor for snappier feel
            camRot.current.x = THREE.MathUtils.lerp(camRot.current.x, ctrl.look.dx, dt * 20);
            camRot.current.y = THREE.MathUtils.lerp(camRot.current.y, ctrl.look.dy, dt * 20);
            
            // Decay input
            ctrl.look.dx *= 0.1; // Faster decay
            ctrl.look.dy *= 0.1;
            if (Math.abs(ctrl.look.dx) < 0.01) ctrl.look.dx = 0;
            if (Math.abs(ctrl.look.dy) < 0.01) ctrl.look.dy = 0;
        } else {
            camRot.current.x = THREE.MathUtils.lerp(camRot.current.x, 0, dt * 20);
            camRot.current.y = THREE.MathUtils.lerp(camRot.current.y, 0, dt * 20);
        }

        // Apply rotation with User Sensitivity setting
        const currentSensitivity = GAME_CONFIG.TOUCH_SENSITIVITY * sensitivity;
        p.rotation -= camRot.current.x * currentSensitivity;
        p.pitch -= camRot.current.y * currentSensitivity;
        p.pitch = Math.max(-1.4, Math.min(1.4, p.pitch));

        // Movement
        let speed = GAME_CONFIG.PLAYER_SPEED;
        if (ctrl.actions.dash && p.energy > 0) {
            speed = GAME_CONFIG.PLAYER_DASH_FORCE;
            p.energy -= 50 * dt;
        }
        
        if (ctrl.joystick.active) {
            _v1.set(0, 1, 0);
            _forward.set(0, 0, -1).applyAxisAngle(_v1, p.rotation);
            _right.set(1, 0, 0).applyAxisAngle(_v1, p.rotation);
            _v2.copy(_forward).multiplyScalar(ctrl.joystick.y).add(_right.multiplyScalar(ctrl.joystick.x));
            p.velocity[0] = _v2.x * speed;
            p.velocity[2] = _v2.z * speed;
        } else {
            p.velocity[0] *= 0.85;
            p.velocity[2] *= 0.85;
        }

        p.velocity[1] += GAME_CONFIG.GRAVITY * dt;
        p.position[0] += p.velocity[0] * dt;
        p.position[2] += p.velocity[2] * dt;
        
        resolveWall(p.position, 0.4);
        let groundY = checkCollision(p.position, 0.4);
        p.position[1] += p.velocity[1] * dt;

        if (p.position[1] <= groundY) {
            p.position[1] = groundY;
            p.velocity[1] = 0;
            p.isGrounded = true;
        } else {
            p.isGrounded = false;
        }

        if (ctrl.actions.jump && p.isGrounded) {
            p.velocity[1] = GAME_CONFIG.PLAYER_JUMP_FORCE;
            audioManager.playJump();
            p.isGrounded = false;
        }

        // Camera Sync
        camera.position.set(p.position[0], p.position[1] + GAME_CONFIG.CAMERA_HEIGHT, p.position[2]);
        _q1.setFromAxisAngle(_right.set(1,0,0), p.pitch);
        _q2.setFromAxisAngle(_up.set(0,1,0), p.rotation);
        camera.quaternion.multiplyQuaternions(_q2, _q1);

        if (recoilFrame.current > 0) recoilFrame.current -= 1;
        
        // Shooting
        // Fire rate increases with level (decreases delay)
        const fireDelay = Math.max(0.05, 0.12 - (p.level * 0.005));
        
        if (ctrl.actions.shoot && state.clock.elapsedTime - lastShot.current > fireDelay) {
            lastShot.current = state.clock.elapsedTime;
            recoilFrame.current = 4;
            const proj = projectilesRef.current.find(x => !x.active);
            if (proj) {
                _forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
                proj.active = true;
                proj.owner = 'PLAYER';
                proj.position = [camera.position.x + _forward.x*0.5, camera.position.y - 0.2, camera.position.z + _forward.z*0.5];
                proj.velocity = [_forward.x * GAME_CONFIG.PROJECTILE_SPEED, _forward.y * GAME_CONFIG.PROJECTILE_SPEED, _forward.z * GAME_CONFIG.PROJECTILE_SPEED];
                proj.createdAt = Date.now();
                proj.damage = 20 + p.level * 5;
                audioManager.playShoot();
            }
        }

        // Pickup Collision
        pickupsRef.current.forEach(pickup => {
             if (!pickup.active) return;
             const dx = p.position[0] - pickup.position[0];
             const dz = p.position[2] - pickup.position[2];
             const dy = p.position[1] - pickup.position[1];
             if (dx*dx + dz*dz < 2.5 && Math.abs(dy) < 2) { // Collect range
                 pickup.active = false;
                 audioManager.playCollect();
                 if (pickup.type === PickupType.HEALTH) {
                     p.health = Math.min(p.maxHealth, p.health + 50);
                     p.storyMessage = "ARMOR REPAIRED";
                 } else if (pickup.type === PickupType.WEAPON) {
                     p.level++;
                     p.storyMessage = "WEAPON UPGRADED - LEVEL " + p.level;
                 }
                 
                 // Clear msg
                 setTimeout(() => {
                     if (p.storyMessage?.includes("REPAIRED") || p.storyMessage?.includes("UPGRADED")) {
                         p.storyMessage = null;
                     }
                 }, 2000);
             }
        });

        // Update Enemies
        enemiesRef.current.forEach(e => {
            if (!e.active) return;
            const stats = ENEMY_STATS[e.type as keyof typeof ENEMY_STATS];
            const dx = p.position[0] - e.position[0];
            const dy = p.position[1] - e.position[1]; 
            const dz = p.position[2] - e.position[2];
            const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);

            // Chase / Engage
            const isDrone = e.type === 'DRONE';
            const isBoss = e.type === 'BOSS';
            
            let targetDist = stats.attackRange - 5;
            if (isBoss) targetDist = 20;

            if (dist > targetDist) {
                e.velocity[0] = (dx/dist) * e.speed;
                e.velocity[2] = (dz/dist) * e.speed;
            } else {
                // Strafe logic could go here, but simple slowing is okay
                e.velocity[0] *= 0.9;
                e.velocity[2] *= 0.9;
            }
            
            if (!isDrone && !isBoss) {
                 const wallHit = resolveWall(e.position, 0.6);
                 if (wallHit) {
                     e.velocity[0] = -e.velocity[2]; 
                     e.velocity[2] = e.velocity[0];
                 }
                 e.position[1] = 0; 
            } else {
                 // Drone/Boss Hover
                 const desiredHeight = isBoss ? stats.flightHeight + Math.sin(state.clock.elapsedTime)*2 : stats.flightHeight;
                 e.position[1] += (desiredHeight - e.position[1]) * dt * 2;
            }
            
            e.position[0] += e.velocity[0] * dt;
            e.position[2] += e.velocity[2] * dt;

            // Attack
            if (e.attackCooldown > 0) e.attackCooldown -= dt;
            
            if (dist < stats.attackRange && e.attackCooldown <= 0) {
                e.attackCooldown = isBoss ? 0.5 : (isDrone ? 1.5 : 2.5);
                const proj = projectilesRef.current.find(x => !x.active);
                if (proj) {
                    _v3.set(dx, dy - 0.5, dz).normalize();
                    // Predict player movement slightly
                    _v3.x += p.velocity[0] * 0.01;
                    _v3.z += p.velocity[2] * 0.01;
                    _v3.normalize();

                    proj.active = true;
                    proj.owner = 'ENEMY';
                    proj.isBoss = isBoss;
                    proj.position = [e.position[0], e.position[1] + (isDrone?0:1.5), e.position[2]];
                    proj.velocity = [_v3.x * 40, _v3.y * 40, _v3.z * 40];
                    proj.createdAt = Date.now();
                    proj.damage = e.damage;
                    // Boss shoots multiple?
                    if (isBoss && Math.random() > 0.5) {
                        // Second projectile
                         const proj2 = projectilesRef.current.find(x => !x.active && x !== proj);
                         if (proj2) {
                             proj2.active = true;
                             proj2.owner = 'ENEMY';
                             proj2.isBoss = true;
                             proj2.position = [e.position[0]+1, e.position[1]+1, e.position[2]];
                             proj2.velocity = [_v3.x * 45 + 2, _v3.y * 45, _v3.z * 45];
                             proj2.createdAt = Date.now();
                             proj2.damage = e.damage;
                         }
                    }
                }
            }
        });

        // Update Projectiles
        projectilesRef.current.forEach(proj => {
            if (!proj.active) return;
            proj.position[0] += proj.velocity[0] * dt;
            proj.position[1] += proj.velocity[1] * dt;
            proj.position[2] += proj.velocity[2] * dt;
            
            if (Date.now() - proj.createdAt > GAME_CONFIG.PROJECTILE_LIFETIME || proj.position[1] < 0) {
                proj.active = false;
                return;
            }

            if (proj.owner === 'PLAYER') {
                for (const e of enemiesRef.current) {
                    if (!e.active) continue;
                    const hitDist = e.type === 'BOSS' ? 3.0 : 1.5;
                    const distSq = (proj.position[0]-e.position[0])**2 + (proj.position[1]-(e.position[1]+1))**2 + (proj.position[2]-e.position[2])**2;
                    
                    if (distSq < hitDist * hitDist) {
                        e.health -= proj.damage;
                        proj.active = false;
                        audioManager.playExplosion();
                        if (e.health <= 0) {
                            e.active = false;
                            p.score += ENEMY_STATS[e.type as keyof typeof ENEMY_STATS].score;
                            audioManager.playCollect();
                            
                            // Chance to drop pickup on kill
                            if (Math.random() < 0.2) {
                                const newPickup = pickupsRef.current.find(pi => !pi.active);
                                if (newPickup) {
                                    newPickup.active = true;
                                    newPickup.type = Math.random() > 0.7 ? PickupType.WEAPON : PickupType.HEALTH;
                                    newPickup.position = [e.position[0], 1, e.position[2]];
                                }
                            }
                        }
                        break;
                    }
                }
            } else {
                const distSq = (proj.position[0]-p.position[0])**2 + (proj.position[1]-(p.position[1]+1))**2 + (proj.position[2]-p.position[2])**2;
                if (distSq < 1.5) {
                    p.health -= proj.damage;
                    proj.active = false;
                    if (p.health <= 0) {
                        p.isDead = true;
                        onGameOver(p.score, false);
                    }
                }
            }
        });

        if (!ctrl.actions.dash && !ctrl.actions.jump) {
            p.energy = Math.min(p.maxEnergy, p.energy + 15 * dt);
        }

        frameCount.current++;
        if (frameCount.current % 4 === 0) { // HUD update rate
             onUpdateHUD({ ...p });
        }
    });

    return (
        <>
            <Mothership />
            <FPSWeapon recoil={recoilFrame.current} level={playerRef.current.level} />
            <EnemyPool enemiesRef={enemiesRef} />
            <ProjectilePool projectilesRef={projectilesRef} />
            <PickupPool pickupsRef={pickupsRef} />
            <City buildings={buildingsRef.current} />
        </>
    );
};

const GameScene: React.FC<{
    controlsRef: React.MutableRefObject<ControlsState>;
    onUpdateHUD: (player: PlayerState) => void;
    onGameOver: (score: number, win: boolean) => void;
    sensitivity: number;
}> = React.memo((props) => {
  return (
    <div className="w-full h-full bg-black">
      <Canvas dpr={window.devicePixelRatio > 1 ? 1 : 1.5} gl={{ antialias: false, powerPreference: 'high-performance' }}>
        <PerspectiveCamera makeDefault fov={85} near={0.1} far={300} />
        
        {/* Brightened Scene for "Dark System Remove" */}
        <color attach="background" args={[GAME_CONFIG.COLORS.DARK_BG]} />
        <fog attach="fog" args={[GAME_CONFIG.COLORS.DARK_BG, 20, 120]} />
        
        <ambientLight intensity={1.5} />
        <directionalLight position={[20, 50, 20]} intensity={2.0} />
        {/* Top down light for Mothership */}
        <pointLight position={[0, 120, 0]} intensity={1.5} color="#ff00ff" distance={200} />

        <React.Suspense fallback={null}>
            <GameController
                controlsRef={props.controlsRef}
                onUpdateHUD={props.onUpdateHUD}
                onGameOver={props.onGameOver}
                sensitivity={props.sensitivity}
            />
        </React.Suspense>
      </Canvas>
    </div>
  );
});

export default GameScene;
