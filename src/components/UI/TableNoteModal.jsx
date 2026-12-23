import React, { useEffect } from 'react';
import './TableNoteModal.css';

export default function TableNoteModal({
  open,
  litCount,
  diyasLit,
  keyPhase,
  chestOpen,
  onClose
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const steps = [
    {
      num: 'I',
      title: 'Kindle Both Diyas',
      detail: 'Light Left & Right altar lamps to break the dark.',
      status: litCount === 2 ? 'Lit' : `${litCount}/2`,
      done: litCount === 2
    },
    {
      num: 'II',
      title: 'Awaken the Key',
      detail: 'Once lit, the side rune box raises the Brass Key.',
      status: keyPhase !== 'hidden' && keyPhase !== 'sealing' ? 'Ready' : 'Locked',
      done: keyPhase !== 'hidden' && keyPhase !== 'sealing'
    },
    {
      num: 'III',
      title: 'Unlock the Chest',
      detail: 'Click the hovering Key or Chest to open the lock.',
      status: chestOpen ? 'Open' : 'Sealed',
      done: chestOpen
    },
    {
      num: 'IV',
      title: 'Read the Scrolls',
      detail: 'Click any rising scroll (I to V) inside the chest.',
      status: chestOpen ? 'Ready' : 'Waiting',
      done: false
    }
  ];

  const lampTip =
    litCount === 0
      ? 'Begin by lighting both brass diyas on the altar.'
      : litCount === 1
        ? `One flame burns — light the ${diyasLit.left ? 'right' : 'left'} diya next.`
        : !chestOpen
          ? 'Shadow is broken — click the Brass Key or Chest to unlock.'
          : 'Vault open — select any of the five scrolls inside the chest.';

  return (
    <div
      className="table-note-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="table-note-title"
      onClick={onClose}
    >
      <div
        className="table-note-scroll-stage"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src="./assets/plain-parchment.webp"
          alt=""
          className="table-note-mobile-paper"
          aria-hidden="true"
        />

        {/* Same weathered parchment scroll from the table, zoomed large */}
        <img
          src="./assets/origin-portrait-scroll-ancient.webp"
          alt="Bharat Kumar Vault Keeper Scroll"
          className="table-note-scroll-bg"
        />

        <button
          type="button"
          className="table-note-close-btn"
          onClick={onClose}
          aria-label="Place scroll back on table"
        >
          <img src="./assets/wax-seal.webp" alt="" className="table-note-seal" />
          <span>Close</span>
        </button>

        {/* Story & complete unlocking process inscribed onto the vacant left parchment area */}
        <div className="table-note-vacant-content">
          <div className="table-note-heading-group">
            <p className="table-note-kicker">सृजनकर्ता • गुप्त संदूक का रहस्य</p>
            <h2 id="table-note-title" className="table-note-title">
              How to Unlock the Chest
            </h2>
          </div>

          <p className="table-note-lore">
            &ldquo;Shadow seals this chest in silence. Darkness cannot yield the lock — only the
            dual flame of both Sacred Diyas awakens the key within.&rdquo;
          </p>

          <ol className="table-note-steps">
            {steps.map((step) => (
              <li
                key={step.num}
                className={`table-note-step ${step.done ? 'is-done' : ''}`}
              >
                <span className="table-note-step-num">{step.num}</span>
                <div className="table-note-step-copy">
                  <div className="table-note-step-top">
                    <h3>{step.title}</h3>
                    <span className={`table-note-badge ${step.done ? 'is-done' : ''}`}>
                      {step.status}
                    </span>
                  </div>
                  <p>{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="table-note-tip">{lampTip}</p>
        </div>
      </div>
    </div>
  );
}
