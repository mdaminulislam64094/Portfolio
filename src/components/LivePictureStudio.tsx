import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Brush,
  Crosshair,
  Download,
  Eye,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Undo2,
  Upload,
} from 'lucide-react';
import { PROFILE } from '../data/portfolioItems';

interface PresetPicture {
  id: string;
  label: string;
  src: string;
}

const PRESET_PICTURES: PresetPicture[] = [
  {
    id: 'suite',
    label: 'Color Grading Suite',
    src: '/src/assets/images/studio_edit_suite_sample_1797148989121.jpg',
  },
  {
    id: 'coastal',
    label: 'Coastal Music Video Still',
    src: '/src/assets/images/music_video_coastal_dusk_1797148988704.jpg',
  },
  {
    id: 'culinary',
    label: 'Commercial Culinary Frame',
    src: '/src/assets/images/commercial_culinary_reel_1797148987818.jpg',
  },
  {
    id: 'studio',
    label: 'Cox Tune Studio Session',
    src: '/src/assets/images/cox_tune_studio_session_1797148988631.jpg',
  },
];

interface TranscriptEntry {
  id: string;
  speaker: 'You' | 'Director AI' | 'Studio';
  text: string;
}

function pcmFloatToBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToPcmFloat(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 0x8000;
  }
  return float32;
}

