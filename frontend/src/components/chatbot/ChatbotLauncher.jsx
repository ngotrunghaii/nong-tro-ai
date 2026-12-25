import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import botAvatar from '../../assets/chatbot/nongtro-ai-assistant.webp';

const SIZE = 56;
const GAP = 12;
const LABEL_GAP = 6;
const DRAG_THRESHOLD = 8;
const STEP = 24;
const HINT_KEY = 'nong_tro_ai_chatbot_hint_seen';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function visibleBounds(label, hintHeight) {
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft || 0;
  const top = viewport?.offsetTop || 0;
  const right = left + (viewport?.width || window.innerWidth);
  const bottom = top + (viewport?.height || window.innerHeight);
  const styles = getComputedStyle(document.documentElement);
  const safe = edge => parseFloat(styles.getPropertyValue(`--safe-area-inset-${edge}`)) || 0;
  const header = document.querySelector('.farmer-layout header')?.getBoundingClientRect();
  const nav = document.querySelector('nav[aria-label="Thanh điều hướng dưới cùng"]')?.getBoundingClientRect();
  const headerBottom = header?.height && header.bottom > top && header.top < bottom ? header.bottom : top;
  const navTop = nav?.height && nav.top < bottom && nav.bottom > top ? nav.top : bottom;
  const safeLeft = left + safe('left');
  const safeRight = right - safe('right');
  const safeTop = Math.max(top + safe('top'), headerBottom);
  const safeBottom = Math.min(bottom - safe('bottom'), navTop);
  // Keep the entire labelled target visible, including in a narrow zoomed viewport.
  const stacked = safeRight - safeLeft < 44 + LABEL_GAP + label.width;
  const minWidth = stacked ? Math.max(44, label.width) : 44 + LABEL_GAP + label.width;
  const minHeight = stacked ? 44 + LABEL_GAP + label.height : Math.max(44, label.height);
  const gapX = Math.min(GAP, Math.max(0, (safeRight - safeLeft - minWidth) / 2));
  const gapY = Math.min(GAP, Math.max(0, (safeBottom - safeTop - minHeight) / 2));
  const minX = safeLeft + gapX;
  const minY = safeTop + gapY;
  const usableRight = safeRight - gapX;
  const usableBottom = safeBottom - gapY;
  const size = Math.max(0, Math.min(SIZE,
    usableRight - minX - (stacked ? 0 : label.width + LABEL_GAP),
    usableBottom - minY - (stacked ? label.height + LABEL_GAP : 0)));
  const width = stacked ? Math.max(size, label.width) : size + LABEL_GAP + label.width;
  const height = stacked ? size + LABEL_GAP + label.height : Math.max(size, label.height);
  return {
    minX, minY, maxX: usableRight - width, maxY: usableBottom - height,
    size, width, height, stacked, usableRight, usableBottom, hintHeight,
    hintWidth: Math.min(264, usableRight - minX),
    available: size >= 44 && width <= usableRight - minX && height <= usableBottom - minY,
  };
}

const nearestSide = (x, bounds) => Math.abs(x - bounds.minX) < Math.abs(x - bounds.maxX) ? 'left' : 'right';

