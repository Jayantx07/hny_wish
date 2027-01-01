import React, { useState } from 'react';
import { Heart, Music, VolumeX, X } from 'lucide-react';
import { EMOTES, SITE_CONFIG } from '../config';
import type { CoupleEmote } from '../world/characters';
import type { EngineSnapshot } from '../world/GardenEngine';

interface HudProps {
  snapshot: EngineSnapshot;
  isTouch: boolean;
  onOpenGate: () => void;
  onInteract: () => void;
  onToEnd: () => void;
  onBackToEnd: () => void;
  onToggleMusic: () => void;
  onEmote: (emote: CoupleEmote) => void;
  onReadLetter: () => void;
  onKeepWalking: () => void;
  onWalkAgain: () => void;
}

export const Hud: React.FC<HudProps> = ({
  snapshot,
  isTouch,
  onOpenGate,
  onInteract,
  onToEnd,
  onBackToEnd,
  onToggleMusic,
  onEmote,
  onReadLetter,
  onKeepWalking,
  onWalkAgain,
}) => {
  const [trayOpen, setTrayOpen] = useState(false);

  const { mode, discoveredCount, totalMemories, prompt, topToast, countdownValue, musicEnabled, activeEmote, showHint } = snapshot;

  const isExploring = mode === 'exploring' || mode === 'sitting' || mode === 'sunrise-exploring';
  const showRightEmotes = mode !== 'countdown' && mode !== 'opening';

  return (
    <div className="hud-layer">
      {/* Top Bar */}
      <div className="hud-top">
        <div className="hud-top-left">
          {isExploring && (
            <div className="memory-badge" aria-label="Memories discovered">
              <span className="dot" />
              <span>
                {discoveredCount} / {totalMemories}
              </span>
            </div>
          )}
        </div>

        <div className="hud-top-right">
          {(mode === 'opening' || mode === 'exploring' || mode === 'sitting') && (
            <button type="button" className="text-action-btn" onClick={onToEnd}>
              To the end (Q)
            </button>
          )}
          {mode === 'sunrise-exploring' && (
            <button type="button" className="text-action-btn" onClick={onBackToEnd}>
              Back to the end (Q)
            </button>
          )}
          <button
            type="button"
            className={`icon-circle-btn ${musicEnabled ? 'active' : ''}`}
            onClick={onToggleMusic}
            aria-label={musicEnabled ? 'Mute music' : 'Play music'}
            title={musicEnabled ? 'Mute music (M)' : 'Play music (M)'}
          >
            {musicEnabled ? <Music size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </div>

      {/* Top Center Hint / Progress Toast */}
      {topToast && <div className="center-toast">{topToast}</div>}
      {!topToast && showHint && (
        <div className="center-toast subtle">
          {isTouch ? SITE_CONFIG.controlsHintMobile : SITE_CONFIG.controlsHintDesktop}
        </div>
      )}

      {/* Countdown 3 · 2 · 1 */}
      {countdownValue !== null && (
        <div key={countdownValue} className="countdown-display">
          {countdownValue}
        </div>
      )}

      {/* Right-side Desktop Emotes */}
      {showRightEmotes && (
        <div
          className={`emote-panel ${snapshot.sunriseProgress > 0.35 ? 'on-sunrise' : ''}`}
          aria-label="Couple moments"
        >
          {EMOTES.map((e) => (
            <button
              key={e.id}
              type="button"
              className={`emote-btn ${activeEmote === e.id ? 'active' : ''}`}
              onClick={() => onEmote(e.id)}
            >
              <span className="emote-key">{e.key}</span>
              <span>{e.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Mobile Compact Emotes Drawer */}
      {showRightEmotes && isExploring && (
        <>
          <button
            type="button"
            className="mobile-emote-toggle"
            onClick={() => setTrayOpen((v) => !v)}
            aria-label="Toggle couple moments"
          >
            {trayOpen ? <X size={20} /> : <Heart size={20} />}
          </button>
          {trayOpen && (
            <div className="mobile-emote-tray">
              {EMOTES.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className={`emote-btn ${activeEmote === e.id ? 'active' : ''}`}
                  onClick={() => {
                    onEmote(e.id);
                    setTrayOpen(false);
                  }}
                >
                  <span className="emote-key">{e.key}</span>
                  <span>{e.label}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Bottom Area */}
      <div
        className={`hud-bottom ${
          mode === 'opening' || mode === 'finale' ? 'centered-mode' : ''
        }`}
      >
        {mode === 'opening' && (
          <>
            <h1 className="opening-title">{SITE_CONFIG.openingLine}</h1>
            <button type="button" className="underline-cta" onClick={onOpenGate}>
              {SITE_CONFIG.openingButton}
            </button>
          </>
        )}

        {isExploring && prompt && (
          <>
            {prompt.title && <div className="memory-prompt-month">{prompt.title}</div>}
            {prompt.subtitle && <div className="memory-prompt-caption">{prompt.subtitle}</div>}
            <button type="button" className="underline-cta" onClick={onInteract}>
              {prompt.cta}
            </button>
          </>
        )}

        {mode === 'finale' && (
          <>
            <h2 className="opening-title">{SITE_CONFIG.endingHeadline}</h2>
            <p className="memory-prompt-caption">{SITE_CONFIG.endingSubtitle}</p>
            <div className="finale-actions">
              <button type="button" className="finale-btn primary" onClick={onReadLetter}>
                Read my letter
              </button>
              <button type="button" className="finale-btn" onClick={onKeepWalking}>
                Keep walking
              </button>
              <button type="button" className="finale-btn" onClick={onWalkAgain}>
                Walk again
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
