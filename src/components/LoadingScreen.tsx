import React from 'react';
import { SITE_CONFIG } from '../config';

interface LoadingScreenProps {
  progress: number;
  ready: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ progress, ready }) => (
  <div className={`loading-screen ${ready ? 'hidden' : ''}`}>
    <svg className="loading-blossom" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <ellipse
          key={deg}
          cx="32"
          cy="16"
          rx="9"
          ry="14"
          fill="#f8b4c8"
          fillOpacity="0.82"
          transform={`rotate(${deg} 32 32)`}
        />
      ))}
      <circle cx="32" cy="32" r="7" fill="#f5d89e" />
    </svg>
    <div className="loading-title">For {SITE_CONFIG.recipientName}</div>
    <div className="loading-sub">Planting our garden of 2026</div>
    <div className="loading-bar-track">
      <div className="loading-bar-fill" style={{ width: `${Math.min(100, progress)}%` }} />
    </div>
  </div>
);
