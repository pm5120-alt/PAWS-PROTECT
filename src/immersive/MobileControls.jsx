import { useRef, useState } from 'react';

function resetInput(input) {
  if (!input?.current) return;
  input.current.x = 0;
  input.current.z = 0;
  input.current.sprint = false;
}

export default function MobileControls({ input }) {
  const stick = useRef(null);
  const activePointer = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const moveStick = (event) => {
    if (activePointer.current !== event.pointerId || !stick.current) return;
    const rect = stick.current.getBoundingClientRect();
    const max = Math.max(1, Math.min(rect.width, rect.height) * 0.34);
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    const scale = distance > max ? max / distance : 1;
    const x = dx * scale;
    const y = dy * scale;

    if (input?.current) {
      input.current.x = x / max;
      input.current.z = y / max;
    }
    setOffset({ x, y });
  };

  const startStick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    activePointer.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    moveStick(event);
  };

  const stopStick = (event) => {
    if (activePointer.current !== event.pointerId) return;
    activePointer.current = null;
    resetInput(input);
    setOffset({ x: 0, y: 0 });
  };

  const startSprint = (event) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    if (input?.current) input.current.sprint = true;
  };

  const stopSprint = () => {
    if (input?.current) input.current.sprint = false;
  };

  return (
    <div className="mobile-controls" aria-label="Touch game controls">
      <div className="mobile-hint">LEFT STICK · MOVE&nbsp;&nbsp; DRAG WORLD · LOOK</div>
      <div
        ref={stick}
        className="mobile-stick"
        role="application"
        aria-label="Virtual movement joystick"
        onPointerDown={startStick}
        onPointerMove={moveStick}
        onPointerUp={stopStick}
        onPointerCancel={stopStick}
        onLostPointerCapture={stopStick}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span className="mobile-stick-label">MOVE</span>
        <span
          className="mobile-stick-knob"
          style={{ transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))` }}
        />
      </div>
      <button
        type="button"
        className="mobile-sprint"
        onPointerDown={startSprint}
        onPointerUp={stopSprint}
        onPointerCancel={stopSprint}
        onLostPointerCapture={stopSprint}
        onContextMenu={(event) => event.preventDefault()}
        aria-label="Hold to sprint"
      >
        HOLD TO SPRINT
      </button>
    </div>
  );
}
