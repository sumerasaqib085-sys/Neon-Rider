
import React, { useState, useRef } from 'react';
import GameScene from './components/GameWorld';
import UI from './components/UI';
import { GameState, PlayerState, ControlsState } from './types';
import { Play, RotateCcw } from 'lucide-react';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [playerHUDState, setPlayerHUDState] = useState<PlayerState | null>(null);
  const [sensitivity, setSensitivity] = useState(1.0); // Default multiplier

  // MAIN OPTIMIZATION: Use Ref for all high-frequency input data
  const controlsRef = useRef<ControlsState>({
      joystick: { x: 0, y: 0, active: false },
      look: { dx: 0, dy: 0, active: false },
      actions: { jump: false, shoot: false, dash: false, skill: false }
  });

  const startGame = () => setGameState(GameState.PLAYING);
  const togglePause = () => setGameState(prev => prev === GameState.PLAYING ? GameState.PAUSED : (prev === GameState.PAUSED ? GameState.PLAYING : prev));
  const gameOver = (score: number) => {
      setGameState(GameState.GAME_OVER);
  };

  return (
    <div className="relative w-full h-full bg-black font-sans overflow-hidden select-none touch-none">
      
      {/* 3D Scene Layer - Memoized inside GameWorld.tsx, passes ref down */}
      {(gameState === GameState.PLAYING || gameState === GameState.PAUSED || gameState === GameState.GAME_OVER) && (
        <GameScene
            controlsRef={controlsRef}
            onUpdateHUD={setPlayerHUDState}
            onGameOver={gameOver}
            sensitivity={sensitivity}
        />
      )}

      {/* UI Layer - Reads/Writes to controlsRef directly */}
      {gameState === GameState.PLAYING && playerHUDState && (
          <UI
            gameActive={true}
            paused={false}
            playerState={playerHUDState}
            controlsRef={controlsRef}
            onPauseToggle={togglePause}
            sensitivity={sensitivity}
            onSensitivityChange={setSensitivity}
          />
      )}

      {gameState === GameState.PAUSED && playerHUDState && (
           <UI
            gameActive={true}
            paused={true}
            playerState={playerHUDState}
            controlsRef={controlsRef}
            onPauseToggle={togglePause}
            sensitivity={sensitivity}
            onSensitivityChange={setSensitivity}
          />
      )}

      {/* Menus */}
      {gameState === GameState.MENU && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[url('https://picsum.photos/1920/1080?grayscale&blur=2')] bg-cover">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="relative z-10 flex flex-col items-center gap-8 p-8 border border-cyan-500/30 rounded-2xl bg-black/60 shadow-[0_0_50px_rgba(34,211,238,0.2)] max-w-md text-center animate-in fade-in zoom-in duration-500">
            <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-cyan-300 to-blue-600 drop-shadow-[0_0_10px_rgba(34,211,238,0.8)] tracking-tighter italic transform -skew-x-12">
              NEON RAIDERS
            </h1>
            <h2 className="text-xl text-pink-500 font-bold tracking-[0.5em] mt-[-1rem]">FUTURE ZONE</h2>
            
            <p className="text-gray-300 text-sm font-mono">
              DEFEND NCC CITY FROM THE ALIEN FLEET
            </p>
            
            <ul className="text-xs text-gray-400 text-left space-y-2 bg-black/40 p-4 rounded border border-white/10 w-full">
                <li>• LEFT STICK: Move</li>
                <li>• RIGHT SCREEN: Look / Aim</li>
                <li>• TAP BUTTONS: Fire / Jump</li>
            </ul>

            <button
              onClick={startGame}
              className="group relative px-12 py-5 bg-cyan-600 text-white font-bold rounded-lg overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(6,182,212,0.5)]"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-100%] group-hover:animate-[shimmer_1s_infinite]" />
              <div className="flex items-center gap-3">
                 <Play className="fill-current w-6 h-6" />
                 <span className="tracking-widest text-lg">DEPLOY</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-blur z-50">
           <h1 className="text-6xl font-bold text-red-600 mb-4 animate-pulse">MISSION FAILED</h1>
           <div className="text-2xl text-white font-mono mb-8">
               SCORE: <span className="text-cyan-400">{playerHUDState?.score}</span>
           </div>
           <button
              onClick={() => window.location.reload()}
              className="px-8 py-4 bg-white/10 border border-white/20 hover:bg-white/20 rounded flex items-center gap-2 text-white transition-colors font-bold tracking-widest"
           >
              <RotateCcw size={20} />
              <span>RESTART MISSION</span>
           </button>
        </div>
      )}

    </div>
  );
};

export default App;
