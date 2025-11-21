
import React, { useRef, useEffect, useState } from 'react';
import { PlayerState, JoystickData, LookData, ControlsState } from '../types';
import Joystick from './Joystick';
import { Zap, Crosshair, Hexagon, Pause, Settings, X } from 'lucide-react';

interface UIProps {
  playerState: PlayerState;
  controlsRef: React.MutableRefObject<ControlsState>;
  gameActive: boolean;
  paused: boolean;
  onPauseToggle: () => void;
  sensitivity: number;
  onSensitivityChange: (val: number) => void;
}

const UI: React.FC<UIProps> = ({
  playerState,
  controlsRef,
  gameActive,
  paused,
  onPauseToggle,
  sensitivity,
  onSensitivityChange
}) => {
  const lookRef = useRef<HTMLDivElement>(null);
  const lastTouchRef = useRef<{x: number, y: number} | null>(null);
  const activeTouchId = useRef<number | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const el = lookRef.current;
    if (!el) return;

    const handleStart = (e: TouchEvent) => {
        // If we are already tracking a look touch, ignore new ones unless the old one ended
        if (activeTouchId.current !== null) return;
        
        // Find a touch that isn't being used by the joystick (handled by Joystick component stopPropagation hopefully, or just area check)
        // Since lookRef is full screen but Joystick is on top, joystick touches shouldn't reach here if Joystick stops propagation.
        // BUT, if we want to be safe, we just take the first changed touch.
        
        const touch = e.changedTouches[0];
        activeTouchId.current = touch.identifier;
        lastTouchRef.current = { x: touch.clientX, y: touch.clientY };
        controlsRef.current.look.active = true;
    };

    const handleMove = (e: TouchEvent) => {
        if (activeTouchId.current === null) return;
        
        let touch: Touch | undefined;
        for(let i=0; i<e.changedTouches.length; i++) {
            if(e.changedTouches[i].identifier === activeTouchId.current) {
                touch = e.changedTouches[i];
                break;
            }
        }
        if (!touch || !lastTouchRef.current) return;

        const dx = touch.clientX - lastTouchRef.current.x;
        const dy = touch.clientY - lastTouchRef.current.y;
        lastTouchRef.current = { x: touch.clientX, y: touch.clientY };
        
        controlsRef.current.look.dx = dx;
        controlsRef.current.look.dy = dy;
        controlsRef.current.look.active = true;
    };

    const handleEnd = (e: TouchEvent) => {
         for(let i=0; i<e.changedTouches.length; i++) {
            if(e.changedTouches[i].identifier === activeTouchId.current) {
                activeTouchId.current = null;
                lastTouchRef.current = null;
                controlsRef.current.look.active = false;
                controlsRef.current.look.dx = 0;
                controlsRef.current.look.dy = 0;
                break;
            }
        }
    };

    // Use window for move/end to capture dragging outside the element
    el.addEventListener('touchstart', handleStart, { passive: true });
    window.addEventListener('touchmove', handleMove, { passive: true });
    window.addEventListener('touchend', handleEnd);
    window.addEventListener('touchcancel', handleEnd);
    
    return () => {
        el.removeEventListener('touchstart', handleStart);
        window.removeEventListener('touchmove', handleMove);
        window.removeEventListener('touchend', handleEnd);
        window.removeEventListener('touchcancel', handleEnd);
    };
  }, []);

  const updateAction = (action: keyof ControlsState['actions'], value: boolean) => {
      controlsRef.current.actions[action] = value;
  };

  const handleJoystickMove = (data: JoystickData) => {
      controlsRef.current.joystick = data;
  };
  
  const shootTouchId = useRef<number | null>(null);
  const lastShootPos = useRef<{x:number,y:number}|null>(null);
  
  const onShootStart = (e: React.TouchEvent) => {
      const t = e.changedTouches[0];
      shootTouchId.current = t.identifier;
      lastShootPos.current = { x: t.clientX, y: t.clientY };
      updateAction('shoot', true);
      controlsRef.current.look.active = true;
  };
  
  const onShootMove = (e: React.TouchEvent) => {
      if (shootTouchId.current === null || !lastShootPos.current) return;
      let t: Touch|undefined;
      for(let i=0; i<e.changedTouches.length; i++){
          if(e.changedTouches[i].identifier === shootTouchId.current) t = e.changedTouches[i];
      }
      if(!t) return;
      
      const dx = t.clientX - lastShootPos.current.x;
      const dy = t.clientY - lastShootPos.current.y;
      lastShootPos.current = { x: t.clientX, y: t.clientY };
      
      controlsRef.current.look.dx = dx;
      controlsRef.current.look.dy = dy;
  };
  
  const onShootEnd = () => {
      shootTouchId.current = null;
      updateAction('shoot', false);
      if (activeTouchId.current === null) {
          controlsRef.current.look.dx = 0;
          controlsRef.current.look.dy = 0;
      }
  };

  if (!gameActive) return null;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between overflow-hidden select-none">
      
      {/* LOOK AREA (Background) */}
      <div 
        ref={lookRef}
        className="absolute inset-0 z-0 pointer-events-auto" 
        style={{ touchAction: 'none' }}
      />

      {/* STORY OVERLAY */}
      {playerState.storyMessage && (
          <div className="absolute top-24 left-0 right-0 z-40 flex justify-center pointer-events-none animate-in fade-in duration-500">
              <div className="bg-black/80 backdrop-blur-md border-y-2 border-red-500/50 p-4 max-w-xl w-[90%] skew-x-[-10deg] shadow-[0_0_30px_rgba(255,0,0,0.2)]">
                  <div className="skew-x-[10deg]">
                       <h3 className="text-red-400 font-bold text-sm mb-1 tracking-widest uppercase flex items-center gap-2">
                          <span className="animate-pulse">●</span> INCOMING TRANSMISSION
                       </h3>
                       <p className="text-white font-mono text-md leading-relaxed typewriter text-shadow-sm">
                           {playerState.storyMessage}
                       </p>
                  </div>
              </div>
          </div>
      )}

      {/* Top HUD */}
      <div className="relative z-20 flex justify-between items-start w-full p-4 pointer-events-auto">
        <div className="flex flex-col gap-2 w-64">
          {/* Health */}
          <div className="relative h-6 bg-gray-900/90 border border-red-900/50 skew-x-[-10deg]">
            <div
              className="h-full bg-gradient-to-r from-red-700 to-red-500 transition-all duration-200"
              style={{ width: `${Math.max(0, (playerState.health / playerState.maxHealth) * 100)}%` }}
            />
            <div className="absolute inset-0 flex items-center px-2 skew-x-[10deg]">
                <span className="text-xs font-bold text-white tracking-wider">HULL</span>
                <span className="ml-auto text-xs font-mono text-red-200">{Math.ceil(playerState.health)}</span>
            </div>
          </div>
          {/* Energy */}
          <div className="relative h-3 bg-gray-900/90 border border-cyan-900/50 skew-x-[-10deg] mt-1">
             <div
              className="h-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)] transition-all duration-200"
              style={{ width: `${(playerState.energy / playerState.maxEnergy) * 100}%` }}
            />
          </div>
          {/* Wave Info */}
          <div className="flex items-center justify-between mt-1 bg-black/60 p-1 rounded border border-white/10 backdrop-blur">
             <div className="text-cyan-300 text-xs font-bold px-1">
                 WAVE {playerState.wave}/{playerState.maxWaves}
             </div>
             <div className="text-white text-xs font-mono px-1 truncate max-w-[100px]">
                 {playerState.waveName}
             </div>
             <div className="text-yellow-400 text-xs font-mono font-bold px-1">
                 {playerState.score.toLocaleString()}
             </div>
          </div>
        </div>

        <div className="flex gap-2">
            <button
                onClick={() => { onPauseToggle(); setShowSettings(true); }}
                className="w-10 h-10 flex items-center justify-center bg-black/40 border border-white/20 text-white rounded active:scale-95 backdrop-blur-sm"
            >
                <Settings size={20} />
            </button>
            <button
                onClick={onPauseToggle}
                className="w-10 h-10 flex items-center justify-center bg-black/40 border border-white/20 text-white rounded active:scale-95 backdrop-blur-sm"
            >
                <Pause size={20} fill="currentColor" />
            </button>
        </div>
      </div>

      {/* Crosshair */}
      {!paused && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 opacity-80">
              <div className="w-1 h-1 bg-cyan-400 rounded-full shadow-[0_0_4px_#fff]" />
              <div className="absolute w-8 h-8 border border-white/40 rounded-full" />
              <div className="absolute w-16 h-0.5 bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              <div className="absolute w-0.5 h-16 bg-gradient-to-b from-transparent via-white/20 to-transparent" />
          </div>
      )}

      {/* PAUSED / SETTINGS OVERLAY */}
      {paused && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md pointer-events-auto">
              {showSettings ? (
                  <div className="bg-gray-900 border border-cyan-500/50 p-8 rounded-lg max-w-sm w-full shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                      <div className="flex justify-between items-center mb-6">
                          <h2 className="text-2xl font-bold text-cyan-400 tracking-widest">SETTINGS</h2>
                          <button onClick={() => setShowSettings(false)} className="text-gray-400 hover:text-white"><X /></button>
                      </div>
                      
                      <div className="mb-8">
                          <label className="block text-white text-sm font-bold mb-2 flex justify-between">
                              <span>LOOK SENSITIVITY</span>
                              <span className="text-cyan-400">{sensitivity.toFixed(1)}</span>
                          </label>
                          <input 
                              type="range" 
                              min="0.2" 
                              max="3.0" 
                              step="0.1"
                              value={sensitivity}
                              onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
                              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                          />
                          <div className="flex justify-between text-xs text-gray-500 mt-1">
                              <span>Slow</span>
                              <span>Fast</span>
                          </div>
                      </div>

                      <button onClick={() => setShowSettings(false)} className="w-full py-3 bg-cyan-700 hover:bg-cyan-600 text-white font-bold rounded transition-colors">
                          BACK
                      </button>
                  </div>
              ) : (
                  <div className="text-center">
                      <h1 className="text-4xl font-bold text-white tracking-widest mb-2">SYSTEM PAUSED</h1>
                      <div className="flex flex-col gap-4 mt-8">
                        <button onClick={onPauseToggle} className="px-12 py-3 bg-cyan-600/80 border border-cyan-400 text-white font-bold rounded hover:bg-cyan-500 transition-all hover:scale-105">RESUME</button>
                        <button onClick={() => setShowSettings(true)} className="px-12 py-3 bg-transparent border border-gray-500 text-gray-300 font-bold rounded hover:bg-gray-800 transition-all">SETTINGS</button>
                        <button onClick={() => window.location.reload()} className="px-12 py-3 bg-red-900/20 border border-red-800 text-red-400 font-bold rounded hover:bg-red-900/40 transition-all">ABORT MISSION</button>
                      </div>
                  </div>
              )}
          </div>
      )}

      {/* Bottom Controls */}
      <div className="relative z-30 flex justify-between items-end w-full pb-8 px-8 pointer-events-none">
        <div className="pointer-events-auto">
             <Joystick onMove={handleJoystickMove} />
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-6 mb-4">
            <div className="flex gap-6 mr-4">
                 <button
                    className="w-14 h-14 rounded-full bg-purple-600/20 border border-purple-500/50 backdrop-blur-md active:bg-purple-500/60 flex items-center justify-center"
                    onTouchStart={(e) => { e.stopPropagation(); updateAction('skill', true); }}
                    onTouchEnd={(e) => { e.stopPropagation(); updateAction('skill', false); }}
                >
                    <Hexagon className="text-purple-300 w-6 h-6" />
                </button>
                
                <button
                    className="w-16 h-16 rounded-full bg-green-600/20 border border-green-500/50 backdrop-blur-md active:bg-green-500/60 flex items-center justify-center"
                    onTouchStart={(e) => { e.stopPropagation(); updateAction('jump', true); }}
                    onTouchEnd={(e) => { e.stopPropagation(); updateAction('jump', false); }}
                >
                    <span className="text-green-400 font-bold text-xs">JUMP</span>
                </button>
            </div>

            <div className="flex gap-8 items-center">
                 <button
                    className="w-14 h-14 rounded-full bg-yellow-600/20 border border-yellow-500/50 backdrop-blur-md active:bg-yellow-500/60 flex items-center justify-center"
                    onTouchStart={(e) => { e.stopPropagation(); updateAction('dash', true); }}
                    onTouchEnd={(e) => { e.stopPropagation(); updateAction('dash', false); }}
                >
                    <Zap className="text-yellow-300 w-6 h-6" />
                </button>

                <div
                    className="w-24 h-24 rounded-full bg-cyan-600/20 border-4 border-cyan-400/50 backdrop-blur-md active:bg-cyan-500/40 flex items-center justify-center shadow-[0_0_30px_rgba(34,211,238,0.3)]"
                    onTouchStart={onShootStart}
                    onTouchMove={onShootMove}
                    onTouchEnd={onShootEnd}
                >
                    <Crosshair className="text-cyan-300 w-12 h-12" />
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default UI;
