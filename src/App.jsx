import React, { useCallback, useMemo, useState } from 'react';
import { SCROLLS_DATA } from './data/scrollsData';
import { soundEngine } from './audio/soundEngine';
import AncientPreloader from './components/Loader/AncientPreloader';
import VaultScene from './components/Scene/VaultScene';
import VaultHUD from './components/UI/VaultHUD';
import ScrollReader from './components/UI/ScrollReader';
import TableNoteModal from './components/UI/TableNoteModal';

class SceneErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

export default function App() {
  const [entered, setEntered] = useState(false);
  const [chestOpen, setChestOpen] = useState(false);
  const [diyasLit, setDiyasLit] = useState({ left: false, right: false });
  const [diyaCommand, setDiyaCommand] = useState(null);
  const [keyPhase, setKeyPhase] = useState('hidden'); // 'hidden' | 'revealed' | 'unlocking' | 'unlocked' | 'sealing'
  const [wasChestOpenOnSeal, setWasChestOpenOnSeal] = useState(false);
  const [vaultWhisper, setVaultWhisper] = useState('');
  const [activeScrollId, setActiveScrollId] = useState(null);
  const [hoveredScrollId, setHoveredScrollId] = useState(null);
  const [tableNoteOpen, setTableNoteOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const litCount = (diyasLit.left ? 1 : 0) + (diyasLit.right ? 1 : 0);
  const vaultIlluminated = litCount === 2;

  const activeScroll = useMemo(
    () => SCROLLS_DATA.find((item) => item.id === activeScrollId) || null,
    [activeScrollId]
  );

  const handleEnterVault = useCallback(() => {
    soundEngine.unlock(0);
    soundEngine.playSealClick();
    setEntered(true);
  }, []);

  const handleStartDiyaTransition = useCallback((nextLit) => {
    if (nextLit) {
      soundEngine.playWispFlight();
    } else {
      soundEngine.playDiyaExtinguish();
    }
    setVaultWhisper('');
  }, []);

  const handleCommitDiya = useCallback((side, nextLit) => {
    setDiyasLit((prev) => {
      if (prev[side] === nextLit) return prev;
      const next = { ...prev, [side]: nextLit };
      const nextCount = (next.left ? 1 : 0) + (next.right ? 1 : 0);
      soundEngine.setAmbientWarmth(nextCount);

      if (nextLit) {
        soundEngine.playDiyaIgnite(nextCount);
        if (nextCount === 2) {
          setKeyPhase((kp) => (kp === 'hidden' ? 'revealed' : kp));
        }
      } else if (nextCount < 2) {
        setActiveScrollId(null);
        setHoveredScrollId(null);
        setChestOpen((wasOpen) => {
          setWasChestOpenOnSeal(wasOpen);
          setKeyPhase((kp) => {
            if (kp === 'unlocked' || kp === 'unlocking' || kp === 'sealing') {
              return 'sealing';
            }
            return 'hidden';
          });
          return false;
        });
      }

      setVaultWhisper('');
      return next;
    });
  }, []);

  const handleTriggerDiyaFromHUD = useCallback(() => {
    const targetSide = !diyasLit.left
      ? 'left'
      : !diyasLit.right
        ? 'right'
        : 'right';
    setDiyaCommand((prev) => ({
      side: targetSide,
      seq: (prev?.seq || 0) + 1
    }));
  }, [diyasLit]);

  const handleToggleChest = useCallback(() => {
    if (!vaultIlluminated && !chestOpen) {
      soundEngine.playSealClick();
      setVaultWhisper(
        'Shadow guards the lock — kindle both sacred diyas to awaken the Vault Key.'
      );
      return;
    }

    if (keyPhase === 'unlocking' || keyPhase === 'sealing') return;

    if (!chestOpen && keyPhase === 'revealed') {
      setVaultWhisper('');
      setKeyPhase('unlocking');
      return;
    }

    if (chestOpen) {
      setActiveScrollId(null);
      setHoveredScrollId(null);
      setWasChestOpenOnSeal(true);
      setChestOpen(false);
      setKeyPhase('sealing');
    }
  }, [vaultIlluminated, chestOpen, keyPhase]);

  const handleKeyPhaseComplete = useCallback((nextPhase) => {
    setKeyPhase(nextPhase);
    if (nextPhase === 'unlocked') {
      setChestOpen(true);
      soundEngine.playChestOpen();
    }
  }, []);

  const handleSelectScroll = useCallback(
    (id) => {
      if (!vaultIlluminated) {
        soundEngine.playSealClick();
        setVaultWhisper(
          'Kindle both sacred diyas first to illuminate the ancient scrolls.'
        );
        return;
      }
      soundEngine.playScrollUnroll();
      setHoveredScrollId(null);
      setActiveScrollId(id);
    },
    [vaultIlluminated]
  );

  const handleCloseScroll = useCallback(() => {
    soundEngine.playScrollClose();
    setActiveScrollId(null);
  }, []);

  const handleOpenTableNote = useCallback(() => {
    soundEngine.playScrollUnroll();
    setTableNoteOpen(true);
  }, []);

  const handleCloseTableNote = useCallback(() => {
    soundEngine.playScrollClose();
    setTableNoteOpen(false);
  }, []);

  const handleHoverScroll = useCallback((id) => {
    soundEngine.playScrollHover();
    if (id) setHoveredScrollId(id);
  }, []);

  const handleHoverEndScroll = useCallback((id) => {
    setHoveredScrollId((prev) => (prev === id ? null : prev));
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  return (
    <main className="app-shell">
      <SceneErrorBoundary>
        <VaultScene
          entered={entered}
          chestOpen={chestOpen}
          diyasLit={diyasLit}
          litCount={litCount}
          diyaCommand={diyaCommand}
          keyPhase={keyPhase}
          wasChestOpenOnSeal={wasChestOpenOnSeal}
          activeScrollId={activeScrollId}
          hoveredScrollId={hoveredScrollId}
          tableNoteOpen={tableNoteOpen}
          scrolls={SCROLLS_DATA}
          onToggleChest={handleToggleChest}
          onLidCloseStart={() => soundEngine.playChestClose()}
          onStartDiyaTransition={handleStartDiyaTransition}
          onCommitDiya={handleCommitDiya}
          onKeyPhaseComplete={handleKeyPhaseComplete}
          onSelectScroll={handleSelectScroll}
          onOpenTableNote={handleOpenTableNote}
          onHoverScroll={handleHoverScroll}
          onHoverEndScroll={handleHoverEndScroll}
        />
      </SceneErrorBoundary>

      <div className="vault-vignette" />

      <VaultHUD
        visible={entered}
        chestOpen={chestOpen}
        keyPhase={keyPhase}
        litCount={litCount}
        diyasLit={diyasLit}
        vaultWhisper={vaultWhisper}
        activeScrollId={activeScrollId}
        tableNoteOpen={tableNoteOpen}
        scrolls={SCROLLS_DATA}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onTriggerDiya={handleTriggerDiyaFromHUD}
        onToggleChest={handleToggleChest}
        onSelectScroll={handleSelectScroll}
        onOpenGuide={handleOpenTableNote}
        onHoverScroll={setHoveredScrollId}
      />

      <ScrollReader
        scroll={activeScroll}
        scrolls={SCROLLS_DATA}
        onNavigateScroll={handleSelectScroll}
        onClose={handleCloseScroll}
        onToggleLoupeSound={() => soundEngine.playSealClick()}
        onScrollRustle={() => soundEngine.playScrollStep()}
      />

      <TableNoteModal
        open={tableNoteOpen}
        litCount={litCount}
        diyasLit={diyasLit}
        keyPhase={keyPhase}
        chestOpen={chestOpen}
        onClose={handleCloseTableNote}
      />

      <AncientPreloader entered={entered} onEnterVault={handleEnterVault} />
    </main>
  );
}
