import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SLIME_PERSONALITIES } from '../data/personalities';
import { SlimeCanvas } from './SlimeCanvas';

interface LoadingIntroProps {
  onComplete: () => void;
}

export function LoadingIntro({ onComplete }: LoadingIntroProps) {
  const [step, setStep] = useState(0);
  const [dropProgress, setDropProgress] = useState(0);
  const [progressPct, setProgressPct] = useState(10);

  useEffect(() => {
    const dropTimer = setTimeout(() => setDropProgress(1), 120);
    const t1 = setTimeout(() => {
      setStep(1);
      setProgressPct(38);
    }, 800);
    const t2 = setTimeout(() => {
      setStep(2);
      setProgressPct(65);
    }, 1450);
    const t3 = setTimeout(() => {
      setStep(3);
      setProgressPct(90);
    }, 2100);
    const t4 = setTimeout(() => setProgressPct(100), 2600);
    const doneTimer = setTimeout(onComplete, 2950);

    return () => {
      clearTimeout(dropTimer);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const activePersonality = SLIME_PERSONALITIES[step] ?? SLIME_PERSONALITIES[0];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: activePersonality.bgGradient,
          transition: 'background 0.6s ease',
          padding: 24,
        }}
      >
        <div style={{ width: 'min(350px, 85vw)', height: 'min(310px, 44vh)' }}>
          <SlimeCanvas
            personality={activePersonality}
            introDropProgress={dropProgress}
            className="intro-slime-box"
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          style={{ width: 'min(260px, 80vw)', textAlign: 'center', marginTop: 8 }}
        >
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: activePersonality.accent,
              marginBottom: 10,
            }}
          >
            {activePersonality.label}
          </div>

          <div
            style={{
              height: 4,
              borderRadius: 999,
              background: 'rgba(0, 0, 0, 0.08)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${progressPct}%`,
                borderRadius: 999,
                background: activePersonality.accent,
                transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1), background 0.45s ease',
              }}
            />
          </div>

          <button
            type="button"
            onClick={onComplete}
            style={{
              marginTop: 16,
              background: 'transparent',
              border: 'none',
              color: '#6E6E73',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Skip intro →
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
