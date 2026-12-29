import { useState } from "react";
import "./App.css";
const STYLES = [
  {
    id: "realistic",
    label: "📸 Realistic",
    suffix: ", ultra realistic photography, detailed, natural light",
  },
  {
    id: "anime",
    label: "🌸 Anime",
    suffix: ", anime style, vibrant, studio quality illustration",
  },
  {
    id: "digital",
    label: "🎨 Digital Art",
    suffix: ", digital art, rich colors, highly detailed concept art",
  },
  {
    id: "3d",
    label: "🧊 3D Render",
    suffix: ", 3D render, octane render, soft studio lighting",
  },
  {
    id: "oil",
    label: "🖼️ Oil Painting",
    suffix: ", classical oil painting, textured brushstrokes",
  },
  {
    id: "cyberpunk",
    label: "🌆 Cyberpunk",
    suffix: ", cyberpunk, neon lights, futuristic, cinematic",
  },
];
const SIZES = [
  { id: "square", label: "⬛ Square 1:1", w: 1024, h: 1024 },
  { id: "wide", label: "▬ Wide 16:9", w: 1280, h: 720 },
  { id: "portrait", label: "▮ Portrait 3:4", w: 768, h: 1024 },
  { id: "tall", label: "📱 Story 9:16", w: 720, h: 1280 },
];
const IDEAS = [
  "a cat astronaut on the moon",
  "a cozy cabin in a snowy forest at sunset",
  "a futuristic city floating above clouds",
  "a dragon reading a book in a library",
];
export default function App() {
  const [prompt, setPrompt] = useState("a cat astronaut on the moon");
  const [style, setStyle] = useState(STYLES[0]);
  const [size, setSize] = useState(SIZES[0]);
  const [loading, setLoading] = useState(false);
  const [image, setImage] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  async function generate() {
    const p = prompt.trim();
    if (!p || loading) return;
    setLoading(true);
    setError("");
    const seed = Math.floor(Math.random() * 1000000);
    const url =
      "https://image.pollinations.ai/prompt/" +
      encodeURIComponent(p + style.suffix) +
      "?width=" +
      size.w +
      "&height=" +
      size.h +
      "&seed=" +
      seed +
      "&nologo=true";
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Generation failed (" + res.status + ")");
      const blob = await res.blob();
      if (!blob.type.startsWith("image"))
        throw new Error("No image returned, please try again");
      const item = {
        url: URL.createObjectURL(blob),
        prompt: p,
        style: style.label,
        size: size.label,
        seed,
      };
      setImage(item);
      setHistory((h) => [item, ...h].slice(0, 12));
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }
  function download() {
    if (!image) return;
    const a = document.createElement("a");
    a.href = image.url;
    a.download = "text-to-image-" + image.seed + ".jpg";
    a.click();
  }
  return (
    <div className="page">
      <header>
        <div className="badge">✨ Free • No API key • Pollinations</div>
        <h1>
          Text to <span>Image</span>
        </h1>
        <p>
          Describe anything you imagine and watch AI turn your words into art.
        </p>
      </header>
      <main className="layout">
        <section className="panel controls">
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
          <label>Size / aspect</label>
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
            {loading ? "🎨 Creating your image…" : "✨ Generate Image"}
          </button>
          {error && <div className="error">{error}</div>}
          <small>
            Tip: press Ctrl + Enter to generate. Generation usually takes a few
            seconds.
          </small>
        </section>
        <section className="panel preview">
          {loading ? (
            <div className="empty">
              <div className="spinner"></div>
              <h3>Creating your masterpiece…</h3>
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
                  ⬇ Download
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
      <footer>Built with React + Vite • Images by Pollinations</footer>
    </div>
  );
}
