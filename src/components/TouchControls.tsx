import React, { useRef, useState } from 'react';
import { Hand, PackageMinus, Footprints, Crosshair, Send, Zap } from 'lucide-react';
import { ItemType } from '../game/types';

interface TouchControlsProps {
  onMove: (x: number, y: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onLookStick: (x: number, y: number) => void;
  onSprintToggle: () => void;
  onInteract: () => void;
  onShoot: () => void;
  onToggleTranquilizer: () => void;
  onCrouch: () => void;
  onDrop: () => void;
  onThrow: () => void;
  isCrouching: boolean;
  isSprinting: boolean;
  useLabel?: string;
  hasItem: boolean;
  throwableCount: number;
  heldThrowable: ItemType | null;
  hasTranquilizer: boolean;
  tranquilizerEquipped: boolean;
  dartAmmo: number;
  maxDartAmmo: number;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onMove,
  onLookDelta,
  onLookStick,
  onSprintToggle,
  onInteract,
  onShoot,
  onToggleTranquilizer,
  onCrouch,
  onDrop,
  onThrow,
  isCrouching,
  isSprinting,
  useLabel = 'Use',
  hasItem,
  throwableCount,
  heldThrowable,
  hasTranquilizer,
  tranquilizerEquipped,
  dartAmmo,
  maxDartAmmo,
}) => {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);
  const joyCenter = useRef({ x: 0, y: 0 });

  const [lookStickOffset, setLookStickOffset] = useState({ x: 0, y: 0 });
  const lookStickPointerId = useRef<number | null>(null);
  const lookStickCenter = useRef({ x: 0, y: 0 });

  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef({ x: 0, y: 0 });

  const maxRadius = 42;
  const maxLookRadius = 34;

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenter.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    let dx = clientX - joyCenter.current.x;
    let dy = clientY - joyCenter.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onMove(dx / maxRadius, -dy / maxRadius);
  };

  const handleLookStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    lookStickPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    lookStickCenter.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateLookStick(e.clientX, e.clientY);
  };

  const handleLookStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookStickPointerId.current !== e.pointerId) return;
    updateLookStick(e.clientX, e.clientY);
  };

  const handleLookStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookStickPointerId.current !== e.pointerId) return;
    lookStickPointerId.current = null;
    setLookStickOffset({ x: 0, y: 0 });
    onLookStick(0, 0);
  };

  const updateLookStick = (clientX: number, clientY: number) => {
    let dx = clientX - lookStickCenter.current.x;
    let dy = clientY - lookStickCenter.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxLookRadius) {
      dx = (dx / dist) * maxLookRadius;
      dy = (dy / dist) * maxLookRadius;
    }
    setLookStickOffset({ x: dx, y: dy });
    onLookStick(dx / maxLookRadius, -dy / maxLookRadius);
  };

  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    lookPointerId.current = e.pointerId;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lastLookPos.current.x;
    const dy = e.clientY - lastLookPos.current.y;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
    onLookDelta(dx, dy);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  return (
    <div className="fixed inset-0 z-15 pointer-events-none touch-none select-none">
      {/* Right-Half Touch-Drag Look Zone */}
      <div
        className="fixed top-16 right-0 bottom-0 left-[42%] pointer-events-auto touch-none"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
        aria-label="Look camera drag zone"
      />

      {/* Left Thumb Virtual Move Joystick + Sprint Toggle */}
      <div className="fixed bottom-6 left-5 flex items-end gap-3 pointer-events-auto">
        <div
          data-testid="touch-move-stick"
          className="w-28 h-28 rounded-full bg-[#0c1018]/55 border border-white/20 flex items-center justify-center touch-none"
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          aria-label="Movement virtual joystick"
        >
          <div
            className="w-12 h-12 rounded-full bg-[#e6dfd4]/40 border border-white/40 pointer-events-none"
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
          />
        </div>

        <button
          type="button"
          data-testid="touch-sprint-btn"
          onPointerDown={(e) => {
            e.stopPropagation();
            onSprintToggle();
          }}
          aria-label="Toggle sprint"
          className={`w-13 h-13 mb-1 rounded-full border flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
            isSprinting
              ? 'bg-[#b37b2d]/90 border-[#f2c879] text-white'
              : 'bg-[#0b0f17]/75 border-white/20 text-[#dfd7cc]'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Sprint</span>
        </button>
      </div>

      {/* Right Thumb Look Stick + Action Buttons */}
      <div className="fixed bottom-6 right-5 flex flex-col items-end gap-2.5 pointer-events-auto">
        {hasTranquilizer && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleTranquilizer();
              }}
              aria-label="Swap Tranquilizer Pistol"
              className={`px-3 h-10 rounded-full border text-[11px] font-medium ${
                tranquilizerEquipped
                  ? 'bg-[#10242c]/90 border-[#45d3e6] text-[#d6f9ff]'
                  : 'bg-[#0b0f17]/80 border-white/20 text-[#dfd7cc]'
              }`}
            >
              {tranquilizerEquipped ? 'Hands' : 'Tranq'}
            </button>

            {tranquilizerEquipped && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onShoot();
                }}
                aria-label="Fire Tranquilizer Pistol"
                className="w-14 h-14 rounded-full bg-[#134c57]/90 border border-[#5be3f5]/75 text-white flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold active:scale-95"
              >
                <Crosshair className="w-5 h-5" />
                <span>
                  {dartAmmo}/{maxDartAmmo}
                </span>
              </button>
            )}
          </div>
        )}

        <div className="flex items-end gap-3">
          {throwableCount > 0 && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onThrow();
              }}
              aria-label={`Throw distraction${heldThrowable ? ` (${heldThrowable.replace('_', ' ')})` : ''}`}
              className="w-14 h-14 rounded-full bg-[#2b2112]/85 border border-[#d6b372]/70 text-[#f5ebd7] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold active:scale-95"
            >
              <Send className="w-4 h-4" />
              <span>Throw ({throwableCount})</span>
            </button>
          )}

          {/* Right Virtual Look Thumbstick */}
          <div
            data-testid="touch-look-stick"
            className="w-22 h-22 rounded-full bg-[#0c1018]/55 border border-white/20 flex items-center justify-center touch-none relative"
            onPointerDown={handleLookStickDown}
            onPointerMove={handleLookStickMove}
            onPointerUp={handleLookStickUp}
            onPointerCancel={handleLookStickUp}
            aria-label="Look camera virtual thumbstick"
          >
            <span className="absolute top-1.5 text-[9px] uppercase tracking-wider text-white/45 pointer-events-none">
              Look
            </span>
            <div
              className="w-10 h-10 rounded-full bg-[#e6dfd4]/38 border border-white/40 pointer-events-none"
              style={{
                transform: `translate3d(${lookStickOffset.x}px, ${lookStickOffset.y}px, 0)`,
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onCrouch();
            }}
            aria-label="Toggle crouch"
            className={`w-14 h-14 rounded-full border flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              isCrouching
                ? 'bg-[#8f2622]/85 border-[#e2726d] text-white'
                : 'bg-[#0b0f17]/75 border-white/20 text-[#dfd7cc]'
            }`}
          >
            <Footprints className="w-5 h-5" />
            <span>Crouch</span>
          </button>

          <button
            type="button"
            disabled={!hasItem}
            onPointerDown={(e) => {
              e.stopPropagation();
              onDrop();
            }}
            aria-label="Drop held item"
            className={`w-14 h-14 rounded-full border flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              hasItem
                ? 'bg-[#0b0f17]/80 border-white/25 text-[#f2ece3]'
                : 'bg-[#0b0f17]/40 border-white/10 text-[#6e6a64] opacity-60'
            }`}
          >
            <PackageMinus className="w-5 h-5" />
            <span>Drop</span>
          </button>

          <button
            type="button"
            data-testid="touch-use-btn"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            aria-label={useLabel}
            className="w-14 h-14 rounded-full bg-[#8f2622]/85 border border-[#e2726d]/60 text-white flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold active:scale-95"
          >
            <Hand className="w-5 h-5" />
            <span>{useLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
