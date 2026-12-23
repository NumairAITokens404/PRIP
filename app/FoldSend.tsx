'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import './FoldSend.css';
const ease = [0.22, 1, 0.36, 1] as const;
// The analysis pulse folds into a small signal before it takes off.
const folds = [
  'M2 17 L8 17 L12 8 L17 25 L22 13 L25 17 L30 17',
  'M4 20 L9 20 L13 11 L17 22 L22 13 L25 16 L29 12',
  'M4 23 L10 20 L14 15 L17 18 L22 12 L25 13 L29 6'
];

type FoldSendProps = {
  onAction: () => void | Promise<void>;
  onError: (error: unknown) => void;
  label: string;
  pendingLabel: string;
  successLabel: string;
  failureLabel?: string;
  disabled?: boolean;
  secondary?: boolean;
  width?: number;
};

export default function FoldSend({
  onAction,
  onError,
  label,
  pendingLabel,
  successLabel,
  failureLabel = 'Action failed',
  disabled = false,
  secondary = false,
  width = 196
}: FoldSendProps) {
  const background = secondary ? '#302425' : '#ffac90';
  const color = secondary ? '#fff1eb' : '#2b1510';
  const successColor = secondary ? '#9fe0c1' : '#174a36';
  const errorColor = secondary ? '#ffa79e' : '#8b251f';
  const height = 42;
  const radius = 9;
  const resetDelay = 1700;
  const retryLabel = 'Try again';
  const reduce = useReducedMotion();
  const [stage, setStage] = useState('ready');
  const lock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const version = useRef(0);
  useEffect(
    () => () => {
      version.current++;
      clearTimeout(timer.current);
    },
    []
  );
  const pending = stage === 'fold' || stage === 'wait' || stage === 'fly';
  const done = stage === 'done',
    failed = stage === 'error',
    flying = stage === 'fly';
  const text = done ? successLabel : failed ? retryLabel : pending ? pendingLabel : label;
  const fold = reduce ? 0 : 360;
  const flight = reduce ? 0 : 420;
  const performAction = () => {
    if (disabled || lock.current) return;
    lock.current = true;
    const token = ++version.current;
    const active = () => token === version.current;
    const later = (ms: number, fn: () => void) => {
      timer.current = setTimeout(() => {
        if (active()) fn();
      }, ms);
    };
    const finish = () => {
      setStage('done');
      later(Math.max(0, resetDelay), () => {
        setStage('ready');
        lock.current = false;
      });
    };
    let folded = false;
    let result = 'pending';
    let error: unknown;
    const settle = () => {
      if (!active() || !folded) return;
      if (result === 'pending') {
        setStage('wait');
        return;
      }
      if (result === 'failed') {
        lock.current = false;
        setStage('error');
        onError(error);
        return;
      }
      if (!flight) {
        finish();
        return;
      }
      setStage('fly');
      later(flight, finish);
    };
    setStage('fold');
    later(fold, () => {
      folded = true;
      settle();
    });
    Promise.resolve()
      .then(() => {
        if (active()) return onAction();
      })
      .then(
        () => {
          result = 'succeeded';
          settle();
        },
        reason => {
          error = reason;
          result = 'failed';
          settle();
        }
      );
  };
  const glyph = Math.round(height * 0.46);
  const weight = reduce ? 0 : Math.min(fold / 1000, 0.32);
  const collapseDelay = pending ? weight * 0.22 : 0;
  const waiting = stage === 'wait' && !reduce;
  const compact = !reduce && (stage === 'fold' || flying);
  const travel = Math.min(width * 0.78, height * 2.35);
  return (
    <>
      <motion.button
        type="button"
        className="fold-send"
        data-state={stage}
        disabled={disabled && !pending && !done}
        aria-label={failed ? `${failureLabel}. ${retryLabel}` : text}
        aria-disabled={disabled || pending || done}
        aria-busy={pending}
        onClick={performAction}
        style={{
          color,
          width,
          height,
          borderRadius: Math.min(height / 2, radius),
          fontSize: Math.min(18, Math.max(13, height * 0.295)),
          cursor: pending ? 'progress' : done ? 'default' : disabled ? 'not-allowed' : 'pointer',
          opacity: disabled && !pending && !done ? 0.5 : 1
        }}
        initial={false}
        whileTap={disabled || pending || done || reduce ? undefined : { scale: 0.965 }}
        transition={{ scale: { type: 'spring', stiffness: 520, damping: 27 } }}
      >
        <motion.span
          aria-hidden="true"
          className="fold-send__surface"
          style={{ background }}
          initial={false}
          animate={{
            width: compact ? height + 12 : width,
            borderRadius: pending ? Math.min(height / 2, radius + 4) : Math.min(height / 2, radius)
          }}
          transition={{ duration: weight, ease, delay: collapseDelay }}
        />
        <span className="fold-send__row" aria-hidden="true">
          <span className="fold-send__tile" style={{ width: glyph, height: glyph }}>
            {failed || done ? (
              <motion.svg
                key="status"
                className="fold-send__glyph"
                viewBox="0 0 32 32"
                fill="none"
                stroke={failed ? errorColor : successColor}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.6"
                initial={reduce ? false : { scale: 0.65, rotate: failed ? -120 : -10, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ duration: weight, ease }}
              >
                {failed ? (
                  <path d="M5 11 A12 12 0 1 1 5 21 M5 4 V12 H13" />
                ) : (
                  <motion.path
                    d="M5.5 16 L12.5 23 L26.5 9"
                    initial={reduce ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: weight, ease }}
                  />
                )}
              </motion.svg>
            ) : (
              <>
                {flying && !reduce && (
                  <svg
                    aria-hidden="true"
                    className="fold-send__trail"
                    viewBox="0 0 32 32"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                  >
                    {[0, 1].map(i => (
                      <motion.path
                        key={i}
                        d={i ? 'M2 23 Q45 22 103 -42' : 'M-6 17 Q55 14 148 -114'}
                        initial={{ pathLength: 0, pathOffset: 0, opacity: 0 }}
                        animate={{
                          pathLength: [0, 0.16, 0.28, 0],
                          pathOffset: [0, 0, 0.24, 0.98],
                          opacity: [0, 0.5, 0.36, 0]
                        }}
                        transition={{ duration: flight / 1000, times: [0, 0.4, 0.7, 1], ease: 'easeIn' }}
                        strokeWidth={i ? 1.5 : 2}
                      />
                    ))}
                  </svg>
                )}
                <motion.span
                  key="signal"
                  className="fold-send__signal"
                  initial={reduce ? false : { scale: 0.86, opacity: 0 }}
                  animate={
                    flying && !reduce
                      ? {
                          x: [0, -6, travel * 0.15, travel * 0.57, travel],
                          y: [0, 2, -height * 0.1, -height * 0.76, -height * 2.2],
                          rotate: [0, 6, -6, -23, -43],
                          rotateX: [0, 23, 4, -24, -55],
                          scale: [1, 0.94, 1.1, 0.94, 0.55],
                          opacity: [1, 1, 1, 0.92, 0]
                        }
                      : waiting
                        ? { y: [0, -2, 0], rotate: [0, -4, 0] }
                        : { scale: 1, opacity: 1, x: 0, y: 0, rotate: 0, rotateX: 0 }
                  }
                  transition={
                    flying
                      ? { duration: flight / 1000, times: [0, 0.18, 0.46, 0.74, 1], ease: 'easeIn' }
                      : waiting
                        ? { duration: 1.15, ease: 'easeInOut', repeat: Infinity }
                        : { duration: reduce ? 0 : 0.18 }
                  }
                >
                  <motion.svg
                    className="fold-send__glyph"
                    viewBox="0 0 32 32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={false}
                    animate={
                      stage === 'fold' && !reduce
                        ? { scale: [1, 0.86, 1], rotate: [0, -16, 0], rotateX: [0, 58, -10, 0], rotateY: [0, 20, 0] }
                        : { scale: 1, rotate: 0, rotateX: 0, rotateY: 0 }
                    }
                    transition={{ duration: fold / 1000, ease: 'easeInOut' }}
                  >
                    <motion.path
                      initial={false}
                      animate={{ d: stage === 'fold' && !reduce ? folds : pending ? folds[2] : folds[0] }}
                      transition={{ duration: stage === 'fold' ? fold / 1000 : 0, ease: 'easeInOut' }}
                    />
                  </motion.svg>
                </motion.span>
              </>
            )}
          </span>
          <motion.span
            className="fold-send__label"
            initial={false}
            animate={{
              width: compact ? 0 : 'auto',
              opacity: compact ? 0 : 1,
              x: compact ? -6 : 0,
              filter: compact ? 'blur(3px)' : 'blur(0px)'
            }}
            transition={{
              duration: weight,
              ease,
              width: { duration: weight, ease, delay: collapseDelay },
              opacity: { duration: weight * (pending ? 0.22 : 0.58), delay: pending ? 0 : weight * 0.35 }
            }}
          >
            <motion.span
              className="fold-send__text"
              style={{ width: 'max-content', maxWidth: Math.max(0, width - glyph - 24) }}
              key={text}
              initial={reduce || pending ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: weight * 0.8, ease }}
            >
              {text}
            </motion.span>
          </motion.span>
        </span>
      </motion.button>
      <span className="fold-send__sr" role="status">
        {pending ? pendingLabel : done ? successLabel : failed ? failureLabel : ''}
      </span>
    </>
  );
}
