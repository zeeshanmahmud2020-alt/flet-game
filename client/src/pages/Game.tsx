import { useState, useEffect, useCallback, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { api, buildUrl } from "@shared/routes";

const TILE_COUNT = 7;

export default function Game() {
  const [config, setConfig] = useState<any>(null);
  const [tiles, setTiles] = useState<{ char: string; score: number }[]>([]);
  const [currentWord, setCurrentWord] = useState<string>("");
  const [tileGeneration, setTileGeneration] = useState(0); // Force unmount on refill
  const [score, setScore] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [gameState, setGameState] = useState<"idle" | "playing" | "ended">("idle");
  const [feedbackState, setFeedbackState] = useState<"none" | "success" | "failure">("none");
  const [highScore, setHighScore] = useState(() => Number(localStorage.getItem("synapse_high_score") || 0));
  const { toast } = useToast();
  
  // Timer interval ref for HARD STOP
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const gameActive = useRef<boolean>(false);
  
  // CINEMATIC RISER refs
  const riserOsc = useRef<OscillatorNode | null>(null);
  const riserGain = useRef<GainNode | null>(null);
  const lfoOsc = useRef<OscillatorNode | null>(null);
  const lfoGain = useRef<GainNode | null>(null);
  const riserFilter = useRef<BiquadFilterNode | null>(null);

  useEffect(() => {
    fetch("/config.json")
      .then(res => res.json())
      .then(data => setConfig(data));

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Generate a random tile from frequency library
  const makeRandomTile = () => {
    if (!config) return { char: '?', score: 1 };
    const pack = config.packs[config.active_pack];
    const consonant = pack.consonants[Math.floor(Math.random() * pack.consonants.length)];
    const vowel = pack.vowels[Math.floor(Math.random() * pack.vowels.length)];
    return {
      char: consonant + vowel,
      score: Math.floor(Math.random() * 5) + 1
    };
  };

  // Generate full tray (7 fresh tiles) - increment generation to force unmount
  const generateTiles = useCallback(() => {
    if (!config) return;
    const newTiles = [];
    for (let i = 0; i < TILE_COUNT; i++) {
      newTiles.push(makeRandomTile());
    }
    setTiles([...newTiles]);
    setTileGeneration(prev => prev + 1); // Force React to unmount old tiles
  }, [config]);

  // TIMER with HARD KILL-SWITCH + SYNCHRONIZED HEARTBEAT
  useEffect(() => {
    if (gameState === "playing" && gameActive.current) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            // HARD STOP - Kill everything immediately
            hardStop();
            return 0;
          }
          // THE SYNCHRONIZATION: Tick fires exactly when numbers change
          playTick();
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [gameState]);

  const hardStop = () => {
    // KILL SWITCH - Immediate termination
    gameActive.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // CUT THE RISER INSTANTLY
    stopRiser();
    
    setGameState("ended");
    
    // FINAL IMPACT: Heavy distorted hit
    playImpact();
    
    // Update high score
    if (score > highScore) {
      localStorage.setItem("synapse_high_score", score.toString());
      setHighScore(score);
    }
  };

  // WEB AUDIO API - Synthetic sounds (zero latency, no files needed)
  const audioContextRef = useRef<AudioContext | null>(null);

  const getAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  };

  // HARD UNLOCK: Resume AudioContext (must be called from user gesture)
  const unlockAudio = async () => {
    const ctx = getAudioContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
  };

  // ═══════════════════════════════════════════════════════════════════
  // CINEMATIC RISER - 60 second tension builder
  // ═══════════════════════════════════════════════════════════════════
  
  const startRiser = () => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") return;
      
      // === THE SWEEP: Main oscillator 100Hz → 2500Hz over 60s ===
      riserOsc.current = ctx.createOscillator();
      riserOsc.current.type = "sawtooth";
      riserOsc.current.frequency.setValueAtTime(100, ctx.currentTime);
      riserOsc.current.frequency.exponentialRampToValueAtTime(2500, ctx.currentTime + 60);
      
      // === THE SWELL: Volume 0.1 → 0.9 over 60s ===
      riserGain.current = ctx.createGain();
      riserGain.current.gain.setValueAtTime(0.1, ctx.currentTime);
      riserGain.current.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 60);
      
      // === THE SILENCER: Lowpass filter 400Hz → 2000Hz (removes harsh hiss) ===
      riserFilter.current = ctx.createBiquadFilter();
      riserFilter.current.type = "lowpass";
      riserFilter.current.frequency.setValueAtTime(400, ctx.currentTime);
      riserFilter.current.frequency.exponentialRampToValueAtTime(2000, ctx.currentTime + 60);
      riserFilter.current.Q.setValueAtTime(1, ctx.currentTime); // Mild resonance
      
      // === THE STUTTER: LFO chops sound 1Hz → 16Hz ===
      lfoOsc.current = ctx.createOscillator();
      lfoOsc.current.type = "square";
      lfoOsc.current.frequency.setValueAtTime(1, ctx.currentTime);
      lfoOsc.current.frequency.exponentialRampToValueAtTime(16, ctx.currentTime + 60);
      
      lfoGain.current = ctx.createGain();
      lfoGain.current.gain.setValueAtTime(0.5, ctx.currentTime); // Chop depth
      
      // Connect LFO to modulate the riser gain
      // Chain: lfoOsc → lfoGain → riserGain.gain (modulation)
      lfoOsc.current.connect(lfoGain.current);
      lfoGain.current.connect(riserGain.current.gain);
      
      // Connect main riser: riserOsc → riserGain → FILTER → SPEAKERS
      riserOsc.current.connect(riserGain.current);
      riserGain.current.connect(riserFilter.current);
      riserFilter.current.connect(ctx.destination);
      
      // Start both oscillators
      riserOsc.current.start(ctx.currentTime);
      lfoOsc.current.start(ctx.currentTime);
      
    } catch (e) {
      console.log("Riser error:", e);
    }
  };
  
  // === THE HEARTBEAT: Refined high-pressure mechanical pulse ===
  const playTick = () => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") return;
      
      // 150Hz sine wave: sharp attack, near-instant decay (30ms)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, ctx.currentTime); // High-pressure 150Hz pulse
      
      // SHARP ATTACK: Full volume instantly, NEAR-INSTANT DECAY: 30ms
      gain.gain.setValueAtTime(0.7, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
      
      // Chain: osc → gain → SPEAKERS
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.03);
    } catch (e) {}
  };
  
  const stopRiser = () => {
    try {
      // Instant cut - no fade
      if (riserOsc.current) {
        riserOsc.current.stop();
        riserOsc.current.disconnect();
        riserOsc.current = null;
      }
      if (lfoOsc.current) {
        lfoOsc.current.stop();
        lfoOsc.current.disconnect();
        lfoOsc.current = null;
      }
      if (riserGain.current) {
        riserGain.current.disconnect();
        riserGain.current = null;
      }
      if (lfoGain.current) {
        lfoGain.current.disconnect();
        lfoGain.current = null;
      }
      if (riserFilter.current) {
        riserFilter.current.disconnect();
        riserFilter.current = null;
      }
    } catch (e) {}
  };
  
  // FINAL IMPACT: Brownian noise with fast decay
  const playImpact = () => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") return;
      
      // Create buffer for Brownian (red) noise
      const bufferSize = ctx.sampleRate * 0.5; // 0.5 second
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Brownian noise: integrate white noise
        lastOut = (lastOut + (0.02 * white)) / 1.02;
        data[i] = lastOut * 3.5; // Amplify
      }
      
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1.0, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      
      // Distortion for heaviness
      const distortion = ctx.createWaveShaper();
      distortion.curve = makeDistortionCurve(400);
      distortion.oversample = "4x";
      
      // Chain: noise → distortion → gain → SPEAKERS
      noise.connect(distortion);
      distortion.connect(gain);
      gain.connect(ctx.destination);
      
      noise.start(ctx.currentTime);
      noise.stop(ctx.currentTime + 0.5);
    } catch (e) {
      console.log("Impact error:", e);
    }
  };
  
  // Distortion curve generator
  const makeDistortionCurve = (amount: number) => {
    const samples = 44100;
    const curve = new Float32Array(samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  };

  // CLICK: Sharp synthetic pop
  // Chain: Oscillator → GainNode → ctx.destination (speakers)
  const playClick = () => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") return; // Not unlocked yet
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      // Connect chain: osc → gain → SPEAKERS
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.05);
    } catch (e) {
      console.log("Audio error:", e);
    }
    if ("vibrate" in navigator) navigator.vibrate(10);
  };

  // START: Power-up ignition sweep
  // Chain: Oscillator → GainNode → ctx.destination (speakers)
  const playStart = () => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") return;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      // Connect chain: osc → gain → SPEAKERS
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(100, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.6, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {
      console.log("Audio error:", e);
    }
  };

  // SUCCESS: High-pitched laser zap
  // Chain: Oscillator → GainNode → ctx.destination (speakers)
  const playSuccess = () => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") return;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      // Connect chain: osc → gain → SPEAKERS
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(1500, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.7, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.2);
    } catch (e) {
      console.log("Audio error:", e);
    }
  };

  // ANNIHILATION: Low rumble explosion
  // Chain: Oscillator → GainNode → ctx.destination (speakers)
  const playAnnihilation = () => {
    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") return;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      // Connect chain: osc → gain → SPEAKERS
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(80, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(20, ctx.currentTime + 0.8);
      gain.gain.setValueAtTime(0.8, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.0);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 1.0);
    } catch (e) {
      console.log("Audio error:", e);
    }
  };

  // TILE CLICK: Add to word (tiles are reusable - no locking)
  const handleTileClick = (char: string, index: number) => {
    if (gameState !== "playing" || !gameActive.current) return;
    
    playClick();
    setCurrentWord((prev) => prev + char);
    // No selectedIndices tracking - tiles stay active for multiple clicks
  };

  const handleClear = () => {
    playClick();
    setCurrentWord("");
  };

  const handleEngage = async () => {
    // HARD UNLOCK: Resume AudioContext FIRST (user gesture required)
    await unlockAudio();
    
    // Now sounds will work
    playClick();
    playStart(); // IGNITION fires SAME MILLISECOND as game screen
    startRiser(); // START THE CINEMATIC RISER
    
    // Activate game in same frame
    gameActive.current = true;
    setScore(0);
    setTimeLeft(60);
    setCurrentWord("");
    generateTiles();
    setGameState("playing");
  };

  const handleRecalibrate = () => {
    playClick();
    generateTiles();
    setCurrentWord("");
  };

  const handleSubmit = async () => {
    if (!currentWord || gameState !== "playing" || !gameActive.current) return;
    playClick();
    setIsChecking(true);
    
    try {
      const url = buildUrl(api.dictionary.check.path, { word: currentWord });
      const res = await fetch(url);
      const data = await res.json();

      if (data.valid) {
        // SUCCESS - Border flash + fresh tiles
        setFeedbackState("success");
        playSuccess();

        const wordScore = currentWord.length * 10;
        setScore((prev) => prev + wordScore);
        if ("vibrate" in navigator) navigator.vibrate(200);
        setCurrentWord("");
        
        // Generate fresh tiles with new generation (force unmount)
        generateTiles();
        
        setTimeout(() => setFeedbackState("none"), 400);
      } else {
        // FAILURE - Crimson border flash + clear word
        setFeedbackState("failure");
        setCurrentWord("");
        
        setTimeout(() => setFeedbackState("none"), 200);
      }
    } catch (error) {
      toast({ title: "SYNC ERROR", variant: "destructive" });
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className={`min-h-screen bg-black text-white flex flex-col items-center justify-center font-mono overflow-hidden dashboard-border ${feedbackState === 'success' ? 'flash-emerald' : ''} ${feedbackState === 'failure' ? 'flash-crimson' : ''}`}>
      <div className={`game-container w-full max-w-4xl px-4 flex flex-col items-center gap-12 ${feedbackState === 'failure' ? 'screen-shake' : ''} ${timeLeft <= 10 && gameState === 'playing' ? 'chromatic-aberration' : ''}`}>
        
        {gameState === "playing" && (
          <div className={`text-5xl font-bold tracking-[0.4em] ${timeLeft <= 10 ? "timer-redline" : "text-cyan-400 opacity-80"}`} data-testid="text-timer">
            00:{timeLeft.toString().padStart(2, "0")}
          </div>
        )}

        {gameState === "ended" ? (
          <div className="flex flex-col items-center gap-6">
            <h2 className="text-sm tracking-[0.3em] opacity-60 uppercase text-cyan-400/60">NEURAL SYNC TERMINATED</h2>
            <div className="flex flex-col items-center">
              <span className="text-xs tracking-[0.2em] opacity-40 uppercase mb-2 text-cyan-400/40">NEURAL_SYNC_LEVEL</span>
              <div className="text-7xl font-black text-cyan-400 tracking-tighter drop-shadow-[0_0_25px_rgba(0,229,255,0.8)]" data-testid="text-score">
                {score}
              </div>
              <div className="mt-6 flex flex-col items-center opacity-40">
                <span className="text-[10px] tracking-[0.2em] uppercase text-cyan-400/50">CURRENT_APEX</span>
                <span className="text-xl font-bold text-cyan-400">{highScore}</span>
              </div>
            </div>
            <button
              onClick={handleEngage}
              data-testid="button-reengage"
              className="mt-6 confirm-reactor"
            >
              RE-ENGAGE
            </button>
            <div className="mt-8 text-[10px] tracking-[0.2em] opacity-30 uppercase text-cyan-400/40">
              [S²] PEAK OUTPUT: {score} STATUS: {score >= 100 ? 'APEX' : 'REDLINE'}
            </div>
          </div>
        ) : gameState === "idle" ? (
          <div className="flex flex-col items-center gap-10">
            <div className="text-center">
              <h1 className="text-8xl font-black tracking-tighter leading-none">
                <span className="title-outline">SYNAPSE</span><sup className="text-3xl align-super ml-1 text-cyan-400">²</sup>
              </h1>
            </div>
            <button
              onClick={handleEngage}
              data-testid="button-engage"
              className="confirm-reactor"
            >
              ENGAGE
            </button>
          </div>
        ) : (
          <>
            <div className="w-full flex justify-between items-end px-4">
              <h1 className="text-2xl font-black tracking-tighter text-cyan-400 leading-none">
                SYNAPSE<sup className="text-xs align-super">²</sup>
              </h1>
              <div className="text-cyan-400/30 text-[10px] tracking-[0.2em] uppercase">
                SURGICAL_CONSOLE_V2
              </div>
            </div>
            
            <div className="w-full border-y border-cyan-400/20 py-12 flex justify-center items-center bg-cyan-400/[0.03] relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-400/10 via-transparent to-transparent" />
              <div className="font-bengali text-7xl font-bold text-cyan-400 min-h-[5rem] tracking-[0.3em] drop-shadow-[0_0_35px_rgba(0,229,255,0.9)] z-10 max-w-full px-4 text-center break-all" data-testid="text-current-word">
                {currentWord}
              </div>
            </div>

            <div className="flex flex-col items-center gap-12 w-full">
              {/* Tactical Letter Console - Mobile-friendly horizontal wrap */}
              <div className="flex flex-row flex-wrap justify-center gap-3 w-full px-4 sm:px-2">
                {tiles.map((tile, idx) => (
                  <button
                    key={`gen-${tileGeneration}-tile-${idx}`}
                    onClick={() => handleTileClick(tile.char, idx)}
                    data-testid={`tile-${idx}`}
                    className={`tile-juicy ${timeLeft <= 10 ? 'redzone-pulse' : ''}`}
                  >
                    <span className="font-bengali text-3xl sm:text-4xl font-black text-cyan-400">
                      {tile.char}
                    </span>
                    <span className="absolute bottom-1 right-1.5 text-[9px] sm:text-[10px] font-bold text-cyan-400/50">
                      {tile.score}
                    </span>
                  </button>
                ))}
              </div>

              {/* Reactor Core Controls */}
              <div className="flex items-center gap-8 w-full justify-center">
                <div className="flex flex-col gap-3">
                  <button onClick={handleClear} data-testid="button-purge" className="surgical-button text-sm">
                    PURGE
                  </button>
                  <button onClick={handleRecalibrate} data-testid="button-recalibrate" className="surgical-button text-sm">
                    RECALIBRATE
                  </button>
                </div>

                {/* CONFIRM Reactor - Central Focus with Heartbeat Pulse */}
                <button
                  onClick={handleSubmit}
                  disabled={!currentWord || isChecking}
                  data-testid="button-confirm"
                  className="confirm-reactor heartbeat-pulse"
                >
                  {isChecking ? "SYNC..." : "CONFIRM"}
                </button>
                
                <div className="w-28" />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
