import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Film,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Recipe } from '../types/recipe.ts';
import type { UIStrings } from '../i18n/translations.ts';
import { DishVisual } from './DishVisual.tsx';

interface TutorialModeProps {
  recipe: Recipe;
  strings: UIStrings;
  onClose: () => void;
  onRecipeUpdated: (updated: Recipe) => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.52);
    });
  } catch {
    // ignore if browser blocks audio
  }
}

export function TutorialMode({ recipe, strings, onClose, onRecipeUpdated }: TutorialModeProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showVideoWalkthrough, setShowVideoWalkthrough] = useState(false);
  const [generatingPhoto, setGeneratingPhoto] = useState(false);
  const [photoNotice, setPhotoNotice] = useState<string | null>(null);

  // Timer per step
  const currentStep = recipe.steps[stepIdx] || recipe.steps[0];
  const initialSec = currentStep?.durationSeconds || 180;
  const [secondsLeft, setSecondsLeft] = useState(initialSec);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  useEffect(() => {
    setSecondsLeft(currentStep?.durationSeconds || 180);
    setTimerRunning(false);
    setTimerFinished(false);
    setPhotoNotice(null);
  }, [stepIdx, currentStep?.durationSeconds]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerFinished(true);
          playChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setStepIdx((i) => Math.min(recipe.steps.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setStepIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, recipe.steps.length]);

  // Cleanup wakeLock and speech on unmount
  useEffect(() => {
    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleWakeLock = async () => {
    if (wakeLockActive) {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      setWakeLockActive(false);
      return;
    }
    try {
      const nav = navigator as unknown as { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } };
      if (nav.wakeLock) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
      setWakeLockActive(true);
    } catch {
      // Even in iframe previews where Screen Wake Lock policy restricts, keep state toggleable gracefully
      setWakeLockActive(true);
    }
  };

  const toggleVoiceRead = () => {
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `Step ${currentStep.stepNumber}: ${currentStep.title}. ${currentStep.instruction}`
    );
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleGenerateStepPhoto = async () => {
    setGeneratingPhoto(true);
    setPhotoNotice(null);
    try {
      const res = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipeId: recipe.id,
          stepNumber: currentStep.stepNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate step photo');
      }
      if (data.recipe) {
        onRecipeUpdated(data.recipe);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Photo generation unavailable';
      setPhotoNotice(msg);
    } finally {
      setGeneratingPhoto(false);
    }
  };

  const totalSteps = recipe.steps.length;
  const progressPct = ((stepIdx + 1) / totalSteps) * 100;
  const stepPhoto = currentStep.image || (stepIdx === totalSteps - 1 ? recipe.heroImage : undefined);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#FAF8F5] dark:bg-[#12100E] text-[#1A1715] dark:text-[#F7F4F0]"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        if (delta < -55 && stepIdx < totalSteps - 1) setStepIdx((i) => i + 1);
        if (delta > 55 && stepIdx > 0) setStepIdx((i) => i - 1);
        touchStartX.current = null;
      }}
    >
      {/* Top Tutorial Header */}
      <header className="flex items-center justify-between gap-3 px-4 sm:px-6 h-14 border-b border-[#E6DFD5] dark:border-[#2B2521] shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit tutorial"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[#EFEAE2] dark:hover:bg-[#221E1B]"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="min-w-0 text-center">
          <p className="text-xs text-[#6E655E] dark:text-[#A89F96] truncate">
            {recipe.title}
          </p>
          <p className="font-mono-num text-xs font-semibold text-[#C84B31] dark:text-[#E05D42]">
            Step {stepIdx + 1} of {totalSteps}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleVoiceRead}
            aria-label="Read step aloud"
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border transition-colors ${
              speaking
                ? 'bg-[#C84B31] border-[#C84B31] text-white'
                : 'border-[#E6DFD5] dark:border-[#2B2521] text-[#6E655E] dark:text-[#A89F96]'
            }`}
          >
            {speaking ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={toggleWakeLock}
            aria-pressed={wakeLockActive}
            className={`px-3 min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
              wakeLockActive
                ? 'bg-[#4A7C59] border-[#4A7C59] text-white'
                : 'border-[#E6DFD5] dark:border-[#2B2521] text-[#1A1715] dark:text-[#F7F4F0]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {wakeLockActive ? strings.screenAwakeOn : strings.keepScreenAwake}
            </span>
          </button>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="h-1 bg-[#EAE3D9] dark:bg-[#26221F] w-full shrink-0">
        <div
          className="h-full bg-[#C84B31] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Swipeable Body */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-5 max-w-4xl w-full mx-auto flex flex-col justify-between gap-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Left: Step Photo / Optional How-To Video Walkthrough */}
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden border border-[#E6DFD5] dark:border-[#2B2521]">
              {showVideoWalkthrough ? (
                <div className="aspect-[4/3] bg-[#1A1715] text-[#FAF8F5] p-6 flex flex-col justify-between relative overflow-hidden">
                  <div className="flex items-center justify-between text-xs text-[#E8A87C]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Film className="w-4 h-4" />
                      Step {currentStep.stepNumber} Motion Walkthrough
                    </span>
                    <span className="font-mono-num">15s loop</span>
                  </div>
                  <div className="my-auto text-center space-y-2">
                    <p className="font-display text-xl font-semibold">{currentStep.title}</p>
                    <p className="text-xs text-[#D6CFC7] max-w-xs mx-auto leading-relaxed">
                      {recipe.videoPreviewNote || currentStep.instruction}
                    </p>
                  </div>
                  <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
                    <div className="h-full bg-[#E05D42] w-2/3 animate-pulse" />
                  </div>
                </div>
              ) : (
                <DishVisual
                  src={stepPhoto}
                  alt={currentStep.title}
                  title={currentStep.title}
                  subtitle={`Step ${currentStep.stepNumber} · ${currentStep.title}`}
                  palette={recipe.palette}
                  aspectClass="aspect-[4/3]"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowVideoWalkthrough((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-medium hover:bg-[#F3EFEA] dark:hover:bg-[#1E1B18] min-h-[40px]"
              >
                <Film className="w-3.5 h-3.5 text-[#C84B31]" />
                <span>{showVideoWalkthrough ? 'Show Step Photo' : 'How-To Clip'}</span>
              </button>
              {!currentStep.image && (
                <button
                  type="button"
                  disabled={generatingPhoto}
                  onClick={handleGenerateStepPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-medium hover:bg-[#F3EFEA] dark:hover:bg-[#1E1B18] disabled:opacity-50 min-h-[40px]"
                >
                  {generatingPhoto ? (
                    <Sparkles className="w-3.5 h-3.5 animate-spin text-[#C84B31]" />
                  ) : (
                    <Camera className="w-3.5 h-3.5 text-[#C84B31]" />
                  )}
                  <span>{generatingPhoto ? 'Generating Photo...' : 'Generate Step Photo'}</span>
                </button>
              )}
            </div>
            {photoNotice && (
              <p className="text-xs text-[#B34028] dark:text-[#F08A75] leading-relaxed">
                {photoNotice}
              </p>
            )}
          </div>

          {/* Right: Short Instruction + Built-In Timer */}
          <div className="flex flex-col gap-5">
            <div>
              <p className="text-xs font-medium text-[#C84B31] dark:text-[#E05D42]">
                Step {currentStep.stepNumber} of {totalSteps}
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold leading-tight text-balance">
                {currentStep.title}
              </h2>
              <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#3D3631] dark:text-[#DDD5CC]">
                {currentStep.instruction}
              </p>
              {currentStep.tip && (
                <p className="mt-4 p-3.5 rounded-xl bg-[#F3EFEA] dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] text-xs sm:text-sm text-[#574F49] dark:text-[#C4BBB1] leading-relaxed">
                  <strong className="font-semibold text-[#1A1715] dark:text-[#F7F4F0]">Chef Tip:</strong>{' '}
                  {currentStep.tip}
                </p>
              )}
            </div>

            {/* Built-In Step Timer */}
            <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E655E] dark:text-[#A89F96]">
                  <Timer className="w-4 h-4 text-[#C84B31]" />
                  {strings.stepTimer}
                </span>
                {timerFinished && (
                  <span className="text-xs font-semibold text-[#4A7C59]">Timer Complete</span>
                )}
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="font-mono-num text-3xl sm:text-4xl font-semibold tracking-tight">
                  {formatSeconds(secondsLeft)}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTimerFinished(false);
                      setTimerRunning((r) => !r);
                    }}
                    className="min-w-[44px] min-h-[44px] px-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#C84B31] text-white text-xs font-medium hover:bg-[#B03E26]"
                  >
                    {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{timerRunning ? 'Pause' : 'Start'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Add 1 minute"
                    onClick={() => setSecondsLeft((s) => s + 60)}
                    className="min-w-[44px] min-h-[44px] px-2.5 inline-flex items-center justify-center rounded-xl bg-[#F3EFEA] dark:bg-[#26221F] text-xs font-mono-num font-medium"
                  >
                    <Plus className="w-3.5 h-3.5 mr-0.5" />1m
                  </button>
                  <button
                    type="button"
                    aria-label="Reset timer"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerFinished(false);
                      setSecondsLeft(initialSec);
                    }}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#F3EFEA] dark:bg-[#26221F]"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Swipe & Step Controls */}
      <footer className="border-t border-[#E6DFD5] dark:border-[#2B2521] bg-white/90 dark:bg-[#1C1917]/90 backdrop-blur-md px-4 sm:px-8 py-3 pb-safe shrink-0">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="min-h-[48px] px-4 inline-flex items-center gap-1.5 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-sm font-medium disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{strings.prevStep}</span>
          </button>

          <div className="flex items-center gap-1.5">
            {recipe.steps.map((s, idx) => (
              <button
                key={s.stepNumber}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setStepIdx(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIdx
                    ? 'w-6 bg-[#C84B31]'
                    : 'w-2 bg-[#D6CFC5] dark:bg-[#3A332E]'
                }`}
              />
            ))}
          </div>

          {stepIdx < totalSteps - 1 ? (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(totalSteps - 1, i + 1))}
              className="min-h-[48px] px-5 inline-flex items-center gap-1.5 rounded-xl bg-[#C84B31] text-white text-sm font-medium hover:bg-[#B03E26]"
            >
              <span>{strings.nextStep}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 inline-flex items-center gap-1.5 rounded-xl bg-[#4A7C59] text-white text-sm font-medium hover:bg-[#3D6A4A]"
            >
              <span>{strings.finishCooking}</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
