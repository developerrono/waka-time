import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Clock } from "lucide-react";
import { useEffect, useState } from "react";

interface StudySession {
  topic: string;
  duration: number;
  timestamp: number;
  mode: "work" | "break";
}

const History = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<StudySession[]>([]);

  useEffect(() => {
    if (user) {
      const stored = localStorage.getItem(`wakatime-sessions-${user.email}`);
      if (stored) {
        setSessions(JSON.parse(stored));
      }
    }
  }, [user]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    return `${mins} min`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const totalStudyTime = sessions
    .filter((s) => s.mode === "work")
    .reduce((acc, s) => acc + s.duration, 0);

  return (
    <div className="min-h-screen p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto space-y-8"
      >
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate("/")} size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h1 className="text-2xl font-light tracking-[0.2em] uppercase text-foreground/60">
            Study History
          </h1>
          <div className="w-20" />
        </div>

        <div className="bg-background/50 rounded-lg p-6 border border-border">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Total Study Time</p>
              <p className="text-2xl font-semibold text-foreground">
                {formatDuration(totalStudyTime)}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {sessions.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No study sessions yet. Start your first session!
            </p>
          ) : (
            sessions
              .slice()
              .reverse()
              .map((session, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-background/50 rounded-lg p-4 border border-border"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground">
                        {session.topic || "Untitled Session"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(session.timestamp)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-primary">
                        {formatDuration(session.duration)}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {session.mode}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default History;
