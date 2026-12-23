import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import VerticalScroll3D from './VerticalScroll3D';
import './ScrollReader.css';

/**
 * Progress mapping:
 *  0.00 -> 0.44 : Bottom 3D roller physically unrolls downward (unrollRatio 0.08 -> 1.0)
 *  0.44 -> 1.00 : Full vertical scroll open; parchment glides natively while spinning 3D rollers
 */
const LOUPE_ZOOM = 1.48;
const LOUPE_GLASS_SIZE = 108;

export default function ScrollReader({
  scroll,
  scrolls = [],
  onNavigateScroll,
  onClose,
  onToggleLoupeSound,
  onScrollRustle
}) {
  const [unrollRatio, setUnrollRatio] = useState(0.08);
  const [feedRatio, setFeedRatio] = useState(0);
  const [feedScrollTop, setFeedScrollTop] = useState(0);
  const [textReady, setTextReady] = useState(false);
  const [loupeActive, setLoupeActive] = useState(false);
  const [loupePos, setLoupePos] = useState({ x: -300, y: -300 });
  const [dispatchSent, setDispatchSent] = useState(false);
  const [dispatchForm, setDispatchForm] = useState({
    name: '',
    email: '',
    message: ''
  });
  const [revealedSecrets, setRevealedSecrets] = useState({});

  const unrollObj = useRef({ value: 0.08 });
  const unrollRef = useRef(0.08);
  const feedRef = useRef(0);
  const viewportRef = useRef(null);
  const feedWindowRef = useRef(null);
  const lastRustleBucket = useRef(0);
  const closingRef = useRef(false);

  // Sync native scroll position -> 3D roller spin & progress rail
  const syncScrollFromDOM = () => {
    const el = feedWindowRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const ratio = maxScroll > 2 ? Math.max(0, Math.min(1, el.scrollTop / maxScroll)) : 0;
    feedRef.current = ratio;
    setFeedScrollTop(el.scrollTop);
    setFeedRatio(ratio);

    const bucket = Math.floor(ratio * 6);
    if (bucket !== lastRustleBucket.current) {
      lastRustleBucket.current = bucket;
      onScrollRustle?.();
    }
  };

  // Unroll downward smoothly on open, then reveal all parchment ink cleanly
  useEffect(() => {
    if (!scroll) return;
    closingRef.current = false;
    setDispatchSent(false);
    setRevealedSecrets({});
    setTextReady(false);
    setLoupeActive(false);
    setFeedRatio(0);
    setFeedScrollTop(0);
    feedRef.current = 0;
    if (feedWindowRef.current) {
      feedWindowRef.current.scrollTop = 0;
    }

    unrollObj.current.value = 0.08;
    unrollRef.current = 0.08;
    setUnrollRatio(0.08);

    const tween = gsap.to(unrollObj.current, {
      value: 1,
      duration: 0.82,
      ease: 'power3.out',
      onUpdate: () => {
        const u = unrollObj.current.value;
        unrollRef.current = u;
        setUnrollRatio(u);
      },
      onComplete: () => {
        setTextReady(true);
        requestAnimationFrame(syncScrollFromDOM);
      }
    });

    return () => tween.kill();
  }, [scroll]);

  const handleClose = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setTextReady(false);
    gsap.killTweensOf(unrollObj.current);
    gsap.to(unrollObj.current, {
      value: 0.06,
      duration: 0.44,
      delay: 0.08,
      ease: 'power2.in',
      onUpdate: () => {
        const u = unrollObj.current.value;
        unrollRef.current = u;
        setUnrollRatio(u);
      },
      onComplete: onClose
    });
  };

  const scrollByAmount = (deltaPx) => {
    const el = feedWindowRef.current;
    if (!el || closingRef.current) return;
    el.scrollBy({ top: deltaPx, behavior: 'auto' });
  };

  const currentIndex = scrolls.findIndex((s) => s.id === scroll?.id);
  const prevScroll = currentIndex > 0 ? scrolls[currentIndex - 1] : null;
  const nextScroll =
    currentIndex >= 0 && currentIndex < scrolls.length - 1
      ? scrolls[currentIndex + 1]
      : null;

  // Keyboard navigation (ArrowDown / ArrowUp / ArrowLeft / ArrowRight / Escape)
  useEffect(() => {
    if (!scroll) return;
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') handleClose();
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        scrollByAmount(110);
      }
      if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        scrollByAmount(-110);
      }
      if (e.key === 'ArrowLeft' && prevScroll) {
        e.preventDefault();
        onNavigateScroll?.(prevScroll.id);
      }
      if (e.key === 'ArrowRight' && nextScroll) {
        e.preventDefault();
        onNavigateScroll?.(nextScroll.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [scroll, prevScroll, nextScroll, onNavigateScroll]);

  if (!scroll) return null;

  const viewportTopPct = 11.2;
  const maxSpanPct = 77.6;
  const viewportHeightPct = unrollRatio * maxSpanPct;

  const renderFeedBlocks = (isMagnifiedClone = false) => (
    <div
      className="scroll-feed-track"
      style={
        isMagnifiedClone
          ? { transform: `translateY(${-feedScrollTop}px)` }
          : undefined
      }
    >
      <div
        className={`scroll-intro-banner ${textReady ? 'is-revealed' : ''}`}
        style={{ transitionDelay: textReady ? '60ms' : '0ms' }}
      >
        <p className="scroll-subheading">{scroll.subtitle}</p>
        {scroll.id === 'origin' && (
          <>
            <div className="origin-devanagari">{scroll.heroDevanagari}</div>
            <div className="origin-role">{scroll.roleTitle}</div>
          </>
        )}
      </div>

      {scroll.blocks.map((block, idx) => {
        const orderDelay = textReady ? `${Math.min(idx, 4) * 75 + 80}ms` : '0ms';
        const secretVisible = isMagnifiedClone || Boolean(revealedSecrets[block.heading]);

        return (
          <article
            key={block.heading}
            className={`scroll-block ${textReady ? 'is-revealed' : ''}`}
            style={{ transitionDelay: textReady ? orderDelay : '0ms' }}
          >
            <h3 className="scroll-block-heading">{block.heading}</h3>
            {block.era && <p className="scroll-block-era">{block.era}</p>}
            {block.body && <p className="scroll-block-body">{block.body}</p>}

            {block.list && (
              <div className="origin-list">
                {block.list.map((item) => (
                  <div key={item.label} className="origin-stat-row">
                    <span className="origin-stat-label">{item.label}</span>
                    <span className="origin-stat-value">{item.value}</span>
                  </div>
                ))}
              </div>
            )}

            {block.runes && (
              <div className="rune-list">
                {block.runes.map((rune) => (
                  <span key={rune} className="rune-chip">
                    {rune}
                  </span>
                ))}
              </div>
            )}

            {block.bullets && (
              <ul className="scroll-bullet-list">
                {block.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}

            {block.links && (
              <div className="scroll-link-row">
                {block.links.map((lnk) =>
                  isMagnifiedClone ? (
                    <span key={lnk.label} className="scroll-action-link">
                      {lnk.label}
                    </span>
                  ) : (
                    <a
                      key={lnk.label}
                      href={lnk.href}
                      download={lnk.download || undefined}
                      target={lnk.download ? undefined : '_blank'}
                      rel={lnk.download ? undefined : 'noopener noreferrer'}
                      className="scroll-action-link"
                    >
                      {lnk.label}
                    </a>
                  )
                )}
              </div>
            )}

            {block.metrics && (
              <p className="scroll-block-metrics">{block.metrics}</p>
            )}

            {block.secretNote && (
              <div
                className={`relic-secret ${secretVisible ? 'is-revealed' : ''}`}
                onClick={() => {
                  if (!isMagnifiedClone) {
                    setRevealedSecrets((prev) => ({
                      ...prev,
                      [block.heading]: !prev[block.heading]
                    }));
                    onToggleLoupeSound?.();
                  }
                }}
                title="Inspect with the Brass Loupe (or tap to reveal)"
              >
                {block.secretNote}
              </div>
            )}

            {block.channels && (
              <div className="dispatch-channels">
                {block.channels.map((ch) =>
                  ch.href && !isMagnifiedClone ? (
                    <a
                      key={ch.label}
                      href={ch.href}
                      target={ch.href.startsWith('http') ? '_blank' : undefined}
                      rel={ch.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="channel-card is-link"
                    >
                      <span className="channel-label">{ch.label}</span>
                      <span className="channel-val">{ch.value} ↗</span>
                    </a>
                  ) : (
                    <div key={ch.label} className="channel-card">
                      <span className="channel-label">{ch.label}</span>
                      <span className="channel-val">
                        {ch.value}
                        {ch.href ? ' ↗' : ''}
                      </span>
                    </div>
                  )
                )}
              </div>
            )}
          </article>
        );
      })}

      {scroll.isDispatch && (
        <article
          className={`scroll-block ${textReady ? 'is-revealed' : ''}`}
          style={{ transitionDelay: textReady ? '180ms' : '0ms' }}
        >
          <h3 className="scroll-block-heading">03 • Sealed Dispatch</h3>
          {dispatchSent ? (
            <div className="dispatch-sent-banner">
              <img
                src="./assets/wax-seal.webp"
                alt="Stamped Royal Wax Seal"
                className="dispatch-wax-stamp"
              />
              <div className="dispatch-sent-copy">
                <p>
                  Wax seal stamped! Your dispatch from{' '}
                  <strong>{dispatchForm.name || 'an Envoy'}</strong> is ready to send.
                </p>
                <div className="scroll-link-row">
                  {isMagnifiedClone ? (
                    <>
                      <span className="scroll-action-link">Transmit via Email Courier ↗</span>
                      <span className="scroll-secondary-btn">Edit Scroll</span>
                    </>
                  ) : (
                    <>
                      <a
                        className="scroll-action-link"
                        href={`mailto:kbharatr7@gmail.com?subject=${encodeURIComponent(
                          `Archive Dispatch from ${dispatchForm.name || 'Visitor'}`
                        )}&body=${encodeURIComponent(
                          `${dispatchForm.message}\n\n— ${dispatchForm.name} (${dispatchForm.email})`
                        )}`}
                      >
                        Transmit via Email Courier ↗
                      </a>
                      <button
                        type="button"
                        className="scroll-secondary-btn"
                        onClick={() => setDispatchSent(false)}
                      >
                        Edit Scroll
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : isMagnifiedClone ? (
            <div className="dispatch-form">
              <input
                type="text"
                readOnly
                tabIndex={-1}
                placeholder="Your Name / Guild"
                className="dispatch-input"
                value={dispatchForm.name}
              />
              <input
                type="email"
                readOnly
                tabIndex={-1}
                placeholder="Return Seal (Email)"
                className="dispatch-input"
                value={dispatchForm.email}
              />
              <textarea
                readOnly
                tabIndex={-1}
                placeholder="Inscribe your message on the parchment..."
                className="dispatch-textarea"
                value={dispatchForm.message}
              />
              <button type="button" tabIndex={-1} className="dispatch-submit">
                Stamp Seal &amp; Inscribe
              </button>
            </div>
          ) : (
            <form
              className="dispatch-form"
              onSubmit={(e) => {
                e.preventDefault();
                setDispatchSent(true);
                onToggleLoupeSound?.();
              }}
            >
              <input
                type="text"
                required
                placeholder="Your Name / Guild"
                className="dispatch-input"
                value={dispatchForm.name}
                onChange={(e) =>
                  setDispatchForm((f) => ({ ...f, name: e.target.value }))
                }
              />
              <input
                type="email"
                required
                placeholder="Return Seal (Email)"
                className="dispatch-input"
                value={dispatchForm.email}
                onChange={(e) =>
                  setDispatchForm((f) => ({ ...f, email: e.target.value }))
                }
              />
              <textarea
                required
                placeholder="Inscribe your message on the parchment..."
                className="dispatch-textarea"
                value={dispatchForm.message}
                onChange={(e) =>
                  setDispatchForm((f) => ({ ...f, message: e.target.value }))
                }
              />
              <button type="submit" className="dispatch-submit">
                Stamp Seal &amp; Inscribe
              </button>
            </form>
          )}
        </article>
      )}
    </div>
  );

  const fwEl = loupeActive ? feedWindowRef.current : null;
  const fwRect = fwEl ? fwEl.getBoundingClientRect() : null;
  const fwClientWidth = fwEl ? fwEl.clientWidth : 0;
  const fwClientHeight = fwEl ? fwEl.clientHeight : 0;
  const localX = fwRect ? loupePos.x - fwRect.left : -999;
  const localY = fwRect ? loupePos.y - fwRect.top : -999;
  const isOverFeed =
    fwRect &&
    localX >= 0 &&
    localX <= fwClientWidth &&
    localY >= 0 &&
    localY <= fwClientHeight;
  const halfGlass = LOUPE_GLASS_SIZE / 2;

  const progressPct = Math.round(
    (unrollRatio < 0.99 ? unrollRatio * 0.44 : 0.44 + feedRatio * 0.56) * 100
  );

  return (
    <div
      className={`scroll-reader-backdrop ${loupeActive ? 'loupe-enabled' : ''}`}
      onWheel={(e) => {
        // Forward wheel events outside the native feed window directly to the parchment
        if (!feedWindowRef.current?.contains(e.target)) {
          scrollByAmount(e.deltaY);
        }
      }}
      onMouseMove={(e) => {
        if (loupeActive) {
          setLoupePos({ x: e.clientX, y: e.clientY });
        }
      }}
      onClick={handleClose}
    >
      <div
        className="vertical-scroll-stage"
        onClick={(e) => e.stopPropagation()}
      >
        <VerticalScroll3D unrollRef={unrollRef} feedRef={feedRef} />

        <div
          ref={viewportRef}
          className={`vertical-parchment-viewport ${textReady ? 'is-text-ready' : ''}`}
          style={{
            top: `${viewportTopPct}%`,
            height: `${viewportHeightPct}%`
          }}
        >
          <header className="scroll-header">
            <div className="scroll-header-title-wrap">
              <h2 className="scroll-heading">
                <span className="scroll-roman-inline">{scroll.roman}.</span> {scroll.title}
              </h2>
            </div>

            <div className="scroll-header-actions">
              <button
                type="button"
                className="unroll-all-btn"
                onClick={() => {
                  const el = feedWindowRef.current;
                  if (!el) return;
                  const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
                  el.scrollTo({
                    top: feedRatio < 0.9 ? maxScroll : 0,
                    behavior: 'smooth'
                  });
                }}
              >
                {feedRatio < 0.9 ? 'Bottom' : 'Top'}
              </button>

              <button
                type="button"
                className={`loupe-toggle-btn ${loupeActive ? 'is-active' : ''}`}
                onClick={() => {
                  setLoupeActive((v) => !v);
                  onToggleLoupeSound?.();
                }}
              >
                <span>{loupeActive ? 'Loupe: On' : 'Loupe'}</span>
              </button>

              <button
                type="button"
                className="scroll-close-btn"
                onClick={handleClose}
              >
                <img
                  src="./assets/wax-seal.webp"
                  alt=""
                  className="scroll-close-seal"
                />
                <span>Seal</span>
              </button>
            </div>
          </header>

          <div
            ref={feedWindowRef}
            className="scroll-feed-window"
            onScroll={syncScrollFromDOM}
          >
            {renderFeedBlocks(false)}
          </div>

          {(prevScroll || nextScroll) && (
            <footer className="scroll-chapter-footer">
              <button
                type="button"
                className="scroll-chapter-btn"
                disabled={!prevScroll}
                onClick={() => prevScroll && onNavigateScroll?.(prevScroll.id)}
              >
                {prevScroll ? `← ${prevScroll.roman}. ${prevScroll.title}` : ''}
              </button>
              <button
                type="button"
                className="scroll-chapter-btn"
                disabled={!nextScroll}
                onClick={() => nextScroll && onNavigateScroll?.(nextScroll.id)}
              >
                {nextScroll ? `${nextScroll.roman}. ${nextScroll.title} →` : ''}
              </button>
            </footer>
          )}
        </div>

        <aside className="scroll-progress-rail" aria-hidden="true">
          <div className="scroll-rail-track">
            <div
              className="scroll-rail-fill"
              style={{ height: `${Math.round(feedRatio * 100)}%` }}
            />
          </div>
          <span className="scroll-rail-pct">{progressPct}%</span>
        </aside>

        <p className="scroll-wheel-cue">
          Scroll or swipe parchment • Tap Seal to close
        </p>
      </div>

      {loupeActive && isOverFeed && textReady && (
        <div
          className="floating-loupe-wrap"
          style={{ left: `${loupePos.x}px`, top: `${loupePos.y}px` }}
        >
          <div className="loupe-lens-clip">
            <div
              className="scroll-feed-window loupe-cloned-feed"
              style={{
                width: `${fwClientWidth}px`,
                height: `${fwClientHeight}px`,
                transform: `translate(${halfGlass - localX * LOUPE_ZOOM}px, ${
                  halfGlass - localY * LOUPE_ZOOM
                }px) scale(${LOUPE_ZOOM})`
              }}
            >
              {renderFeedBlocks(true)}
            </div>
            <div className="loupe-glass-sheen" />
          </div>

          <img
            src="./assets/magnifying-lens.webp"
            alt=""
            className="floating-loupe"
          />
        </div>
      )}
    </div>
  );
}
