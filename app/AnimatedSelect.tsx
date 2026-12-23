'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import AnimatedList from './AnimatedList';

type Choice = string | number;
type Option<Value extends Choice> = { value: Value; label: string };
type Position = { left: number; top: number; width: number; maxHeight: number; above: boolean };

export default function AnimatedSelect<Value extends Choice>({
  label, value, options, onChange
}: {
  label: string;
  value: Value;
  options: readonly Option<Value>[];
  onChange: (value: Value) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<Position>();
  const chosen = options.findIndex(option => option.value === value);

  function close(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (!open) return;

    function place(event?: Event) {
      if (event?.target instanceof Node && popup.current?.contains(event.target)) return;
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
        setOpen(false);
        return;
      }
      const margin = 8;
      const width = Math.min(Math.max(156, rect.width), window.innerWidth - 2 * margin);
      const below = window.innerHeight - rect.bottom - 2 * margin;
      const above = rect.top - 2 * margin;
      const preferredHeight = Math.min(228, options.length * 42 + 20);
      const opensAbove = below < preferredHeight && above > below;
      setPosition({
        left: Math.min(Math.max(margin, rect.left), window.innerWidth - width - margin),
        top: opensAbove ? rect.top - margin : rect.bottom + margin,
        width,
        maxHeight: Math.min(preferredHeight, Math.max(32, (opensAbove ? above : below) - 12)),
        above: opensAbove
      });
    }

    function dismiss(event: PointerEvent | FocusEvent) {
      const target = event.target;
      if (target instanceof Node && !trigger.current?.contains(target) && !popup.current?.contains(target)) {
        setOpen(false);
      }
    }

    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open, options.length]);

  const ready = open && Boolean(position);
  useLayoutEffect(() => {
    if (ready) popup.current?.querySelector<HTMLElement>('[role="listbox"]')?.focus({ preventScroll: true });
  }, [ready]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="animated-select"
        aria-label={`${label}: ${options[chosen]?.label ?? value}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={ready ? id : undefined}
        onClick={() => open ? close(true) : setOpen(true)}
        onKeyDown={event => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>{options[chosen]?.label ?? value}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && position && createPortal(
        <div
          ref={popup}
          className="animated-select-popup"
          style={{
            left: position.left,
            top: position.top,
            width: position.width,
            transform: position.above ? 'translateY(-100%)' : undefined
          }}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.preventDefault();
              close(true);
            } else if (event.key === 'Tab') {
              close(true);
            }
          }}
        >
          <AnimatedList
            label={label}
            listId={id}
            items={options.map(option => ({ id: String(option.value), title: option.label }))}
            initialSelectedIndex={chosen < 0 ? 0 : chosen}
            chosenIndex={chosen}
            onItemSelect={(_, index) => {
              onChange(options[index].value);
              close(true);
            }}
            renderItem={(item, index) => <>
              <span className="animated-list__title">{item.title}</span>
              {index === chosen && <Check size={15} aria-hidden="true" />}
            </>}
            animation="pop"
            theme="dark"
            accentColor="#ffac90"
            width="100%"
            maxHeight={position.maxHeight}
            gap={3}
            radius={7}
            showGradients={false}
            selectOnHover={false}
            style={{
              '--al-frame': '#211718f5',
              '--al-tile': 'transparent',
              '--al-tile-shadow': 'none',
              '--al-tile-edge': 'transparent',
              '--al-tile-highlight': 'transparent'
            }}
          />
        </div>,
        document.body
      )}
    </>
  );
}