export default function ChatbotLauncher({ ref, isChatOpen, onOpen }) {
  const { pathname } = useLocation();
  const buttonRef = useRef(null);
  const labelRef = useRef(null);
  const hintRef = useRef(null);
  const labelMetrics = useRef({ width: 56, height: 32 });
  const hintHeight = useRef(44);
  const boundsRef = useRef(null);
  const positionRef = useRef(null);
  const preferredRef = useRef({ side: 'right', y: null });
  const gestureRef = useRef(null);
  const suppressClickRef = useRef(false);
  const [position, setPosition] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [showHint, setShowHint] = useState(() => {
    try { return localStorage.getItem(HINT_KEY) !== '1'; }
    catch { return true; }
  });

  const dismissHint = () => {
    setShowHint(false);
    try { localStorage.setItem(HINT_KEY, '1'); }
    catch { /* The hint remains dismissible when browser storage is unavailable. */ }
  };

  const place = useCallback(next => {
    positionRef.current = next;
    setPosition(next);
  }, []);

  const release = useCallback(pointerId => {
    const button = buttonRef.current;
    if (button?.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
  }, []);

  const measure = useCallback(() => {
    const label = labelRef.current?.getBoundingClientRect();
    if (label?.width && label.height) labelMetrics.current = { width: label.width, height: label.height };
    const hint = hintRef.current?.getBoundingClientRect();
    if (hint?.height) hintHeight.current = hint.height;
    const bounds = visibleBounds(labelMetrics.current, hintHeight.current);
    boundsRef.current = bounds;
    const gesture = gestureRef.current;
    if (gesture) {
      gestureRef.current = null;
      suppressClickRef.current = true;
      if (gesture.moved && positionRef.current) {
        preferredRef.current = { side: nearestSide(positionRef.current.x, bounds), y: positionRef.current.y };
      }
      release(gesture.pointerId);
    }
    const preferred = preferredRef.current;
    place({ ...bounds, side: preferred.side, x: preferred.side === 'left' ? bounds.minX : bounds.maxX, y: clamp(preferred.y ?? bounds.maxY, bounds.minY, bounds.maxY) });
    setDragging(false);
  }, [place, release]);

  useEffect(() => {
    let frame;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    schedule();
    const viewport = window.visualViewport;
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    const observer = new ResizeObserver(schedule);
    for (const element of document.querySelectorAll('.farmer-layout header, .farmer-content, nav[aria-label="Thanh điều hướng dưới cùng"]')) observer.observe(element);
    if (labelRef.current) observer.observe(labelRef.current);
    if (hintRef.current) observer.observe(hintRef.current);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
    };
  }, [pathname, measure]);

  const move = useCallback(direction => {
    const bounds = boundsRef.current;
    const current = positionRef.current;
    if (!bounds || !current) return;
    const side = ['left', 'right'].includes(direction) ? direction : direction === 'reset' ? 'right' : current.side;
    let y = current.y;
    if (direction === 'up') y -= STEP;
    if (direction === 'down') y += STEP;
    if (direction === 'top') y = bounds.minY;
    if (direction === 'bottom' || direction === 'reset') y = bounds.maxY;
    y = clamp(y, bounds.minY, bounds.maxY);
    preferredRef.current = { side, y: direction === 'reset' ? null : y };
    place({ ...current, side, x: side === 'left' ? bounds.minX : bounds.maxX, y });
    setAnnouncement(`Đã đổi vị trí nút trợ lý ở mép ${side === 'left' ? 'trái' : 'phải'}.`);
  }, [place]);

  const consumePointerClick = useCallback(event => {
    if (!suppressClickRef.current || event.detail === 0) return false;
    suppressClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
    return true;
  }, []);

  useImperativeHandle(ref, () => ({
    move,
    consumePointerClick,
    startPointerGesture() { suppressClickRef.current = false; },
  }), [move, consumePointerClick]);

  const openChat = () => {
    dismissHint();
    buttonRef.current?.focus({ preventScroll: true });
    onOpen();
  };

  const handlePointerDown = event => {
    if (!event.isPrimary || event.button !== 0 || !positionRef.current) return;
    suppressClickRef.current = false;
    gestureRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, origin: positionRef.current, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = event => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (!gesture.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      dismissHint();
    }
    gesture.moved = true;
    suppressClickRef.current = true;
    setDragging(true);
    const bounds = boundsRef.current;
    place({ ...positionRef.current, x: clamp(gesture.origin.x + dx, bounds.minX, bounds.maxX), y: clamp(gesture.origin.y + dy, bounds.minY, bounds.maxY) });
  };

  const finishGesture = (event, cancelled = false) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    gestureRef.current = null;
    release(event.pointerId);
    if (gesture.moved || cancelled) {
      suppressClickRef.current = true;
      const bounds = boundsRef.current;
      const current = positionRef.current;
      const side = nearestSide(current.x, bounds);
      preferredRef.current = { side, y: current.y };
      place({ ...current, side, x: side === 'left' ? bounds.minX : bounds.maxX });
      setAnnouncement(`Nút trợ lý đã bám mép ${side === 'left' ? 'trái' : 'phải'}.`);
    } else {
      // Some touch browsers omit the compatibility click after a drag.
      // Activate a tap here and consume any following pointer-generated click.
      suppressClickRef.current = true;
      openChat();
    }
    setDragging(false);
  };

  const handleClick = event => {
    // Keyboard activation has detail=0 and must work even after a cancelled drag.
    if (consumePointerClick(event)) return;
    openChat();
  };

  const handleKeyDown = event => {
    const direction = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Home: 'top', End: 'bottom' }[event.key];
    if (!direction) return;
    event.preventDefault();
    move(direction);
  };

  // Using the page is the sign that the hint is no longer needed. A click, not a pointerdown: hiding the hint changes the page padding.
  useEffect(() => {
    if (!showHint) return;
    const handlePageClick = event => { if (event.target.closest?.('#main-content')) dismissHint(); };
    document.addEventListener('click', handlePageClick);
    return () => document.removeEventListener('click', handlePageClick);
  }, [showHint]);

  const hintAbove = position && position.y - GAP - position.hintHeight >= position.minY;
  const hintBelow = position && position.y + position.height + GAP + position.hintHeight <= position.usableBottom;
  const hintX = position ? clamp(position.side === 'left' ? position.x : position.x + position.width - position.hintWidth, position.minX, position.usableRight - position.hintWidth) - position.x : 0;

  return (
    <>
      <div className="fixed z-40"
        hidden={isChatOpen || position?.available === false}
        style={{ left: position?.x ?? 0, top: position?.y ?? 0, visibility: position ? 'visible' : 'hidden', display: isChatOpen || position?.available === false ? 'none' : undefined }}>
      <button ref={buttonRef} type="button" data-chatbot-launcher data-dragging={dragging}
        onClick={handleClick} onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown} onPointerMove={handlePointerMove}
        onPointerUp={event => finishGesture(event)} onPointerCancel={event => finishGesture(event, true)}
        onLostPointerCapture={event => finishGesture(event, true)}
        onContextMenu={event => event.preventDefault()}
        aria-label="Hỏi AI · Mở trợ lý AI" aria-haspopup="dialog" aria-controls="assistant-dialog"
        aria-describedby={showHint && (hintAbove || hintBelow) ? 'chatbot-position-help chatbot-first-hint' : 'chatbot-position-help'} aria-expanded={isChatOpen}
        title="Hỏi AI · Kéo hoặc dùng phím mũi tên để di chuyển"
        className="flex items-center justify-center rounded-full touch-none select-none"
        style={{ width: position?.width, height: position?.height, gap: LABEL_GAP, flexDirection: position?.stacked ? 'column-reverse' : position?.side === 'left' ? 'row' : 'row-reverse', cursor: dragging ? 'grabbing' : 'grab' }}>
        <span className="shrink-0 overflow-hidden rounded-full border-2 border-white bg-emerald-600 shadow-lg pointer-events-none" style={{ width: position?.size ?? SIZE, height: position?.size ?? SIZE }}>
          <img src={botAvatar} alt="" draggable={false} className="h-full w-full rounded-full object-cover" />
        </span>
        <span ref={labelRef} className="shrink-0 whitespace-nowrap rounded-full border border-emerald-700 bg-white px-2.5 py-1.5 text-[13px] font-semibold leading-5 text-emerald-800 shadow-sm pointer-events-none">Hỏi AI</span>
      </button>
      <div ref={hintRef} role="note" aria-hidden={!showHint || !(hintAbove || hintBelow)} className="pointer-events-none absolute flex items-center rounded-xl border border-emerald-700 bg-white pl-3 text-xs leading-5 text-emerald-900 shadow-md"
        style={{ width: position?.hintWidth ?? 264, left: hintX, top: hintAbove ? -GAP - position.hintHeight : (position?.height ?? SIZE) + GAP, visibility: !showHint || !position || !(hintAbove || hintBelow) ? 'hidden' : undefined }}>
        <span id="chatbot-first-hint" className="min-w-0 flex-1">Chạm để hỏi · Kéo để di chuyển</span>
        <button type="button" aria-label="Đóng hướng dẫn trợ lý AI" onClick={() => { dismissHint(); buttonRef.current?.focus({ preventScroll: true }); }} className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl hover:bg-emerald-50"><span aria-hidden="true">×</span></button>
      </div>
      </div>
      <p id="chatbot-position-help" className="sr-only">Nhấn Enter hoặc Space để mở trò chuyện. Dùng phím mũi tên để đổi vị trí nút, Home hoặc End để chuyển lên đầu hoặc xuống cuối. Có thể đổi vị trí trong mục Vị trí nút trợ lý của cửa sổ chat.</p>
      <p role="status" className="sr-only">{announcement}</p>
    </>
  );
}
