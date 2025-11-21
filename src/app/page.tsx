
// src/app/page.tsx
"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { BreathingCircle } from '@/components/breathing-circle';
import { LoopCounter } from '@/components/loop-counter';
import { Play, Square } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

const INHALE_DURATION = 4;
const HOLD_DURATION = 7;
const EXHALE_DURATION = 8;
const TOTAL_LOOPS = 10;

type Phase = 'idle' | 'inhale' | 'hold' | 'exhale';

const phaseDurations: Record<Exclude<Phase, 'idle'>, number> = {
  inhale: INHALE_DURATION,
  hold: HOLD_DURATION,
  exhale: EXHALE_DURATION,
};

const phaseMessages: Record<Exclude<Phase, 'idle'>, string> = {
  inhale: "Breathe in",
  hold: "Hold breath",
  exhale: "Breathe out",
};

export default function HomePage() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [countdown, setCountdown] = useState<number>(0);
  const [loopsDone, setLoopsDone] = useState<number>(0);
  const [isActive, setIsActive] = useState<boolean>(false);
  const { toast } = useToast();

  const timeoutIdRef = useRef<NodeJS.Timeout | null>(null);
  const speechSynthesisRef = useRef<SpeechSynthesis | null>(null);

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceType, setSelectedVoiceType] = useState<'female' | 'male'>('female');
  const [theme, setTheme] = useState<'light' | 'dark' | 'night'>('light');

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark', 'night');
    root.classList.add(theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      speechSynthesisRef.current = window.speechSynthesis;

      const updateVoices = () => {
        if (speechSynthesisRef.current) {
          const availableVoices = speechSynthesisRef.current.getVoices();
          if (availableVoices.length > 0) {
            setVoices(availableVoices);
            if (speechSynthesisRef.current) {
              speechSynthesisRef.current.onvoiceschanged = null;
            }
          }
        }
      };

      if (speechSynthesisRef.current?.getVoices().length === 0) {
        if (speechSynthesisRef.current) {
          speechSynthesisRef.current.onvoiceschanged = updateVoices;
        }
      } else {
        updateVoices();
      }

      const fallbackTimeout = setTimeout(() => {
        if (voices.length === 0) {
          updateVoices();
        }
      }, 250);

      return () => {
        clearTimeout(fallbackTimeout);
        if (speechSynthesisRef.current) {
          speechSynthesisRef.current.onvoiceschanged = null;
        }
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const speak = useCallback((text: string) => {
    if (speechSynthesisRef.current) {
      if (speechSynthesisRef.current.speaking) {
        speechSynthesisRef.current.cancel();
      }
      const utterance = new SpeechSynthesisUtterance(text);

      let chosenVoice: SpeechSynthesisVoice | null = null;
      if (voices.length > 0) {
        const langPrefix = 'en';

        if (selectedVoiceType === 'female') {
          chosenVoice =
            voices.find(voice => voice.lang.startsWith(langPrefix) && (voice.name.toLowerCase().includes('female') || voice.name.toLowerCase().includes('zira') || voice.name.toLowerCase().includes('samantha') || voice.name.toLowerCase().includes('eva'))) ||
            voices.find(voice => voice.lang.startsWith(langPrefix) && !voice.name.toLowerCase().includes('male') && !voice.name.toLowerCase().includes('david') && !voice.name.toLowerCase().includes('mark') && !voice.name.toLowerCase().includes('alex')) ||
            voices.find(voice => voice.lang.startsWith(langPrefix) && voice.default && (voice.name.toLowerCase().includes('female') || !voice.name.toLowerCase().includes('male'))) ||
            voices.find(voice => voice.default && (voice.name.toLowerCase().includes('female') || !voice.name.toLowerCase().includes('male')));
        } else {
          chosenVoice =
            voices.find(voice => voice.lang.startsWith(langPrefix) && (voice.name.toLowerCase().includes('male') || voice.name.toLowerCase().includes('david') || voice.name.toLowerCase().includes('mark') || voice.name.toLowerCase().includes('alex'))) ||
            voices.find(voice => voice.lang.startsWith(langPrefix) && !voice.name.toLowerCase().includes('female') && !voice.name.toLowerCase().includes('zira') && !voice.name.toLowerCase().includes('samantha') && !voice.name.toLowerCase().includes('eva')) ||
            voices.find(voice => voice.lang.startsWith(langPrefix) && voice.default && (voice.name.toLowerCase().includes('male') || !voice.name.toLowerCase().includes('female'))) ||
            voices.find(voice => voice.default && (voice.name.toLowerCase().includes('male') || !voice.name.toLowerCase().includes('female')));
        }

        if (!chosenVoice) {
          chosenVoice = voices.find(v => v.lang.startsWith(langPrefix) && v.default) || voices.find(v => v.default) || voices.find(v => v.lang.startsWith(langPrefix)) || voices[0];
        }
      }

      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }

      speechSynthesisRef.current.speak(utterance);
    }
  }, [voices, selectedVoiceType]);

  const playCompletionSound = useCallback(() => {
    if (typeof window === 'undefined') return;

    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;

      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5

      // Envelope for a bell-like sound
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.5);

      osc.start();
      osc.stop(ctx.currentTime + 3);
    } catch (e) {
      console.error("Audio play failed", e);
    }
  }, []);

  useEffect(() => {
    if (!isActive) {
      if (timeoutIdRef.current) clearTimeout(timeoutIdRef.current);
      if (speechSynthesisRef.current?.speaking) speechSynthesisRef.current.cancel();
      return;
    }

    if (phase !== 'idle' && countdown === phaseDurations[phase]) {
      speak(phaseMessages[phase]);
    }

    if (countdown > 0) {
      timeoutIdRef.current = setTimeout(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
    } else {
      if (phase === 'inhale') {
        setPhase('hold');
        setCountdown(HOLD_DURATION);
      } else if (phase === 'hold') {
        setPhase('exhale');
        setCountdown(EXHALE_DURATION);
      } else if (phase === 'exhale') {
        const newLoopsDone = loopsDone + 1;
        setLoopsDone(newLoopsDone);
        if (newLoopsDone < TOTAL_LOOPS) {
          setPhase('inhale');
          setCountdown(INHALE_DURATION);
        } else {
          setIsActive(false);
          setPhase('idle');

          const totalSecondsPerLoop = INHALE_DURATION + HOLD_DURATION + EXHALE_DURATION;
          const totalSessionSeconds = TOTAL_LOOPS * totalSecondsPerLoop;
          const totalSessionMinutes = (totalSessionSeconds / 60).toFixed(1);

          const completionMessage = `Session complete. Well done! You spent ${totalSessionMinutes} minutes to start your day strong!`;
          speak(completionMessage);
          playCompletionSound();

          toast({
            title: "Session Complete!",
            description: "You've completed all breathing rounds.",
            duration: 5000,
          });
        }
      }
    }

    return () => {
      if (timeoutIdRef.current) clearTimeout(timeoutIdRef.current);
    };
  }, [isActive, phase, countdown, loopsDone, speak, toast, playCompletionSound]);

  const handleToggleSession = () => {
    if (isActive) {
      setIsActive(false);
      setPhase('idle');
      setCountdown(0);
      if (speechSynthesisRef.current?.speaking) {
        speechSynthesisRef.current.cancel();
      }
      toast({ title: "Session Stopped", description: "Breathing exercise has been stopped.", duration: 3000 });
    } else {
      setIsActive(true);
      setLoopsDone(0);
      setPhase('inhale');
      setCountdown(INHALE_DURATION);
    }
  };

  const durations = { inhale: INHALE_DURATION, hold: HOLD_DURATION, exhale: EXHALE_DURATION };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-4 sm:p-6 bg-background relative transition-colors duration-500">
      <div className="absolute top-4 right-4 flex gap-2">
        <Button
          variant={theme === 'light' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setTheme('light')}
          className="text-xs"
        >
          Light
        </Button>
        <Button
          variant={theme === 'dark' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setTheme('dark')}
          className="text-xs"
        >
          Dark
        </Button>
        <Button
          variant={theme === 'night' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setTheme('night')}
          className="text-xs"
        >
          Night
        </Button>
      </div>

      <header className="mb-4 sm:mb-8 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold text-accent">Relax</h1>
        <p className="text-lg text-foreground/80 mt-2">Find your calm, one breath at a time.</p>
        <p className="text-lg text-foreground/80 mt-1">4-7-8 Guided Breathing</p>
      </header>

      {!isActive && (
        <div className="my-4 sm:my-6 flex flex-col items-center">
          <Label className="text-md font-medium text-foreground mb-2">Voice Preference</Label>
          <RadioGroup
            value={selectedVoiceType}
            onValueChange={(value) => setSelectedVoiceType(value as 'female' | 'male')}
            className="flex gap-x-4 sm:gap-x-6 items-center"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="female" id="female-voice" />
              <Label htmlFor="female-voice" className="font-normal text-sm sm:text-base cursor-pointer">Female</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="male" id="male-voice" />
              <Label htmlFor="male-voice" className="font-normal text-sm sm:text-base cursor-pointer">Male</Label>
            </div>
          </RadioGroup>
        </div>
      )}

      <BreathingCircle phase={phase} countdown={countdown} durations={durations} />

      {(isActive || (loopsDone > 0 && phase === 'idle')) && (
        <LoopCounter completed={loopsDone} total={TOTAL_LOOPS} />
      )
      }
      {phase === 'idle' && !isActive && loopsDone === 0 && (
        <p className="text-md sm:text-lg text-foreground/70 my-4 sm:my-8 text-center max-w-md">
          Start {TOTAL_LOOPS} rounds of 4-7-8 breathing to reduce stress and relax.
        </p>
      )}

      <Button
        onClick={handleToggleSession}
        className="mt-6 sm:mt-8 px-8 py-6 text-lg font-bold rounded-lg shadow-md bg-accent hover:bg-accent/90 text-accent-foreground"
        aria-label={isActive ? "Stop breathing session" : "Start breathing session"}
      >
        {isActive ? <Square className="mr-2 h-5 w-5" /> : <Play className="mr-2 h-5 w-5" />}
        {isActive ? 'Stop Session' : (loopsDone === TOTAL_LOOPS && phase === 'idle' ? 'Start New Session' : 'Start Session')}
      </Button>
    </main>
  );
}
