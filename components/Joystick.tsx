
import React, { useRef, useState, useEffect } from 'react';
import { JoystickData } from '../types';

interface JoystickProps {
  onMove: (data: JoystickData) => void;
}

const Joystick: React.FC<JoystickProps> = ({ onMove }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const touchIdRef = useRef<number | null>(null);

  const radius = 50; // max distance

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleStart = (e: TouchEvent | MouseEvent) => {
      // Critical: Stop propagation so the background 'look' handler doesn't pick this up
      e.stopPropagation(); 
      e.preventDefault();
      
      setActive(true);
      if (e instanceof TouchEvent) {
        touchIdRef.current = e.changedTouches[0].identifier;
        updatePosition(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      } else {
        updatePosition(e.clientX, e.clientY);
      }
    };

    const handleMove = (e: TouchEvent | MouseEvent) => {
      if (!active) return;
      e.preventDefault();
      if (e instanceof TouchEvent) {
        const touch = Array.from(e.changedTouches).find(t => t.identifier === touchIdRef.current);
        if (touch) updatePosition(touch.clientX, touch.clientY);
      } else {
        updatePosition(e.clientX, e.clientY);
      }
    };

    const handleEnd = (e: TouchEvent | MouseEvent) => {
      if (e instanceof TouchEvent) {
         const touch = Array.from(e.changedTouches).find(t => t.identifier === touchIdRef.current);
         if (!touch) return;
      }
      e.preventDefault();
      setActive(false);
      touchIdRef.current = null;
      setPosition({ x: 0, y: 0 });
      onMove({ x: 0, y: 0, active: false });
    };

    const updatePosition = (clientX: number, clientY: number) => {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let dx = clientX - centerX;
      let dy = clientY - centerY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > radius) {
        const angle = Math.atan2(dy, dx);
        dx = Math.cos(angle) * radius;
        dy = Math.sin(angle) * radius;
      }

      // Update local visual state
      setPosition({ x: dx, y: dy });
      
      // Send normalized data to parent
      onMove({
        x: dx / radius,
        y: -dy / radius,
        active: true
      });
    };

    container.addEventListener('touchstart', handleStart, { passive: false });
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleEnd);
    container.addEventListener('mousedown', handleStart);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);

    return () => {
      container.removeEventListener('touchstart', handleStart);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
      container.removeEventListener('mousedown', handleStart);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
    };
  }, [active, onMove]);

  return (
    <div
      ref={containerRef}
      className="relative w-32 h-32 rounded-full border-2 border-white/20 bg-black/40 backdrop-blur-sm pointer-events-auto touch-none"
    >
      <div
        className="absolute w-12 h-12 bg-cyan-400 rounded-full shadow-[0_0_15px_rgba(34,211,238,0.8)]"
        style={{
          left: '50%',
          top: '50%',
          transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px))`,
          transition: active ? 'none' : 'transform 0.1s ease-out'
        }}
      />
    </div>
  );
};

export default Joystick;
