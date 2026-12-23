import React from 'react';
import './VaultHUD.css';

export default function VaultHUD({
  visible,
  chestOpen,
  keyPhase,
  litCount,
  diyasLit,
  vaultWhisper,
  activeScrollId,
  tableNoteOpen,
  scrolls,
  isMuted,
  onToggleMute,
  onTriggerDiya,
  onToggleChest,
  onSelectScroll,
  onOpenGuide,
  onHoverScroll
}) {
  const getHintText = () => {
    if (litCount === 0) {
      return 'Shadow guards the sanctum — kindle both sacred diyas (0 / 2) to reveal the Vault Key';
    }
    if (litCount === 1) {
      const remaining = diyasLit.left ? 'right' : 'left';
      return `Half the shadow recedes... Kindle the ${remaining} diya (1 / 2) to unseal the Relic Box`;
    }
    if (keyPhase === 'unlocking') {
      return 'The Sacred Key turns clockwise inside the ancient lock...';
    }
    if (keyPhase === 'sealing') {
      return 'Turning the key anticlockwise to seal the Vault...';
    }
    if (!chestOpen) {
      return 'The Vault Key has awakened! Click the Key or Chest to unlock the five scrolls';
    }
    return 'Select any sealed scroll inside the chest — or choose a chapter below';
  };

  return (
    <div className={`vault-hud ${visible ? 'is-visible' : ''}`}>
      <header className="hud-top-bar">
        <button
          type="button"
          className="hud-crest-3d"
          onClick={() => onSelectScroll?.('origin')}
          title="Bharat Kumar — Origin Scroll"
          aria-label="Bharat Kumar Crest — Open Origin Scroll"
        >
          <span className="hud-crest-aura" aria-hidden="true" />
          <span className="hud-crest-stack" aria-hidden="true">
            <img
              src="./assets/bk-logo-ancient.webp"
              alt=""
              className="hud-crest-layer is-back"
            />
            <img
              src="./assets/bk-logo-ancient.webp"
              alt=""
              className="hud-crest-layer is-mid"
            />
            <img
              src="./assets/bk-logo-ancient.webp"
              alt=""
              className="hud-crest-layer is-front"
            />
          </span>
        </button>

        <div className="hud-controls">
          <button
            type="button"
            className={`diya-status-pill ${litCount === 2 ? 'is-full' : ''}`}
            onClick={onTriggerDiya}
            title={
              litCount < 2
                ? 'Kindle next sacred diya'
                : 'Extinguish a sacred diya'
            }
            aria-label={`${litCount} of 2 diyas lit. Click to toggle next lamp.`}
          >
            <span className={`diya-pip ${diyasLit.left ? 'is-on' : ''}`} />
            <span className={`diya-pip ${diyasLit.right ? 'is-on' : ''}`} />
            <span>Diyas {litCount}/2</span>
          </button>

          {litCount === 2 && !chestOpen && keyPhase === 'revealed' && !activeScrollId && (
            <button type="button" className="hud-btn" onClick={onToggleChest}>
              Unlock Chest
            </button>
          )}

          {chestOpen && !activeScrollId && (
            <button type="button" className="hud-btn" onClick={onToggleChest}>
              Seal Chest
            </button>
          )}

          <button
            type="button"
            className="hud-btn"
            onClick={onOpenGuide}
            title="Open Vault Keeper's Guide (How to Unlock)"
            aria-label="Open Vault Keeper's Guide"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span className="hud-btn-label">Guide</span>
          </button>

          <button
            type="button"
            className="hud-btn"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute vault audio' : 'Mute vault audio'}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              {isMuted ? (
                <>
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </>
              ) : (
                <>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </>
              )}
            </svg>
            <span className="hud-btn-label">{isMuted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>
      </header>

      <footer className="hud-bottom-dock">
        {vaultWhisper && <p className="hud-whisper-alert">{vaultWhisper}</p>}

        {!activeScrollId && !tableNoteOpen && <p className="hud-stage-hint">{getHintText()}</p>}

        {chestOpen && !activeScrollId && !tableNoteOpen && litCount === 2 && (
          <nav className="compass-nav" aria-label="Scroll Chapters">
            {scrolls.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`compass-nav-item ${
                  activeScrollId === s.id ? 'is-active' : ''
                }`}
                onClick={() => onSelectScroll(s.id)}
                onMouseEnter={() => onHoverScroll?.(s.id)}
                onMouseLeave={() => onHoverScroll?.(null)}
              >
                <span>{s.roman}.</span>
                <span>{s.title}</span>
              </button>
            ))}
          </nav>
        )}
      </footer>
    </div>
  );
}
