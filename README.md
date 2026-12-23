# Bharat Kumar — The Ancient Archive

An interactive 3D/2.5D Software Engineer portfolio built with **React 19**, **Three.js / React Three Fiber**, **GSAP**, and a procedural **Web Audio API** soundscape.

## Interactive Vault Experience

1. **Keeper's Note (Clickable Even in Shadow):** Click the weathered scroll on the left table (or **Guide** in the top HUD) to read the vault lore and unlocking steps.
2. **Sacred Diyas (`0/2` → `2/2`):** Kindle both left and right brass oil lamps to illuminate the sanctum and unseal the hidden relic box.
3. **Ancient Key & Treasure Chest:** Click the levitating brass key (or chest) to turn the lock clockwise, gather golden motes into the chest, and raise the five scrolls.
4. **Five Interactive 3D Scrolls (`I`–`V`):** Explore **About Me**, **Projects** (Memora, Autonomous AI Agent, Country-Stack), **Skills & DSA** (LeetCode Knight • 1,219+ solved), **Experience** (LG Soft India), and **Contact** with cloth scroll unrolling, a live Brass Loupe magnifier, and keyboard navigation (`↑`/`↓`, `←`/`→`, `Esc`).

## Tech Stack

- **Frontend & 3D:** React 19, Three.js, `@react-three/fiber`, `@react-three/drei`, GSAP
- **Audio:** Zero-asset procedural Web Audio API (`src/audio/soundEngine.js`)
- **Build Tooling:** Vite 8 (configured with portable `./` relative base in `vite.config.js`)

## Local Development

```bash
npm install
npm run dev
```

Build and preview production bundle:

```bash
npm run build
npm run preview
```
