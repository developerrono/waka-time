import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw, History, LogOut, Music } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

type Theme = "teal" | "purple" | "orange" | "cyan" | "lime" | "pink";
type Mode = "work" | "break";

const WORK_DURATION = 25 * 60; // 25 minutes
const BREAK_DURATION = 5 * 60; // 5 minutes

const themes: { name: Theme; color: string }[] = [
  { name: "teal", color: "hsl(174, 70%, 50%)" },
  { name: "purple", color: "hsl(270, 70%, 60%)" },
  { name: "orange", color: "hsl(25, 90%, 60%)" },
  { name: "cyan", color: "hsl(190, 80%, 50%)" },
  { name: "lime", color: "hsl(80, 70%, 50%)" },
  { name: "pink", color: "hsl(330, 80%, 60%)" },
];

const alertSounds = [
  { name: "Bell", url: "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" },
  { name: "Chime", url: "https://assets.mixkit.co/active_storage/sfx/2870/2870-preview.mp3" },
  { name: "Digital", url: "https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3" },
  { name: "Soft", url: "https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3" },
];

const Index = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("wakatime-theme");
    return (saved as Theme) || "teal";
  });
  const [mode, setMode] = useState<Mode>("work");
  const [timeLeft, setTimeLeft] = useState(WORK_DURATION);
  const [isRunning, setIsRunning] = useState(false);
  const [taskName, setTaskName] = useState("");
  const [alertSound, setAlertSound] = useState(() => {
    return localStorage.getItem("wakatime-alert-sound") || alertSounds[0].name;
  });
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem("wakatime-theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-mode", mode);
  }, [mode]);

  useEffect(() => {
    localStorage.setItem("wakatime-alert-sound", alertSound);
  }, [alertSound]);

  const playAlertSound = () => {
    const sound = alertSounds.find((s) => s.name === alertSound);
    if (sound) {
      const audio = new Audio(sound.url);
      audio.play().catch(() => {});
    }
  };

  const saveSession = (completedMode: Mode, duration: number) => {
    if (user && completedMode === "work") {
      const sessions = JSON.parse(
        localStorage.getItem(`wakatime-sessions-${user.email}`) || "[]"
      );
      sessions.push({
        topic: taskName || "Untitled",
        duration,
        timestamp: Date.now(),
        mode: completedMode,
      });
      localStorage.setItem(`wakatime-sessions-${user.email}`, JSON.stringify(sessions));
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      // Save completed session
      const completedDuration = mode === "work" ? WORK_DURATION : BREAK_DURATION;
      saveSession(mode, completedDuration);
      
      // Play alert sound
      playAlertSound();
      
      // Timer completed - switch mode
      const newMode = mode === "work" ? "break" : "work";
      setMode(newMode);
      setTimeLeft(newMode === "work" ? WORK_DURATION : BREAK_DURATION);
      setIsRunning(false);
      setSessionStartTime(null);
      
      toast.success(
        newMode === "work" ? "Break complete! Time to work." : "Work complete! Take a break."
      );
      
      // Request notification permission and show notification
      if ("Notification" in window) {
        if (Notification.permission === "granted") {
          new Notification(
            newMode === "work" ? "Break Complete! Time to work." : "Work Complete! Take a break.",
          );
        } else if (Notification.permission !== "denied") {
          Notification.requestPermission().then((permission) => {
            if (permission === "granted") {
              new Notification(
                newMode === "work" ? "Break Complete! Time to work." : "Work Complete! Take a break.",
              );
            }
          });
        }
      }
    }

    return () => clearInterval(interval);
  }, [isRunning, timeLeft, mode, taskName, user, alertSound]);

  const toggleTimer = useCallback(() => {
    setIsRunning((prev) => {
      if (!prev && !sessionStartTime) {
        setSessionStartTime(Date.now());
      }
      return !prev;
    });
  }, [sessionStartTime]);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setTimeLeft(mode === "work" ? WORK_DURATION : BREAK_DURATION);
    setSessionStartTime(null);
  }, [mode]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = ((mode === "work" ? WORK_DURATION : BREAK_DURATION) - timeLeft) / 
                   (mode === "work" ? WORK_DURATION : BREAK_DURATION);

  const handleLogout = () => {
    logout();
    navigate("/login");
    toast.success("Logged out successfully");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Header with user info and actions */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/history")}
          className="gap-2"
        >
          <History className="w-4 h-4" />
          <span className="hidden sm:inline">History</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="gap-2"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
      {/* Animated background gradient */}
      <div className="absolute inset-0 -z-10">
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            background: `radial-gradient(circle at 50% 50%, hsl(var(--primary)) 0%, transparent 70%)`,
          }}
        />
      </div>

      {/* Pulse ring when active */}
      <AnimatePresence>
        {isRunning && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute inset-0 -z-10 flex items-center justify-center"
          >
            <div 
              className="w-[80vmin] h-[80vmin] rounded-full pulse-ring"
              style={{
                background: `radial-gradient(circle, hsl(var(--primary) / 0.3) 0%, transparent 70%)`,
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl flex flex-col items-center gap-8 md:gap-12"
      >
        {/* App title */}
        <motion.h1 
          className="text-2xl md:text-3xl font-light tracking-[0.3em] text-foreground/60 uppercase"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          WakaTime
        </motion.h1>

        {/* Task input */}
        <motion.div 
          className="w-full max-w-md"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Input
            type="text"
            placeholder="What are you working on?"
            value={taskName}
            onChange={(e) => setTaskName(e.target.value)}
            className="text-center text-lg border-0 border-b-2 rounded-none bg-transparent focus-visible:ring-0 focus-visible:border-primary transition-colors"
          />
        </motion.div>

        {/* Mode indicator */}
        <motion.div
          key={mode}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-sm uppercase tracking-widest text-muted-foreground font-medium"
        >
          {mode === "work" ? "Focus Time" : "Break Time"}
        </motion.div>

        {/* Timer display */}
        <motion.div 
          className="relative"
          animate={{
            scale: isRunning ? [1, 1.01, 1] : 1,
          }}
          transition={{
            duration: 1,
            repeat: isRunning ? Infinity : 0,
            ease: "easeInOut",
          }}
        >
          <div className="timer-text text-primary font-mono">
            {formatTime(timeLeft)}
          </div>
          
          {/* Progress arc */}
          <svg 
            className="absolute -inset-8 -z-10 opacity-20"
            viewBox="0 0 200 200"
          >
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="2"
              strokeDasharray={`${progress * 565} 565`}
              strokeLinecap="round"
              transform="rotate(-90 100 100)"
              className="transition-all duration-1000"
            />
          </svg>
        </motion.div>

        {/* Control buttons */}
        <motion.div 
          className="flex items-center gap-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Button
            onClick={toggleTimer}
            size="lg"
            className="rounded-full w-20 h-20 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:shadow-xl transition-all"
          >
            {isRunning ? (
              <Pause className="w-8 h-8" />
            ) : (
              <Play className="w-8 h-8 ml-1" />
            )}
          </Button>
          
          <Button
            onClick={resetTimer}
            variant="ghost"
            size="lg"
            className="rounded-full w-16 h-16 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="w-6 h-6" />
          </Button>
        </motion.div>

        {/* Theme and Alert Sound Selector */}
        <motion.div 
          className="flex flex-col items-center gap-6 mt-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          {/* Theme selector */}
          <div className="flex items-center gap-3">
            {themes.map((t) => (
              <button
                key={t.name}
                onClick={() => setTheme(t.name)}
                className="relative w-10 h-10 rounded-full transition-all hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                style={{ backgroundColor: t.color }}
                aria-label={`${t.name} theme`}
              >
                {theme === t.name && (
                  <motion.div
                    layoutId="theme-indicator"
                    className="absolute inset-0 rounded-full ring-2 ring-offset-2 ring-foreground"
                    transition={{ type: "spring", bounce: 0.3, duration: 0.6 }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Alert sound selector */}
          <div className="flex items-center gap-3">
            <Music className="w-4 h-4 text-muted-foreground" />
            <Select value={alertSound} onValueChange={setAlertSound}>
              <SelectTrigger className="w-[180px] bg-background/50 border-border">
                <SelectValue placeholder="Alert Sound" />
              </SelectTrigger>
              <SelectContent>
                {alertSounds.map((sound) => (
                  <SelectItem key={sound.name} value={sound.name}>
                    {sound.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {/* Instructions */}
        <motion.p
          className="text-sm text-muted-foreground text-center max-w-md mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          Pick a color theme, set your task, and focus for 25 minutes. The timer will automatically switch to break mode when done.
        </motion.p>
      </motion.div>
    </div>
  );
};

export default Index;
