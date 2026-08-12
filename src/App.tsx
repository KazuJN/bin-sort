import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type { BinGuide } from "./bins";
import { loadBinModel, type BinModel } from "./model";
import "./App.css";

type Prediction = {
  label: string;
  confidence: number;
  bin: BinGuide;
};

export default function App() {
  const [model, setModel] = useState<BinModel | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [busy, setBusy] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loaded: BinModel | null = null;

    async function load() {
      try {
        loaded = await loadBinModel();
        if (!cancelled) {
          setModel(loaded);
          setStatus("ready");
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setStatus("error");
          setErrorMsg(err instanceof Error ? err.message : "Failed to load model");
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
      stopCamera();
      loaded?.dispose();
    };
  }, [stopCamera]);

  const classifyElement = useCallback(
    async (el: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement) => {
      if (!model) return;
      setBusy(true);
      try {
        setPrediction(await model.predictDemoItem(el));
      } finally {
        setBusy(false);
      }
    },
    [model],
  );

  const onFile = async (file: File | undefined) => {
    if (!file || !model) return;
    stopCamera();
    const url = URL.createObjectURL(file);
    setPreview(url);
    setPrediction(null);

    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = async () => {
        await classifyElement(img);
        resolve();
      };
      img.onerror = () => reject(new Error("Could not read image"));
      img.src = url;
    });
  };

  const startCamera = async () => {
    if (!model) return;
    setPrediction(null);
    setPreview(null);
    setErrorMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOn(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Camera permission denied — use Upload instead.",
      );
    }
  };

  const snapFromCamera = async () => {
    const video = videoRef.current;
    if (!video || !model) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const url = canvas.toDataURL("image/jpeg", 0.92);
    setPreview(url);
    await classifyElement(canvas);
  };

  const pct = prediction ? Math.round(prediction.confidence * 100) : 0;

  return (
    <div className="app">
      <header className="hero">
        <p className="brand">Bin Sort</p>
        <h1>Snap it. Sort it.</h1>
        <p className="lede">
          Demo prototype — recognises a <strong>banana</strong> or{" "}
          <strong>bottle</strong>, then shows which bin it belongs in.
        </p>
      </header>

      <main className="panel">
        {status === "loading" && (
          <p className="status" role="status">
            Loading MobileNet (~first visit downloads the model)…
          </p>
        )}
        {(status === "error" || errorMsg) && status !== "loading" && (
          <p className="status error" role="alert">
            {status === "error"
              ? `Couldn’t load the model. ${errorMsg}`
              : errorMsg}
          </p>
        )}

        {status === "ready" && (
          <>
            <div className="actions">
              <button
                type="button"
                className="btn primary"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
              >
                Upload photo
              </button>
              {!cameraOn ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => void startCamera()}
                  disabled={busy}
                >
                  Use camera
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => void snapFromCamera()}
                    disabled={busy}
                  >
                    Capture
                  </button>
                  <button type="button" className="btn" onClick={stopCamera}>
                    Stop camera
                  </button>
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
            </div>

            <div className="stage">
              {cameraOn && (
                <video
                  ref={videoRef}
                  className="preview"
                  playsInline
                  muted
                  autoPlay
                />
              )}
              {!cameraOn && preview && (
                <img className="preview" src={preview} alt="Selected item" />
              )}
              {!cameraOn && !preview && (
                <div className="placeholder">
                  <span>Upload or capture a banana or bottle</span>
                </div>
              )}
            </div>

            {busy && (
              <p className="status" role="status">
                Identifying…
              </p>
            )}

            {prediction && !busy && (
              <section
                className="result"
                style={
                  {
                    "--bin": prediction.bin.color,
                    "--bin-ink": prediction.bin.textOn,
                  } as CSSProperties
                }
              >
                <div className="result-bin">
                  <span className="result-kicker">Put it in the</span>
                  <p className="result-name">{prediction.bin.shortLabel} bin</p>
                  <p className="result-full">{prediction.bin.label}</p>
                </div>
                <div className="result-meta">
                  <p>
                    Detected: <strong>{prediction.label}</strong> · {pct}%
                    confidence
                  </p>
                  <p className="tip">{prediction.bin.tip}</p>
                </div>
              </section>
            )}

            <ul className="legend">
              <li>
                <span className="swatch green" /> Banana → green / FOGO
              </li>
              <li>
                <span className="swatch yellow" /> Bottle → yellow / recycling
              </li>
            </ul>
          </>
        )}
      </main>

      <footer className="foot">
        <p>
          Uses open-source MobileNet in your browser. For this demo it always
          chooses between banana and bottle (ignores unrelated ImageNet labels).
          Bin colours are NSW-style — check your local council for real rules.
        </p>
      </footer>
    </div>
  );
}
