import React, { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import './AncientPreloader.css';

const LORE_WHISPERS = [
  'Kindling the Sanctuary Lamps...',
  'Aligning the Brass Astrolabe...',
  'Unsealing the Secret Lockbox...',
  'Awakening the Ancient Vault...'
];

export default function AncientPreloader({ entered, onEnterVault }) {
  const { progress, active } = useProgress();
  const [displayProgress, setDisplayProgress] = useState(0);
  const [minDelayPassed, setMinDelayPassed] = useState(false);
  const [whisperIndex, setWhisperIndex] = useState(0);
  const [shouldRender, setShouldRender] = useState(true);

  // Unmount DOM after exit fade so infinite CSS rings stop compositing inside the vault
  useEffect(() => {
    if (!entered) return;
    const unmountTimer = setTimeout(() => setShouldRender(false), 950);
    return () => clearTimeout(unmountTimer);
  }, [entered]);

  // Ensure smooth visual progression even when textures are cached locally
  useEffect(() => {
    const timer = setTimeout(() => setMinDelayPassed(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setWhisperIndex((prev) => (prev + 1) % LORE_WHISPERS.length);
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const target = active ? Math.max(12, Math.round(progress)) : 100;
    const stepTimer = setInterval(() => {
      setDisplayProgress((prev) => {
        if (prev >= target) return prev;
        const delta = Math.max(1, Math.ceil((target - prev) * 0.18));
        return Math.min(100, prev + delta);
      });
    }, 35);
    return () => clearInterval(stepTimer);
  }, [progress, active]);

  const isReady = displayProgress >= 100 && !active && minDelayPassed;

  if (!shouldRender) return null;

  // SVG circular gauge stroke math
  const radius = 122;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (displayProgress / 100) * circumference;

  return (
    <div className={`preloader-overlay ${entered ? 'is-exiting' : ''}`} inert={entered || undefined}>
      <div className="preloader-halo" />

      <div className="astrolabe-stage">
        <svg className="astrolabe-ring-svg" viewBox="0 0 280 280" fill="none">
          {/* Background dial track */}
          <circle
            cx="140"
            cy="140"
            r={radius}
            stroke="rgba(244, 203, 119, 0.16)"
            strokeWidth="2"
          />
          {/* Live progress arc */}
          <circle
            cx="140"
            cy="140"
            r={radius}
            stroke="url(#goldArc)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 140 140)"
            style={{ transition: 'stroke-dashoffset 0.2s ease-out' }}
          />
          {/* Rotating dashed outer ring */}
          <g className="astrolabe-ring-outer">
            <circle
              cx="140"
              cy="140"
              r="132"
              stroke="rgba(244, 203, 119, 0.25)"
              strokeWidth="1"
              strokeDasharray="4 10"
            />
          </g>
          {/* Counter-rotating inner compass ticks */}
          <g className="astrolabe-ring-inner">
            <circle
              cx="140"
              cy="140"
              r="108"
              stroke="rgba(201, 150, 59, 0.32)"
              strokeWidth="1.2"
              strokeDasharray="2 14"
            />
          </g>
          <defs>
            <linearGradient id="goldArc" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9c6820" />
              <stop offset="50%" stopColor="#f4cb77" />
              <stop offset="100%" stopColor="#ffe7ae" />
            </linearGradient>
          </defs>
        </svg>

        <img
          src="./assets/prop-astrolabe.webp"
          alt="Brass Astrolabe"
          className="astrolabe-art"
        />
      </div>

      <img
        src="./assets/bk-logo-ancient.webp"
        alt="BK Emblem"
        className="preloader-bk-logo"
      />
      <h1 className="preloader-title">The Ancient Archive</h1>
      <p className="preloader-subtitle">
        {isReady
          ? 'Enter the Sanctum of Bharat Kumar — Five Sealed Scrolls Await'
          : LORE_WHISPERS[whisperIndex]}
      </p>

      {!isReady ? (
        <div className="preloader-bar-wrap">
          <div className="preloader-bar-track">
            <div className="preloader-bar-fill" style={{ width: `${displayProgress}%` }} />
          </div>
          <span className="preloader-percent">{displayProgress}% ALIGNED</span>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="enter-vault-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onEnterVault();
            }}
          >
            <img src="./assets/wax-seal.webp" alt="" className="enter-vault-seal" />
            <span>Unseal the Vault</span>
          </button>
          <p className="enter-vault-hint">Sacred acoustics &amp; candlelit depth enabled</p>
        </>
      )}
    </div>
  );
}

