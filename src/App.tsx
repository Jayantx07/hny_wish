import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GardenEngine, type EngineSnapshot, type OpenMemoryPayload } from './world/GardenEngine';
import { Hud } from './components/Hud';
import { MemoryModal } from './components/MemoryModal';
import { LetterModal } from './components/LetterModal';
import { TouchJoystick } from './components/TouchJoystick';
import { LoadingScreen } from './components/LoadingScreen';

const INITIAL_SNAPSHOT: EngineSnapshot = {
  mode: 'opening',
  discoveredCount: 0,
  totalMemories: 12,
  allDiscovered: false,
  prompt: null,
  topToast: null,
  countdownValue: null,
  sunriseProgress: 0,
  musicEnabled: false,
  activeEmote: 'none',
  showHint: false,
};

export const App: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GardenEngine | null>(null);

  const [loadProgress, setLoadProgress] = useState(10);
  const [ready, setReady] = useState(false);
  const [snapshot, setSnapshot] = useState<EngineSnapshot>(INITIAL_SNAPSHOT);
  const [openMemory, setOpenMemory] = useState<OpenMemoryPayload | null>(null);
  const [letterOpen, setLetterOpen] = useState(false);
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    setIsTouch(
      window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
        window.innerWidth <= 768,
    );
    const onResize = () => {
      setIsTouch(
        window.matchMedia('(hover: none) and (pointer: coarse)').matches ||
          window.innerWidth <= 768,
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new GardenEngine(
      el,
      (snap) => setSnapshot(snap),
      (mem) => setOpenMemory(mem),
      () => setLetterOpen(true),
      (pct) => setLoadProgress(pct),
    );
    engineRef.current = engine;

    const t = window.setTimeout(() => setReady(true), 420);
    return () => {
      window.clearTimeout(t);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setModalOpen(Boolean(openMemory) || letterOpen);
  }, [openMemory, letterOpen]);

  const handleCloseMemory = useCallback(() => setOpenMemory(null), []);
  const handleNavigateMemory = useCallback((idx: number) => {
    engineRef.current?.openMemoryByIndex(idx);
  }, []);
  const handleOpenLetter = useCallback(() => setLetterOpen(true), []);
  const handleCloseLetter = useCallback(() => setLetterOpen(false), []);

  const showJoystick =
    (snapshot.mode === 'exploring' || snapshot.mode === 'sunrise-exploring') &&
    !openMemory &&
    !letterOpen;

  return (
    <div className="app-root">
      <div ref={mountRef} className="canvas-mount" />
      <div className={`vignette-layer ${snapshot.sunriseProgress > 0.4 ? 'sunrise' : ''}`} />

      <Hud
        snapshot={snapshot}
        isTouch={isTouch}
        onOpenGate={() => engineRef.current?.openGate()}
        onInteract={() => engineRef.current?.interact()}
        onToEnd={() => engineRef.current?.startNewYearSequence()}
        onBackToEnd={() => engineRef.current?.returnToFinaleView()}
        onToggleMusic={() => engineRef.current?.toggleMusic()}
        onEmote={(emote) => engineRef.current?.triggerEmote(emote)}
        onReadLetter={handleOpenLetter}
        onKeepWalking={() => engineRef.current?.keepWalking()}
        onWalkAgain={() => engineRef.current?.walkAgain()}
      />

      <TouchJoystick
        visible={showJoystick}
        onMove={(x, y) => engineRef.current?.setJoystick(x, y)}
        onJump={() => engineRef.current?.triggerJump()}
      />

      {openMemory && (
        <MemoryModal
          memory={openMemory}
          onClose={handleCloseMemory}
          onNavigate={handleNavigateMemory}
        />
      )}

      {letterOpen && <LetterModal onClose={handleCloseLetter} />}

      <LoadingScreen progress={loadProgress} ready={ready} />
    </div>
  );
};