export function LivePictureStudio() {
  const [selectedPreset, setSelectedPreset] = useState<string>(PRESET_PICTURES[0].src);
  const [baseImageUrl, setBaseImageUrl] = useState<string>(PROFILE.studioSampleImage);
  const [currentImageUrl, setCurrentImageUrl] = useState<string>(PROFILE.studioSampleImage);
  const [history, setHistory] = useState<string[]>([]);
  const [toolMode, setToolMode] = useState<'point' | 'brush'>('point');
  const [brushRadius, setBrushRadius] = useState<number>(48);
  const [point, setPoint] = useState<{ x: number; y: number } | null>({ x: 0.52, y: 0.36 });
  const [hasBrushStrokes, setHasBrushStrokes] = useState<boolean>(false);
  const [modelChoice, setModelChoice] = useState<'nano-banana-lite' | 'nano-banana-3'>(
    'nano-banana-lite'
  );
  const [instructionText, setInstructionText] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isComparingOriginal, setIsComparingOriginal] = useState<boolean>(false);

  // Live API voice state
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [isConnectingLive, setIsConnectingLive] = useState<boolean>(false);
  const [liveStatusText, setLiveStatusText] = useState<string>('Voice session idle');
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);

  // WebSocket & WebAudio refs (useRef prevents stale closures inside audio callbacks)
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const lastFrameSentAtRef = useRef<number>(0);

  const appendTranscript = useCallback((speaker: TranscriptEntry['speaker'], text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTranscripts((prev) => [
      ...prev.slice(-14),
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, speaker, text: clean },
    ]);
  }, []);

  // Draw the current image + pointer/mask overlay onto canvases
  const renderCanvases = useCallback(
    (img: HTMLImageElement, showOriginal: boolean) => {
      const displayCanvas = displayCanvasRef.current;
      const overlayCanvas = overlayCanvasRef.current;
      const maskCanvas = maskCanvasRef.current;
      if (!displayCanvas || !overlayCanvas || !maskCanvas) return;

      const w = img.naturalWidth || 1280;
      const h = img.naturalHeight || 720;

      if (displayCanvas.width !== w || displayCanvas.height !== h) {
        displayCanvas.width = w;
        displayCanvas.height = h;
      }
      if (overlayCanvas.width !== w || overlayCanvas.height !== h) {
        overlayCanvas.width = w;
        overlayCanvas.height = h;
      }
      if (maskCanvas.width !== w || maskCanvas.height !== h) {
        maskCanvas.width = w;
        maskCanvas.height = h;
        const mCtx = maskCanvas.getContext('2d');
        if (mCtx) {
          mCtx.fillStyle = '#000000';
          mCtx.fillRect(0, 0, w, h);
        }
      }

      const dCtx = displayCanvas.getContext('2d');
      if (dCtx) {
        dCtx.clearRect(0, 0, w, h);
        dCtx.drawImage(img, 0, 0, w, h);
      }

      const oCtx = overlayCanvas.getContext('2d');
      if (oCtx) {
        oCtx.clearRect(0, 0, w, h);
        if (!showOriginal) {
          if (hasBrushStrokes) {
            // Tint painted mask region in subtle amber
            const temp = document.createElement('canvas');
            temp.width = w;
            temp.height = h;
            const tCtx = temp.getContext('2d');
            if (tCtx) {
              tCtx.drawImage(maskCanvas, 0, 0);
              const imgData = tCtx.getImageData(0, 0, w, h);
              const data = imgData.data;
              for (let i = 0; i < data.length; i += 4) {
                const lum = data[i];
                if (lum > 30) {
                  data[i] = 234;
                  data[i + 1] = 179;
                  data[i + 2] = 8;
                  data[i + 3] = Math.round((lum / 255) * 110);
                } else {
                  data[i + 3] = 0;
                }
              }
              tCtx.putImageData(imgData, 0, 0);
              oCtx.drawImage(temp, 0, 0);
            }
          }

          if (point) {
            const px = point.x * w;
            const py = point.y * h;
            const radiusPx = Math.max(24, (brushRadius / 640) * w);

            oCtx.save();
            oCtx.strokeStyle = 'rgba(234, 179, 8, 0.95)';
            oCtx.lineWidth = Math.max(2, w / 360);
            oCtx.beginPath();
            oCtx.arc(px, py, radiusPx, 0, Math.PI * 2);
            oCtx.stroke();

            oCtx.fillStyle = 'rgba(234, 179, 8, 0.14)';
            oCtx.fill();

            // Crosshair ticks
            const tick = Math.max(10, w / 64);
            oCtx.beginPath();
            oCtx.moveTo(px - tick, py);
            oCtx.lineTo(px + tick, py);
            oCtx.moveTo(px, py - tick);
            oCtx.lineTo(px, py + tick);
            oCtx.stroke();

            oCtx.fillStyle = '#EAB308';
            oCtx.beginPath();
            oCtx.arc(px, py, Math.max(4, w / 180), 0, Math.PI * 2);
            oCtx.fill();
            oCtx.restore();
          }
        }
      }
    },
    [brushRadius, hasBrushStrokes, point]
  );

  // Load current image URL (or original URL when comparing) into offscreen image
  useEffect(() => {
    const srcToLoad = isComparingOriginal ? baseImageUrl : currentImageUrl;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImageRef.current = img;
      renderCanvases(img, isComparingOriginal);
    };
    img.src = srcToLoad;
  }, [baseImageUrl, currentImageUrl, isComparingOriginal, renderCanvases]);

  // Redraw overlay whenever pointer or brush updates
  useEffect(() => {
    if (loadedImageRef.current) {
      renderCanvases(loadedImageRef.current, isComparingOriginal);
    }
  }, [point, brushRadius, hasBrushStrokes, isComparingOriginal, renderCanvases]);

  const buildPayloadSnapshots = useCallback((): {
    imageBase64: string;
    mimeType: string;
    maskBase64?: string;
    annotatedFrameBase64: string;
  } | null => {
    const displayCanvas = displayCanvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    if (!displayCanvas || !overlayCanvas || !maskCanvas) return null;

    // 1. Base image as JPEG
    const imageBase64 = displayCanvas.toDataURL('image/jpeg', 0.92);

    // 2. Binary mask PNG (if brush strokes exist, use maskCanvas; if point exists, generate soft white circle on black)
    let maskBase64: string | undefined;
    if (hasBrushStrokes) {
      maskBase64 = maskCanvas.toDataURL('image/png');
    } else if (point) {
      const mTemp = document.createElement('canvas');
      mTemp.width = displayCanvas.width;
      mTemp.height = displayCanvas.height;
      const mCtx = mTemp.getContext('2d');
      if (mCtx) {
        mCtx.fillStyle = '#000000';
        mCtx.fillRect(0, 0, mTemp.width, mTemp.height);
        const px = point.x * mTemp.width;
        const py = point.y * mTemp.height;
        const r = Math.max(24, (brushRadius / 640) * mTemp.width);
        mCtx.fillStyle = '#FFFFFF';
        mCtx.beginPath();
        mCtx.arc(px, py, r, 0, Math.PI * 2);
        mCtx.fill();
        maskBase64 = mTemp.toDataURL('image/png');
      }
    }

    // 3. Annotated frame <= 1024px wide for Live API visual stream
    const scale = Math.min(1, 960 / displayCanvas.width);
    const ann = document.createElement('canvas');
    ann.width = Math.round(displayCanvas.width * scale);
    ann.height = Math.round(displayCanvas.height * scale);
    const aCtx = ann.getContext('2d');
    if (aCtx) {
      aCtx.drawImage(displayCanvas, 0, 0, ann.width, ann.height);
      aCtx.drawImage(overlayCanvas, 0, 0, ann.width, ann.height);
    }
    const annotatedFrameBase64 = ann.toDataURL('image/jpeg', 0.8);

    return {
      imageBase64,
      mimeType: 'image/jpeg',
      maskBase64,
      annotatedFrameBase64,
    };
  }, [brushRadius, hasBrushStrokes, point]);

  // Push updated frame & pointer coordinates to Live API session (throttled <= 1 FPS)
  const syncLiveFrameContext = useCallback(
    (forceFrame = false) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;

      const snapshots = buildPayloadSnapshots();
      if (!snapshots) return;

      const now = Date.now();
      const canSendVideoFrame = forceFrame || now - lastFrameSentAtRef.current >= 1000;
      if (canSendVideoFrame) {
        lastFrameSentAtRef.current = now;
      }

      ws.send(
        JSON.stringify({
          type: 'frame_context',
          imageBase64: snapshots.imageBase64,
          mimeType: snapshots.mimeType,
          maskBase64: snapshots.maskBase64,
          point,
          modelChoice,
          ...(canSendVideoFrame ? { annotatedFrameBase64: snapshots.annotatedFrameBase64 } : {}),
        })
      );
    },
    [buildPayloadSnapshots, modelChoice, point]
  );

  // Reset mask canvas
  const clearMask = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    if (maskCanvas) {
      const mCtx = maskCanvas.getContext('2d');
      if (mCtx) {
        mCtx.fillStyle = '#000000';
        mCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height);
      }
    }
    setHasBrushStrokes(false);
  }, []);

  const getNormalizedCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return { x: 0.5, y: 0.5 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const paintMaskAt = (nx: number, ny: number) => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas) return;
    const mCtx = maskCanvas.getContext('2d');
    if (!mCtx) return;
    const r = Math.max(14, (brushRadius / 640) * maskCanvas.width);
    mCtx.fillStyle = '#FFFFFF';
    mCtx.beginPath();
    mCtx.arc(nx * maskCanvas.width, ny * maskCanvas.height, r, 0, Math.PI * 2);
    mCtx.fill();
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const coords = getNormalizedCoords(e);
    setPoint(coords);

    if (toolMode === 'brush') {
      isDrawingRef.current = true;
      paintMaskAt(coords.x, coords.y);
      setHasBrushStrokes(true);
    } else {
      clearMask();
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || toolMode !== 'brush') return;
    const coords = getNormalizedCoords(e);
    setPoint(coords);
    paintMaskAt(coords.x, coords.y);
  };

  const handleCanvasPointerUp = () => {
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
    }
    syncLiveFrameContext(true);
  };

  // Switch preset image
  const handleSelectPreset = (src: string) => {
    setSelectedPreset(src);
    setBaseImageUrl(src);
    setCurrentImageUrl(src);
    setHistory([]);
    setErrorMsg(null);
    clearMask();
    setPoint({ x: 0.5, y: 0.45 });
  };

  // Upload custom picture
  const handleUploadPicture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedPreset('custom');
        setBaseImageUrl(reader.result);
        setCurrentImageUrl(reader.result);
        setHistory([]);
        setErrorMsg(null);
        clearMask();
        setPoint({ x: 0.5, y: 0.5 });
      }
    };
    reader.readAsDataURL(file);
  };

  // Manual HTTP edit via Nano Banana
  const handleManualEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instructionText.trim() || isEditing) return;

    const snapshots = buildPayloadSnapshots();
    if (!snapshots) return;

    setErrorMsg(null);
    setIsEditing(true);
    appendTranscript('You', instructionText.trim());

    try {
      const res = await fetch('/api/studio/edit-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: snapshots.imageBase64,
          mimeType: snapshots.mimeType,
          maskBase64: snapshots.maskBase64,
          point,
          instruction: instructionText.trim(),
          modelChoice,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Nano Banana edit request failed.');
      }
      setHistory((prev) => [...prev, currentImageUrl]);
      setCurrentImageUrl(data.imageDataUrl);
      setInstructionText('');
      appendTranscript('Studio', `Updated with ${data.modelUsed}`);
      syncLiveFrameContext(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete image edit.';
      setErrorMsg(msg);
      appendTranscript('Studio', msg);
    } finally {
      setIsEditing(false);
    }
  };

  // Play queued 24kHz PCM chunk from Live API
  const playAudioChunk = useCallback((base64Audio: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const floatData = base64ToPcmFloat(base64Audio);
    const buffer = ctx.createBuffer(1, floatData.length, 24000);
    buffer.getChannelData(0).set(floatData);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  }, []);

  const stopLiveSession = useCallback(() => {
    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;

    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;

    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];
    nextStartTimeRef.current = 0;

    try {
      inputCtxRef.current?.close();
    } catch {
      // ignore
    }
    inputCtxRef.current = null;

    try {
      outputCtxRef.current?.close();
    } catch {
      // ignore
    }
    outputCtxRef.current = null;

    try {
      wsRef.current?.close();
    } catch {
      // ignore
    }
    wsRef.current = null;

    setIsLiveConnected(false);
    setIsConnectingLive(false);
    setLiveStatusText('Voice session idle');
  }, []);

  useEffect(() => {
    return () => {
      stopLiveSession();
    };
  }, [stopLiveSession]);

  const startLiveSession = async () => {
    if (isLiveConnected || isConnectingLive) return;
    setErrorMsg(null);
    setIsConnectingLive(true);
    setLiveStatusText('Connecting mic & Live API...');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(`${protocol}://${window.location.host}/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        setLiveStatusText('Initializing Gemini Live session...');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ready') {
            setIsConnectingLive(false);
            setIsLiveConnected(true);
            setLiveStatusText('Listening — point at part of the picture and speak');
            syncLiveFrameContext(true);

            // Start streaming 16kHz mic audio
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;
            source.connect(processor);
            processor.connect(inputCtx.destination);

            processor.onaudioprocess = (audioEvent) => {
              const currentWs = wsRef.current;
              if (!currentWs || currentWs.readyState !== WebSocket.OPEN) return;
              const pcm = pcmFloatToBase64(audioEvent.inputBuffer.getChannelData(0));
              currentWs.send(JSON.stringify({ type: 'audio', data: pcm }));
            };
          } else if (msg.type === 'audio' && msg.data) {
            playAudioChunk(msg.data);
          } else if (msg.type === 'interrupted') {
            activeSourcesRef.current.forEach((src) => {
              try {
                src.stop();
              } catch {
                // ignore
              }
            });
            activeSourcesRef.current = [];
            if (outputCtxRef.current) {
              nextStartTimeRef.current = outputCtxRef.current.currentTime;
            }
          } else if (msg.type === 'input_transcript' && msg.text) {
            appendTranscript('You', msg.text);
          } else if (msg.type === 'output_transcript' && msg.text) {
            appendTranscript('Director AI', msg.text);
          } else if (msg.type === 'edit_started') {
            setIsEditing(true);
            setLiveStatusText(`Editing ${msg.regionSummary || 'pointed area'} with Nano Banana...`);
          } else if (msg.type === 'edited_image' && msg.imageDataUrl) {
            setIsEditing(false);
            setHistory((prev) => [...prev, currentImageUrl]);
            setCurrentImageUrl(msg.imageDataUrl);
            setLiveStatusText('Listening — edit applied');
            appendTranscript('Studio', `Applied edit (${msg.modelUsed}): ${msg.instruction}`);
          } else if (msg.type === 'edit_error') {
            setIsEditing(false);
            setErrorMsg(msg.error || 'Nano Banana edit failed.');
            setLiveStatusText('Listening — edit error');
          } else if (msg.type === 'error') {
            setErrorMsg(msg.error || 'Live API error.');
            stopLiveSession();
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        setErrorMsg('WebSocket connection to Live API closed unexpectedly.');
        stopLiveSession();
      };

      ws.onclose = () => {
        setIsLiveConnected(false);
        setIsConnectingLive(false);
      };
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Microphone access or Live API setup failed.';
      setErrorMsg(msg);
      stopLiveSession();
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCurrentImageUrl(prev);
  };

  const handleResetImage = () => {
    setCurrentImageUrl(baseImageUrl);
    setHistory([]);
    clearMask();
    setErrorMsg(null);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = currentImageUrl;
    link.download = `aminul-studio-edit-${Date.now()}.png`;
    link.click();
  };

  return (
    <section id="picture-studio" className="border-t border-zinc-800/80 py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#EAB308]">
              03. Interactive Creative Direction Lab
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100 sm:text-4xl text-balance">
              Point &amp; Voice Picture Editor
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
              Select a still or upload your own picture, click or brush the exact spot you want adjusted, and speak out
              loud via the Gemini Live API or type an instruction to transform that region with Nano Banana.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-800 bg-[#111317] p-1"
              role="group"
              aria-label="Select Nano Banana editing mode"
            >
              <button
                type="button"
                onClick={() => setModelChoice('nano-banana-lite')}
                className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  modelChoice === 'nano-banana-lite'
                    ? 'bg-[#EAB308] text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Nano Banana Fast
              </button>
              <button
                type="button"
                onClick={() => setModelChoice('nano-banana-3')}
                className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  modelChoice === 'nano-banana-3'
                    ? 'bg-[#EAB308] text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Nano Banana 3 Mask
              </button>
            </div>
          </div>
        </div>

        {/* Preset Strip & Upload */}
        <div className="mt-8 flex flex-col gap-3 border-b border-zinc-800/80 pb-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_PICTURES.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.src)}
                className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedPreset === preset.src
                    ? 'border-[#EAB308] bg-[#EAB308]/10 text-[#FDE047]'
                    : 'border-zinc-800 bg-[#111317] text-zinc-300 hover:border-zinc-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <label className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-[#111317] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#EAB308] hover:text-[#FDE047] whitespace-nowrap shrink-0 sm:w-auto">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upload Picture</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleUploadPicture}
              className="sr-only"
            />
          </label>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-3 text-xs text-amber-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            <p className="leading-relaxed">{errorMsg}</p>
          </div>
        )}

        {/* Main Studio Workspace */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Picture Canvas */}
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#111317]">
              {/* Toolbar */}
              <div className="flex flex-col gap-3 border-b border-zinc-800 px-3.5 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setToolMode('point')}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      toolMode === 'point'
                        ? 'bg-[#EAB308] text-zinc-950'
                        : 'border border-zinc-700 text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Point Spot</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setToolMode('brush')}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      toolMode === 'brush'
                        ? 'bg-[#EAB308] text-zinc-950'
                        : 'border border-zinc-700 text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Brush className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Brush Area</span>
                  </button>

                  <div className="flex items-center gap-2 pl-1">
                    <label htmlFor="target-radius" className="text-xs text-zinc-400">
                      Radius
                    </label>
                    <input
                      id="target-radius"
                      type="range"
                      min={18}
                      max={110}
                      value={brushRadius}
                      onChange={(e) => setBrushRadius(Number(e.target.value))}
                      className="w-20 accent-[#EAB308] sm:w-24"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {history.length > 0 && (
                    <>
                      <button
                        type="button"
                        onPointerDown={() => setIsComparingOriginal(true)}
                        onPointerUp={() => setIsComparingOriginal(false)}
                        onPointerLeave={() => setIsComparingOriginal(false)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500 whitespace-nowrap shrink-0"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hold Original</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleUndo}
                        aria-label="Undo last edit"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-500 whitespace-nowrap shrink-0"
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Undo</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={handleResetImage}
                    aria-label="Reset image and mask"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-500 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    aria-label="Download edited image"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#EAB308] whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save</span>
                  </button>
                </div>
              </div>

              {/* Canvas Container */}
              <div className="relative aspect-video w-full select-none bg-black">
                <canvas
                  ref={displayCanvasRef}
                  className="h-full w-full object-contain"
                />
                <canvas
                  ref={overlayCanvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  className="absolute inset-0 h-full w-full cursor-crosshair touch-none object-contain"
                />
                <canvas ref={maskCanvasRef} className="hidden" />

                {isEditing && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
                    <div className="flex items-center gap-3 rounded-lg border border-zinc-700 bg-[#111317] px-4 py-2.5 text-xs font-medium text-zinc-100">
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#EAB308]" aria-hidden="true" />
                      <span>Rendering region edit with Nano Banana...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Coordinate Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-400 sm:px-4">
                <span>
                  {toolMode === 'point'
                    ? 'Tap or click anywhere on the picture to target that area.'
                    : 'Drag across the picture to paint the exact area you want changed.'}
                </span>
                <span className="font-mono-tabular text-zinc-300">
                  {point
                    ? `Target X ${Math.round(point.x * 100)}% · Y ${Math.round(point.y * 100)}%`
                    : 'No point selected'}
                </span>
              </div>
            </div>
          </div>

          {/* Live Voice & Prompt Panel */}
          <div className="flex flex-col justify-between gap-5 rounded-xl border border-zinc-800 bg-[#111317] p-4 sm:p-5 lg:col-span-4">
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-zinc-100">
                  Live Voice Director
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Connect your microphone to speak directly with Gemini Live while pointing at the picture.
                </p>
              </div>

              <button
                type="button"
                onClick={isLiveConnected ? stopLiveSession : startLiveSession}
                disabled={isConnectingLive}
                className={`flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg px-4 py-3 text-xs font-semibold transition-colors ${
                  isLiveConnected
                    ? 'border border-red-500/60 bg-red-950/50 text-red-200 hover:bg-red-950'
                    : 'bg-[#EAB308] text-zinc-950 hover:bg-[#FACC15]'
                } disabled:opacity-60`}
              >
                {isConnectingLive ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : isLiveConnected ? (
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isConnectingLive
                    ? 'Connecting Live API...'
                    : isLiveConnected
                      ? 'Stop Voice Session'
                      : 'Start Live Voice Session'}
                </span>
              </button>

              <p className="text-xs text-zinc-400">{liveStatusText}</p>

              {/* Transcript Feed */}
              <div className="h-44 overflow-y-auto rounded-lg border border-zinc-800/90 bg-[#0B0D10] p-3.5 text-xs sm:h-52">
                {transcripts.length === 0 ? (
                  <p className="text-zinc-500">
                    Example: Click the sky or lamp, start voice, and say &ldquo;Make this glow warm golden hour&rdquo;
                    or &ldquo;Replace this object with a vintage film slate.&rdquo;
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {transcripts.map((entry) => (
                      <div key={entry.id} className="leading-relaxed">
                        <span
                          className={`font-semibold ${
                            entry.speaker === 'You'
                              ? 'text-zinc-200'
                              : entry.speaker === 'Director AI'
                                ? 'text-[#EAB308]'
                                : 'text-zinc-400'
                          }`}
                        >
                          {entry.speaker}:{' '}
                        </span>
                        <span className="text-zinc-300">{entry.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Direct Text Instruction Fallback */}
            <form onSubmit={handleManualEdit} className="space-y-2.5 border-t border-zinc-800 pt-4">
              <label htmlFor="manual-edit-input" className="block text-xs font-medium text-zinc-300">
                Or describe the change in text
              </label>
              <div className="flex gap-2">
                <input
                  id="manual-edit-input"
                  type="text"
                  value={instructionText}
                  onChange={(e) => setInstructionText(e.target.value)}
                  placeholder="e.g. Change jacket to dark leather..."
                  className="min-h-[42px] min-w-0 flex-1 rounded-lg border border-zinc-800 bg-[#0B0D10] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#EAB308] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isEditing || !instructionText.trim()}
                  aria-label="Apply text edit"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
