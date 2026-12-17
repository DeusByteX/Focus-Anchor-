import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { SLIME_PERSONALITIES } from './data/personalities';
import { LoadingIntro } from './components/LoadingIntro';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FeatureShowcase } from './components/FeatureShowcase';
import { PrivacyAndGuide } from './components/PrivacyAndGuide';

export function App() {
  const [introDone, setIntroDone] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const [reactionTick, setReactionTick] = useState(0);
  const [scrollVelocity, setScrollVelocity] = useState(0);
  const [isDark, setIsDark] = useState(false);
  const resumeTimerRef = useRef<number | null>(null);
  const lastScrollY = useRef(0);
  const appRef = useRef<HTMLDivElement>(null);

  const personality = SLIME_PERSONALITIES[activeIndex] ?? SLIME_PERSONALITIES[0];

  // Automatic 9-second personality rotation (pauses while user interacts)
  useEffect(() => {
    if (!introDone || isInteracting) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIME_PERSONALITIES.length);
    }, 9000);
    return () => window.clearInterval(id);
  }, [introDone, isInteracting]);

  // Track scroll velocity for slime jelly reaction
  useEffect(() => {
    let decayTimer: number | null = null;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY.current;
      lastScrollY.current = y;
      setScrollVelocity(delta);
      if (decayTimer) window.clearTimeout(decayTimer);
      decayTimer = window.setTimeout(() => setScrollVelocity(0), 140);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (decayTimer) window.clearTimeout(decayTimer);
    };
  }, []);

  // GSAP subtle entrance after intro completes
  useEffect(() => {
    if (!introDone || !appRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-entrance', {
        opacity: 0,
        y: 18,
        duration: 0.7,
        ease: 'power3.out',
      });
    }, appRef);
    return () => ctx.revert();
  }, [introDone]);

  const handleUserInteract = useCallback((active: boolean) => {
    if (resumeTimerRef.current) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    if (active) {
      setIsInteracting(true);
    } else {
      // Resume rotation smoothly 4s after interaction ends
      resumeTimerRef.current = window.setTimeout(() => {
        setIsInteracting(false);
      }, 4000);
    }
  }, []);

  const handleSelectPersonality = useCallback((idx: number) => {
    setActiveIndex(idx);
    setIsInteracting(true);
    if (resumeTimerRef.current) window.clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = window.setTimeout(() => {
      setIsInteracting(false);
    }, 6000);
  }, []);

  const triggerButtonReact = useCallback(() => {
    setReactionTick((t) => t + 1);
  }, []);

  const bgStyle = isDark
    ? `radial-gradient(circle at 50% 34%, ${personality.accent}24, transparent 52%), #070B14`
    : personality.bgGradient;

  return (
    <>
      {!introDone && <LoadingIntro onComplete={() => setIntroDone(true)} />}

      <div
        ref={appRef}
        className={isDark ? 'dark-theme' : ''}
        style={{
          minHeight: '100vh',
          background: bgStyle,
          color: isDark ? '#F8FAFC' : '#1D1D1F',
          transition: 'background 1.1s ease, color 0.3s ease',
        }}
      >
        <Navbar
          personality={personality}
          activeIndex={activeIndex}
          onSelectPersonality={handleSelectPersonality}
          onButtonReact={triggerButtonReact}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
        />

        <main className="hero-entrance">
          <HeroSection
            personality={personality}
            onUserInteract={handleUserInteract}
            onButtonReact={triggerButtonReact}
            reactionTick={reactionTick}
            scrollVelocity={scrollVelocity}
            isDark={isDark}
          />
          <FeatureShowcase
            personality={personality}
            onButtonReact={triggerButtonReact}
          />
          <PrivacyAndGuide
            personality={personality}
            onButtonReact={triggerButtonReact}
          />
        </main>

        <footer
          style={{
            borderTop: '1px solid rgba(0, 0, 0, 0.08)',
            padding: '24px',
            textAlign: 'center',
            color: '#6E6E73',
            fontSize: 13,
          }}
        >
          FocusAnchor v1.0.1 (Build 2) • 100% Local Distraction Shield for Android
        </footer>
      </div>
    </>
  );
}
export default App;
