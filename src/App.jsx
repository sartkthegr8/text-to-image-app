import { useState } from "react";
import "./App.css";
import Studio from "./Studio.jsx";
import Chat from "./Chat.jsx";
import GIF from "gif.js/dist/gif.js";
import gifWorker from "gif.js/dist/gif.worker.js?url";
const DETAIL =
  ", ultra detailed, sharp focus, intricate details, high resolution, masterpiece quality, crisp textures";
const STYLES = [
  {
    id: "realism-sd",
    label: "📷 Realism (SD-style)",
    suffix:
      ", photorealistic portrait, natural skin texture, soft diffused light, shallow depth of field, RAW photo, lifelike details",
  },
  {
    id: "realistic",
    label: "📸 Realistic",
    suffix:
      ", ultra realistic photography, 85mm lens, detailed skin texture, natural light",
  },
  {
    id: "anime",
    label: "🌸 Anime",
    suffix:
      ", anime style, vibrant, clean lineart, studio quality illustration",
  },
  {
    id: "digital",
    label: "🎨 Digital Art",
    suffix: ", digital art, rich colors, highly detailed concept art",
  },
  {
    id: "3d",
    label: "🧊 3D Render",
    suffix:
      ", 3D render, octane render, soft studio lighting, subsurface scattering",
  },
  {
    id: "oil",
    label: "🖼️ Oil Painting",
    suffix: ", classical oil painting, textured brushstrokes, canvas texture",
  },
  {
    id: "cyberpunk",
    label: "🌆 Cyberpunk",
    suffix: ", cyberpunk, neon lights, futuristic, cinematic",
  },
];
const SIZES = [
  { id: "square", label: "⬛ Square 1536", w: 1536, h: 1536 },
  { id: "wide", label: "▬ Wide 1920×1080", w: 1920, h: 1080 },
  { id: "portrait", label: "▮ Portrait 1152×1536", w: 1152, h: 1536 },
  { id: "tall", label: "📱 Story 1080×1920", w: 1080, h: 1920 },
];
const IDEAS = [
  "a cat astronaut on the moon",
  "a cozy cabin in a snowy forest at sunset",
  "a futuristic city floating above clouds",
  "a dragon reading a book in a library",
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export default function App() {
  const [prompt, setPrompt] = useState("a cat astronaut on the moon");
  const [style, setStyle] = useState(STYLES[0]);
  const [size, setSize] = useState(SIZES[0]);
  const [mode, setMode] = useState("image");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [image, setImage] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  async function fetchImage(p, w, h, seed) {
    const url =
      "https://image.pollinations.ai/prompt/" +
      encodeURIComponent(p + style.suffix + DETAIL) +
      "?width=" +
      w +
      "&height=" +
      h +
      "&seed=" +
      seed +
      "&model=flux&enhance=true&nologo=true";
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await fetch(url);
      if (res.ok) {
        const blob = await res.blob();
        if (blob.type.startsWith("image")) return blob;
      }
      if (res.status === 402 || res.status === 429) {
        setStatus(
          "Free tier is busy (rate limit) — auto-retrying in " +
            20 * (attempt + 1) +
            "s…",
        );
        await sleep(20000 * (attempt + 1));
        continue;
      }
      throw new Error("Generation failed (" + res.status + ")");
    }
    throw new Error(
      "Free tier rate limit — please wait a minute and try again.",
    );
  }
  async function makeGif(blob) {
    setStatus("Stitching 12 animated frames into a GIF…");
    const bmp = await createImageBitmap(blob);
    const S = 512;
    const gif = new GIF({
      workers: 2,
      quality: 10,
      width: S,
      height: S,
      workerScript: gifWorker,
    });
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const zoom = 1 + t * 0.18;
      const c = document.createElement("canvas");
      c.width = S;
      c.height = S;
      const ctx = c.getContext("2d");
      const sw = bmp.width / zoom,
        sh = bmp.height / zoom;
      const sx =
          (bmp.width - sw) * (0.5 + 0.18 * Math.sin(t * Math.PI * 2) * 0.3),
        sy = (bmp.height - sh) * (0.5 - 0.12 * t);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, S, S);
      gif.addFrame(c, { delay: 120, copy: true });
    }
    return await new Promise((resolve, reject) => {
      gif.on("finished", resolve);
      gif.on("abort", reject);
      gif.render();
    });
  }
  async function generate() {
    const p = prompt.trim();
    if (!p || loading) return;
    setLoading(true);
    setError("");
    setStatus(
      mode === "gif"
        ? "Generating base art for your GIF (HD flux model)…"
        : "Generating HD image (flux model, enhanced)…",
    );
    const seed = Math.floor(Math.random() * 1000000);
    try {
      if (mode === "gif") {
        const blob = await fetchImage(p, 1024, 1024, seed);
        const gifBlob = await makeGif(blob);
        const item = {
          url: URL.createObjectURL(gifBlob),
          prompt: p,
          style: style.label,
          size: "GIF 512×512 • 12 frames",
          seed,
          ext: "gif",
        };
        setImage(item);
        setHistory((h) => [item, ...h].slice(0, 12));
      } else {
        const blob = await fetchImage(p, size.w, size.h, seed);
        const item = {
          url: URL.createObjectURL(blob),
          prompt: p,
          style: style.label,
          size: size.label + " • flux HD",
          seed,
          ext: "jpg",
        };
        setImage(item);
        setHistory((h) => [item, ...h].slice(0, 12));
      }
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
      setStatus("");
    }
  }
  function download() {
    if (!image) return;
    const a = document.createElement("a");
    a.href = image.url;
    a.download = "text-to-image-" + image.seed + "." + (image.ext || "jpg");
    a.click();
  }
  return (
    <div className="page">
      <header>
        <div className="badge">
          ✨ Free • No API key • Pollinations flux HD • GIF mode
        </div>
        <h1>
          Text to <span>Image</span>
        </h1>
        <p>
          Describe anything you imagine and watch AI turn your words into art —
          now in HD, or as an animated GIF.
        </p>
      </header>
      <Studio />
      <main className="layout">
        <section className="panel controls">
          <label>Mode</label>
          <div className="grid">
            <button
              className={mode === "image" ? "chip active" : "chip"}
              onClick={() => setMode("image")}
            >
              🖼️ HD Image
            </button>
            <button
              className={mode === "gif" ? "chip active" : "chip"}
              onClick={() => setMode("gif")}
            >
              🎞️ Animated GIF
            </button>
          </div>
          <label>Your prompt</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            placeholder="A majestic castle on a floating island…"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) generate();
            }}
          />
          <div className="ideas">
            {IDEAS.map((i) => (
              <button key={i} onClick={() => setPrompt(i)}>
                {i}
              </button>
            ))}
          </div>
          <label>Style</label>
          <div className="grid">
            {STYLES.map((s) => (
              <button
                key={s.id}
                className={style.id === s.id ? "chip active" : "chip"}
                onClick={() => setStyle(s)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <label>Size / aspect (HD)</label>
          <div className="grid">
            {SIZES.map((s) => (
              <button
                key={s.id}
                className={size.id === s.id ? "chip active" : "chip"}
                onClick={() => setSize(s)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button
            className="generate"
            onClick={generate}
            disabled={loading || !prompt.trim()}
          >
            {loading
              ? "🎨 " + (status || "Creating…")
              : mode === "gif"
                ? "🎞️ Generate GIF"
                : "✨ Generate HD Image"}
          </button>
          {error && <div className="error">{error}</div>}
          <small>
            HD flux model + prompt enhancement. Free tier can rate-limit (402) —
            the app auto-retries. GIF mode animates generated art into a
            12-frame downloadable GIF.
          </small>
        </section>
        <section className="panel preview">
          {loading ? (
            <div className="empty">
              <div className="spinner"></div>
              <h3>{status || "Creating your masterpiece…"}</h3>
              <p>{prompt}</p>
            </div>
          ) : image ? (
            <>
              <img src={image.url} alt={image.prompt} />
              <div className="meta">
                <div>
                  <strong>{image.prompt}</strong>
                  <br />
                  <span>
                    {image.style} • {image.size} • seed {image.seed}
                  </span>
                </div>
                <button className="download" onClick={download}>
                  ⬇ Download {image.ext === "gif" ? "GIF" : ""}
                </button>
              </div>
            </>
          ) : (
            <div className="empty">
              <div className="big">🖼️</div>
              <h3>Your image will appear here</h3>
              <p>Enter a prompt, pick a style, and hit Generate.</p>
            </div>
          )}
        </section>
      </main>
      <Chat />
      {history.length > 0 && (
        <section className="history">
          <h2>History</h2>
          <div className="thumbs">
            {history.map((h, i) => (
              <button key={i} onClick={() => setImage(h)} title={h.prompt}>
                <img src={h.url} alt={h.prompt} />
                <span>{h.prompt}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <footer>
        Built with React + Vite • Images by Pollinations flux • GIFs by gif.js
      </footer>
    </div>
  );
}
