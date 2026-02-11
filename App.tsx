
import React, { useState, useEffect, useCallback, useRef } from 'react';
import ParticleScene from './components/ParticleScene';
import { ParticleTemplate, InputData, AppState } from './types';
import { audioService } from './services/audioAnalyzer';
import { handService } from './services/handTracker';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    template: ParticleTemplate.SPHERE,
    color: '#6366f1',
    isReady: false,
  });

  const [inputData, setInputData] = useState<InputData>({
    handTension: 0.5,
    audioVolume: 0,
    isBeat: false,
    handPosition: { x: 0.5, y: 0.5 }
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const [handStatus, setHandStatus] = useState<string>("Initializing...");
  const [showPreview, setShowPreview] = useState(true);
  const [loadingStep, setLoadingStep] = useState<string>("Ready to Begin");

  const initialize = async () => {
    try {
      setLoadingStep("Accessing Media Devices...");
      
      // Request audio and video
      await audioService.init();
      
      if (videoRef.current) {
        setLoadingStep("Starting Camera...");
        await handService.start(videoRef.current);
        setLoadingStep("Complete");
        setState(prev => ({ ...prev, isReady: true }));
      } else {
        throw new Error("Video element not found during initialization.");
      }
    } catch (err: any) {
      console.error("Init Error:", err);
      let errorMsg = "Please ensure camera and microphone permissions are granted.";
      if (err.name === 'NotAllowedError') errorMsg = "Camera/Mic access was denied by the browser.";
      if (err.name === 'NotFoundError') errorMsg = "No camera or microphone was found on this device.";
      
      setState(prev => ({ ...prev, error: errorMsg }));
    }
  };

  useEffect(() => {
    if (state.isReady) {
      const interval = setInterval(() => {
        const audio = audioService.getMetrics();
        const hand = handService.getHandData();
        
        setInputData({
          handTension: hand.tension,
          audioVolume: audio.volume,
          isBeat: audio.isBeat,
          handPosition: hand.position
        });

        setHandStatus(hand.active ? "Hand Tracked" : "Searching for Hand...");
      }, 16);
      return () => clearInterval(interval);
    }
  }, [state.isReady]);

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none bg-black">
      {/* PERSISTENT VIDEO ELEMENT (Hidden if not in use) */}
      <video 
        ref={videoRef} 
        className={`absolute top-6 right-6 z-50 w-56 aspect-video rounded-[2rem] object-cover grayscale opacity-60 scale-x-[-1] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] bg-black transition-all duration-700 ${state.isReady && showPreview ? 'opacity-60 pointer-events-auto' : 'opacity-0 scale-95 pointer-events-none'}`} 
        playsInline 
        muted 
      />

      {state.error ? (
        <div className="flex flex-col items-center justify-center h-screen bg-black text-white p-8 text-center relative z-[60]">
          <h1 className="text-4xl font-bold mb-4 text-red-500 font-mono tracking-tighter uppercase">Signal Failure</h1>
          <p className="text-xl max-w-md text-gray-400 font-light mb-8">{state.error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-10 py-4 bg-white text-black font-bold uppercase tracking-widest hover:bg-gray-200 transition-all rounded-full shadow-[0_0_20px_rgba(255,255,255,0.2)]"
          >
            Reboot System
          </button>
        </div>
      ) : !state.isReady ? (
        <div className="flex flex-col items-center justify-center h-screen bg-black text-white p-8 overflow-hidden relative z-[60]">
          {/* Decorative Grid */}
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff10_1px,transparent_1px)] [background-size:40px_40px] opacity-20" />
          
          <div className="relative z-10 flex flex-col items-center">
            <div className="relative mb-12">
              <div className="w-32 h-32 border-2 border-indigo-500/10 rounded-full animate-[ping_3s_infinite]" />
              <div className="absolute inset-0 w-32 h-32 border-t-2 border-indigo-500 rounded-full animate-spin" />
            </div>
            
            <h1 className="text-5xl font-extralight tracking-[0.4em] mb-4 text-indigo-100">ZEN</h1>
            <p className="text-indigo-400/60 font-medium mb-10 text-xs tracking-[0.6em] uppercase">Interactive Synthesis</p>
            
            <div className="flex flex-col items-center gap-6">
              <button 
                onClick={initialize}
                className="group relative px-16 py-6 overflow-hidden rounded-full transition-all hover:scale-105 active:scale-95 shadow-2xl"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-blue-600"></div>
                <span className="relative text-white font-black uppercase tracking-[0.2em] text-sm">Synchronize Devices</span>
              </button>
              <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">Status: {loadingStep}</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          <ParticleScene 
            template={state.template} 
            color={state.color} 
            inputData={inputData} 
          />

          {/* Close Overlay for Preview */}
          {showPreview && (
             <div className="absolute top-6 right-6 z-[55] w-56 aspect-video pointer-events-none">
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex flex-col justify-end p-4">
                  <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${inputData.handTension > 0.05 ? 'bg-green-400 shadow-[0_0_10px_#4ade80]' : 'bg-red-500'} transition-colors duration-300`} />
                      <span className="text-[9px] font-black text-white/80 uppercase tracking-wider">{handStatus}</span>
                  </div>
                </div>
                <button 
                  onClick={() => setShowPreview(false)}
                  className="absolute top-3 right-3 p-2 bg-black/40 rounded-full opacity-100 pointer-events-auto hover:bg-black/60"
                >
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
             </div>
          )}

          {!showPreview && (
            <button 
              onClick={() => setShowPreview(true)}
              className="absolute top-6 right-6 z-50 bg-white/5 backdrop-blur-md px-6 py-3 rounded-full border border-white/10 text-[10px] uppercase font-black text-white/40 hover:text-white hover:bg-white/10 transition-all pointer-events-auto"
            >
              View Tracking
            </button>
          )}

          {/* UI Overlay */}
          <div className="absolute inset-0 flex flex-col justify-between p-8 md:p-12 pointer-events-none z-40">
            {/* Header */}
            <div className="flex justify-between items-start">
              <div className="group pointer-events-auto">
                <h1 className="text-4xl font-black tracking-tighter text-white/90">ZEN</h1>
                <div className="h-1 w-12 bg-indigo-500 rounded-full mt-1"></div>
              </div>
            </div>

            {/* Dynamic Controls */}
            <div className="w-full flex flex-col md:flex-row gap-8 items-end justify-between pointer-events-auto">
              {/* Template Switcher */}
              <div className="bg-white/5 backdrop-blur-3xl border border-white/10 p-2 rounded-[2.5rem] flex flex-wrap gap-1 shadow-2xl">
                {Object.values(ParticleTemplate).map((t) => (
                  <button
                    key={t}
                    onClick={() => setState(prev => ({ ...prev, template: t }))}
                    className={`px-6 py-3 rounded-[2rem] text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-500 ${
                      state.template === t 
                        ? 'bg-white text-black shadow-xl scale-105' 
                        : 'text-white/40 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Visualization Data */}
              <div className="flex gap-8 items-center bg-white/5 backdrop-blur-3xl border border-white/10 px-8 py-6 rounded-[2.5rem] shadow-2xl">
                <div className="flex flex-col gap-5">
                  <div className="flex items-center justify-between gap-12">
                    <span className="text-[9px] font-black uppercase text-white/30 tracking-[0.2em]">Chromatic</span>
                    <div className="relative w-8 h-8 rounded-full border-2 border-white/20 p-0.5 overflow-hidden">
                      <input 
                        type="color" 
                        value={state.color}
                        onChange={(e) => setState(prev => ({ ...prev, color: e.target.value }))}
                        className="absolute inset-[-50%] w-[200%] h-[200%] cursor-pointer border-none"
                      />
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between gap-12">
                    <span className="text-[9px] font-black uppercase text-white/30 tracking-[0.2em]">Expansion</span>
                    <div className="w-32 h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-500 transition-all duration-150"
                        style={{ width: `${inputData.handTension * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-12">
                    <span className="text-[9px] font-black uppercase text-white/30 tracking-[0.2em]">Acoustic</span>
                    <div className="w-32 h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-400 transition-all duration-75"
                        style={{ width: `${inputData.audioVolume * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tutorial Tooltip */}
          <div className="absolute bottom-40 left-1/2 -translate-x-1/2 pointer-events-none text-center z-40">
            <p className="text-[10px] uppercase font-black tracking-[0.6em] text-white/20 animate-pulse transition-all">
              {inputData.handTension < 0.2 ? 'Release to expand' : 'Compress to stabilize'}
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default App;
