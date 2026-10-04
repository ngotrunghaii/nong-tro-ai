import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { daysInMonth, formatDateInput, parseDateInput, toDateOnly, todayDateOnly } from '../../utils/dateInput';

export default function DateInput({ value = '', onChange, id, name, required = false, min, max, disabled, className, onBlur, ...props }) {
  const generatedId = useId();
  const inputId = id || `date-${generatedId}`;
  const [text, setText] = useState(() => formatDateInput(value));
  const emitted = useRef(value);
  const inputRef = useRef(null);
  const anchorRef = useRef(null);
  const panelRef = useRef(null);
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const [position, setPosition] = useState({ top: 8, left: 8, width: 344, maxHeight: 500 });
  const [month, setMonth] = useState(() => (toDateOnly(value) || todayDateOnly()).slice(0, 7));
  const parsed = parseDateInput(text, { required, min, max });

  useEffect(() => {
    if (value !== emitted.current) {
      emitted.current = value;
      setText(formatDateInput(value));
      setTouched(false);
    }
  }, [value]);

  useLayoutEffect(() => {
    inputRef.current?.setCustomValidity(parsed.error || '');
  }, [parsed.error]);

  const publish = (next) => {
    setText(next);
    setTouched(true);
    const result = parseDateInput(next, { required, min, max });
    // Preserve invalid text for correction; native validation blocks submitting it.
    const nextValue = result.error ? next : result.value;
    emitted.current = nextValue;
    onChange?.({ target: { value: nextValue, id: inputId, name }, currentTarget: { value: nextValue, id: inputId, name } });
  };

  const close = () => { setOpen(false); triggerRef.current?.focus(); };
  const select = (iso) => { publish(formatDateInput(iso)); close(); };
  const moveMonth = (offset) => {
    const [year, current] = month.split('-').map(Number);
    const total = year * 12 + current - 1 + offset;
    const nextYear = Math.floor(total / 12);
    if (nextYear >= 1 && nextYear <= 9999) setMonth(`${String(nextYear).padStart(4, '0')}-${String(total % 12 + 1).padStart(2, '0')}`);
  };

  useLayoutEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const viewport = window.visualViewport;
      const width = viewport?.width || window.innerWidth;
      const height = viewport?.height || window.innerHeight;
      const offsetLeft = viewport?.offsetLeft || 0;
      const offsetTop = viewport?.offsetTop || 0;
      const anchor = anchorRef.current.getBoundingClientRect();
      const panelWidth = Math.min(344, width - 16);
      const panelHeight = Math.min(panelRef.current?.scrollHeight || 450, height - 16);
      const below = anchor.bottom + 6;
      const top = below + panelHeight <= offsetTop + height - 8 ? below : Math.max(offsetTop + 8, anchor.top - panelHeight - 6);
      setPosition({ top, left: Math.max(offsetLeft + 8, Math.min(anchor.left, offsetLeft + width - panelWidth - 8)), width: panelWidth, maxHeight: height - 16 });
    };
    updatePosition();
    const outside = (event) => { if (!anchorRef.current?.contains(event.target) && !panelRef.current?.contains(event.target)) setOpen(false); };
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    window.visualViewport?.addEventListener('resize', updatePosition);
    document.addEventListener('pointerdown', outside);
    panelRef.current?.querySelector('[data-calendar-day][tabindex="0"]')?.focus();
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      window.visualViewport?.removeEventListener('resize', updatePosition);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open, month]);

  const [year, monthNumber] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  first.setUTCFullYear(year);
  const blanks = (first.getUTCDay() + 6) % 7;
  const dayISO = (day) => `${month}-${String(day).padStart(2, '0')}`;
  const dayDisabled = (iso) => (min && iso < min) || (max && iso > max);
  const selectedDay = parsed.value?.slice(0, 7) === month && !dayDisabled(parsed.value)
    ? Number(parsed.value.slice(8, 10))
    : Array.from({ length: daysInMonth(year, monthNumber) }, (_, index) => index + 1).find(day => !dayDisabled(dayISO(day)));
  const keyboard = (event) => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
    if (event.key === 'Tab') {
      const controls = [...panelRef.current.querySelectorAll('button:not(:disabled):not([tabindex="-1"]), select')];
      let index = controls.indexOf(document.activeElement);
      if (index < 0) index = controls.findIndex(control => control.hasAttribute('data-calendar-day'));
      event.preventDefault();
      controls[(index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length]?.focus();
    }
    const day = Number(event.target.dataset.calendarDay);
    if (!day) return;
    const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (offset) {
      event.preventDefault();
      panelRef.current.querySelector(`[data-calendar-day="${day + offset}"]:not(:disabled)`)?.focus();
    }
    if (event.key === 'PageUp' || event.key === 'PageDown') { event.preventDefault(); moveMonth(event.key === 'PageUp' ? -1 : 1); }
  };

  return (
    <div ref={anchorRef} className="relative min-w-0 w-full">
      <div className="relative">
        <input {...props} ref={inputRef} id={inputId} name={name} data-date-input type="text" inputMode="text" autoComplete="off"
          placeholder="dd/MM/yyyy" value={text} required={required} disabled={disabled} className={className}
          style={{ ...props.style, paddingRight: '2.75rem', minWidth: 0, width: '100%' }}
          onChange={(event) => publish(event.target.value)} onInvalid={() => setTouched(true)}
          onBlur={(event) => { setTouched(true); onBlur?.(event); }}
          aria-invalid={Boolean(touched && parsed.error)} aria-describedby={touched && parsed.error ? `${inputId}-error` : props['aria-describedby']}
          onKeyDown={(event) => { if (event.altKey && event.key === 'ArrowDown') { event.preventDefault(); setMonth((toDateOnly(value) || todayDateOnly()).slice(0, 7)); setOpen(true); } }} />
        <button ref={triggerRef} type="button" disabled={disabled} aria-label="Chọn ngày" aria-haspopup="dialog" aria-expanded={open}
          onClick={() => { setMonth((toDateOnly(value) || todayDateOnly()).slice(0, 7)); setOpen(!open); }}
          className="absolute right-0 top-0 h-full w-11 flex items-center justify-center text-slate-500 rounded-r-xl hover:bg-slate-100 disabled:opacity-50">
          <CalendarDays size={18} />
        </button>
      </div>
      {touched && parsed.error && <p id={`${inputId}-error`} role="alert" className="text-xs text-red-500 mt-1">{parsed.error}</p>}
      {open && !disabled && createPortal(
        <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Lịch chọn ngày" onKeyDown={keyboard}
          className="fixed bg-white border border-slate-200 rounded-2xl shadow-2xl p-3 overflow-y-auto" style={{ ...position, zIndex: 10000 }}>
          <div className="flex items-center justify-between gap-1 mb-2">
            <button type="button" aria-label="Tháng trước" onClick={() => moveMonth(-1)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-slate-100"><ChevronLeft size={18} /></button>
            <select aria-label="Tháng" value={monthNumber} onChange={(event) => setMonth(`${String(year).padStart(4, '0')}-${String(event.target.value).padStart(2, '0')}`)} className="min-w-0 h-11 bg-white text-sm">
              {Array.from({ length: 12 }, (_, index) => <option key={index} value={index + 1}>Tháng {index + 1}</option>)}
            </select>
            <select aria-label="Năm" value={year} onChange={(event) => setMonth(`${String(event.target.value).padStart(4, '0')}-${String(monthNumber).padStart(2, '0')}`)} className="min-w-0 h-11 bg-white text-sm">
              {Array.from({ length: Math.min(9999, year + 100) - Math.max(1, year - 100) + 1 }, (_, index) => Math.max(1, year - 100) + index).map(option => <option key={option} value={option}>{option}</option>)}
            </select>
            <button type="button" aria-label="Tháng sau" onClick={() => moveMonth(1)} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-slate-100"><ChevronRight size={18} /></button>
            <button type="button" aria-label="Đóng lịch" onClick={close} className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-slate-100"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs text-slate-500" aria-hidden="true">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(day => <span key={day}>{day}</span>)}</div>
          <div className="grid grid-cols-7 mt-1">
            {Array.from({ length: blanks }, (_, index) => <span key={`blank-${index}`} />)}
            {Array.from({ length: daysInMonth(year, monthNumber) }, (_, index) => {
              const day = index + 1, iso = dayISO(day);
              return <button key={day} type="button" data-calendar-day={day} aria-label={formatDateInput(iso)} aria-pressed={parsed.value === iso}
                tabIndex={day === selectedDay ? 0 : -1} disabled={dayDisabled(iso)} onClick={() => select(iso)}
                className={`h-11 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 disabled:opacity-30 ${parsed.value === iso ? 'bg-emerald-600 text-white' : 'hover:bg-emerald-50'}`}>{day}</button>;
            })}
          </div>
          {!required && <button type="button" onClick={() => { publish(''); close(); }} className="w-full h-11 mt-2 text-sm text-slate-600 rounded-lg hover:bg-slate-100">Xóa ngày</button>}
        </div>, document.body)}
    </div>
  );
}
