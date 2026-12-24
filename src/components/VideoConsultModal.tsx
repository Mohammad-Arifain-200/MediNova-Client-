import { useState } from 'react';
import {
  Camera,
  CameraOff,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Send,
} from 'lucide-react';

interface VideoConsultModalProps {
  title: string;
  subtitle: string;
  remoteAvatar?: string;
  onClose: () => void;
}

export function VideoConsultModal({
  title,
  subtitle,
  remoteAvatar,
  onClose,
}: VideoConsultModalProps) {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<string[]>([
    'Connected to encrypted consultation room (UI preview).',
  ]);

  const sendMsg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setMessages((prev) => [...prev, chatInput.trim()]);
    setChatInput('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0e1729] border border-slate-700 rounded-2xl w-full max-w-4xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Video Area */}
        <div className="lg:col-span-8 p-5 flex flex-col justify-between min-h-[380px] relative bg-gradient-to-br from-[#10203a] to-[#0a1220]">
          <div className="flex items-center justify-between text-white">
            <div>
              <h3 className="font-display text-lg font-bold">{title}</h3>
              <p className="text-xs text-slate-300">{subtitle}</p>
            </div>
            <span className="text-xs font-mono text-emerald-300 tabular-nums">00:12:48</span>
          </div>

          <div className="my-6 flex items-center justify-center">
            {remoteAvatar ? (
              <div className="flex flex-col items-center gap-3">
                <img
                  src={remoteAvatar}
                  alt={title}
                  referrerPolicy="no-referrer"
                  className="w-32 h-32 rounded-full object-cover object-top border-2 border-blue-400/50"
                />
                <p className="text-sm text-slate-200">{title} is connected</p>
              </div>
            ) : (
              <div className="w-28 h-28 rounded-full bg-[#1b2944] text-blue-200 font-display text-3xl font-bold flex items-center justify-center border border-blue-400/40">
                {title
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setMicOn((prev) => !prev)}
              aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                micOn ? 'bg-slate-700/80 text-white hover:bg-slate-600' : 'bg-rose-600 text-white'
              }`}
            >
              {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => setCamOn((prev) => !prev)}
              aria-label={camOn ? 'Turn off camera' : 'Turn on camera'}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                camOn ? 'bg-slate-700/80 text-white hover:bg-slate-600' : 'bg-rose-600 text-white'
              }`}
            >
              {camOn ? <Camera className="w-5 h-5" /> : <CameraOff className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="End consultation"
              className="px-5 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              End Call
            </button>
          </div>
        </div>

        {/* In-call Chat Notes */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-700 bg-[#0b1220] flex flex-col max-h-[420px]">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center gap-2 text-sm font-semibold text-white">
            <MessageSquare className="w-4 h-4 text-[#60a5fa]" />
            Consultation Notes
          </div>
          <div className="flex-1 p-4 space-y-2.5 overflow-y-auto text-xs text-slate-300">
            {messages.map((m, i) => (
              <div key={`${m}-${i}`} className="p-2.5 rounded-xl bg-[#142038] border border-slate-700/60">
                {m}
              </div>
            ))}
          </div>
          <form onSubmit={sendMsg} className="p-3 border-t border-slate-800 flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Send a note..."
              className="flex-1 bg-[#142038] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="w-9 h-9 rounded-lg bg-[#2563eb] text-white flex items-center justify-center cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
