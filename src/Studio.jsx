import { useEffect, useRef, useState } from "react";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HORDE_MODELS = [
  "Deliberate",
  "Realistic Vision",
  "AbsoluteReality",
  "Dreamshaper",
  "stable_diffusion",
];
const MAP = [
  ["ladki", "young woman"],
  ["ladka", "young man"],
  ["sundar", "beautiful"],
  ["laal", "red"],
  ["neeli", "blue"],
  ["neela", "blue"],
  ["gulabi", "pink"],
  ["saree", "elegant saree"],
  ["lehenga", "elegant lehenga"],
  ["pahad", "mountains"],
  ["samundar", "sea"],
  ["baarish", "rain"],
  ["raat", "night"],
  ["subah", "morning"],
  ["shaam", "evening"],
  ["chaand", "moon"],
  ["taare", "stars"],
  ["phool", "flowers"],
  ["chai", "chai tea"],
  ["rooftop par", "on a rooftop"],
  ["chhat par", "on a rooftop"],
  ["sunset ke saath", "at sunset golden hour"],
  ["mein", "wearing"],
  ["ke saath", "with"],
  ["par", "on"],
  ["ek", "a"],
  ["banao", ""],
  ["dikhao", ""],
];
function toEnglish(t) {
  let o = " " + t.toLowerCase() + " ";
  for (const [a, b] of MAP) o = o.split(" " + a + " ").join(" " + b + " ");
  return o.replace(/\s+/g, " ").trim();
}
function load(k, d) {
  try {
    return JSON.parse(localStorage.getItem(k)) || d;
  } catch (e) {
    return d;
  }
}
async function pollinations(prompt) {
  const seed = Math.floor(Math.random() * 1000000);
  const url =
    "https://image.pollinations.ai/prompt/" +
    encodeURIComponent(
      prompt +
        ", ultra detailed, sharp focus, cinematic lighting, masterpiece quality, elegant, tasteful",
    ) +
    "?width=1152&height=1536&seed=" +
    seed +
    "&model=flux&enhance=true&nologo=true";
  for (let a = 0; a < 3; a++) {
    const r = await fetch(url);
    if (r.ok) {
      const b = await r.blob();
      if (b.type.startsWith("image")) return url;
    }
    if (r.status === 402 || r.status === 429) {
      await sleep(20000);
      continue;
    }
    throw new Error("Pollinations " + r.status);
  }
  throw new Error("Pollinations rate limit");
}
async function horde(prompt, model, source, onProgress) {
  const body = {
    prompt:
      prompt +
      ", photorealistic, natural skin texture, ultra detailed, sharp focus, elegant, tasteful",
    params: {
      width: 512,
      height: 768,
      steps: 25,
      cfg_scale: 7,
      sampler_name: "k_dpmpp_2m",
      n: 1,
    },
    nsfw: false,
    censor_nsfw: true,
    models: [model],
    r2: true,
  };
  if (source) {
    body.source_image = source.split(",")[1];
    body.source_processing = "img2img";
    body.params.denoising_strength = 0.55;
  }
  const res = await fetch("https://stablehorde.net/api/v2/generate/async", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: "0000000000",
      "Client-Agent": "text-to-image-studio:1.0:github-sartkthegr8",
    },
    body: JSON.stringify(body),
  });
  if (res.ok == false) throw new Error("Horde submit " + res.status);
  const data = await res.json();
  const id = data.id;
  for (let i = 0; i < 60; i++) {
    await sleep(5000);
    const c = await (
      await fetch("https://stablehorde.net/api/v2/generate/check/" + id)
    ).json();
    onProgress(
      "AI Horde queue position " +
        c.queue_position +
        ", wait ~" +
        c.wait_time +
        "s",
    );
    if (c.faulted) throw new Error("Horde faulted");
    if (c.done) {
      const s = await (
        await fetch("https://stablehorde.net/api/v2/generate/status/" + id)
      ).json();
      const img = s.generations[0].img;
      return img.startsWith("http") ? img : "data:image/webp;base64," + img;
    }
  }
  throw new Error("Horde timeout");
}
export default function Studio() {
  const [chats, setChats] = useState(() =>
    load("studioChats", [
      {
        id: 1,
        title: "Pehli chat",
        messages: [
          {
            role: "bot",
            text: "Namaste! 🙏 Main tumhara AI Studio hoon. Hinglish mein bolo, image yahi banegi. Photo upload karke bhi bol sakte ho!",
          },
        ],
      },
    ]),
  );
  const [activeId, setActiveId] = useState(1);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [backend, setBackend] = useState(() =>
    load("studioBackend", "pollinations"),
  );
  const [hordeModel, setHordeModel] = useState("Deliberate");
  const [uploads, setUploads] = useState([]);
  const [characters, setCharacters] = useState(() =>
    load("studioCharacters", [
      {
        id: 1,
        name: "Aisha",
        desc: "young Indian woman, long dark hair, warm smile, elegant style",
      },
    ]),
  );
  const [activeChar, setActiveChar] = useState(null);
  const [charName, setCharName] = useState("");
  const [charDesc, setCharDesc] = useState("");
  const [gallery, setGallery] = useState(() => load("studioGallery", []));
  const [view, setView] = useState("chat");
  const fileRef = useRef(null);
  const active = chats.find((c) => c.id === activeId) || chats[0];
  useEffect(() => {
    localStorage.setItem("studioChats", JSON.stringify(chats));
  }, [chats]);
  useEffect(() => {
    localStorage.setItem("studioCharacters", JSON.stringify(characters));
  }, [characters]);
  useEffect(() => {
    localStorage.setItem("studioGallery", JSON.stringify(gallery.slice(0, 30)));
  }, [gallery]);
  useEffect(() => {
    localStorage.setItem("studioBackend", JSON.stringify(backend));
  }, [backend]);
  function addMsg(m) {
    setChats((cs) =>
      cs.map((c) =>
        c.id === active.id
          ? {
              ...c,
              title:
                c.messages.length <= 1 && m.role === "user"
                  ? m.text.slice(0, 34)
                  : c.title,
              messages: [...c.messages, m],
            }
          : c,
      ),
    );
  }
  function handleFiles(files) {
    [...files]
      .filter((f) => f.type.startsWith("image"))
      .forEach((f) => {
        const r = new FileReader();
        r.onload = () =>
          setUploads((u) => [...u, { name: f.name, url: r.result }]);
        r.readAsDataURL(f);
      });
  }
  async function send() {
    const text = input.trim();
    if ((text === "" && uploads.length === 0) || busy) return;
    setInput("");
    setBusy(true);
    const ups = uploads;
    setUploads([]);
    addMsg({
      role: "user",
      text: text || "Is photo jaisi image banao",
      images: ups.map((u) => u.url),
    });
    const scene =
      (activeChar ? activeChar.desc + ", " : "") +
      toEnglish(text || "beautiful portrait based on reference photo");
    addMsg({
      role: "bot",
      text:
        "Samajh gayi! " +
        (backend === "horde"
          ? "AI Horde (" + hordeModel + ") se"
          : "Flux HD se") +
        " image bana rahi hoon, thoda wait karo ✨",
    });
    try {
      let url;
      if (backend === "horde") {
        try {
          url = await horde(scene, hordeModel, ups[0]?.url, setProgress);
        } catch (e) {
          setProgress("Horde slow/fail, Pollinations fallback…");
          url = await pollinations(scene);
        }
      } else {
        url = await pollinations(scene);
      }
      addMsg({
        role: "bot",
        text: "Ye lo! Pasand aayi? Aur change chahiye toh bolo 😊",
        image: url,
      });
      setGallery((g) => [{ url, prompt: text, backend }, ...g]);
    } catch (e) {
      addMsg({ role: "bot", text: "Arre, nahi ban payi: " + e.message });
    } finally {
      setBusy(false);
      setProgress("");
    }
  }
  return (
    <section
      className="studio"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        handleFiles(e.dataTransfer.files);
      }}
    >
      <aside className="side">
        <h2>✨ AI Studio</h2>
        <button
          className="newChat"
          onClick={() => {
            const id = Date.now();
            setChats((cs) => [
              {
                id,
                title: "Nayi chat",
                messages: [{ role: "bot", text: "Batao, kya banau?" }],
              },
              ...cs,
            ]);
            setActiveId(id);
            setView("chat");
          }}
        >
          + New Chat
        </button>
        <div className="sideList">
          {chats.map((c) => (
            <button
              key={c.id}
              className={c.id === active.id ? "sideItem active" : "sideItem"}
              onClick={() => {
                setActiveId(c.id);
                setView("chat");
              }}
            >
              {c.title}
            </button>
          ))}
        </div>
        <nav className="sideNav">
          {["chat", "characters", "gallery", "settings"].map((v) => (
            <button
              key={v}
              className={view === v ? "active" : ""}
              onClick={() => setView(v)}
            >
              {v === "chat"
                ? "💬 Chat"
                : v === "characters"
                  ? "👤 Characters"
                  : v === "gallery"
                    ? "🖼️ Gallery"
                    : "⚙️ Settings"}
            </button>
          ))}
        </nav>
      </aside>
      <div className="mainPane">
        {view === "chat" && (
          <>
            <div className="studioHead">
              <strong>{active.title}</strong>
              <span>
                {backend === "horde"
                  ? "AI Horde • " + hordeModel
                  : "Pollinations Flux HD"}
                {activeChar ? " • Character: " + activeChar.name : ""}
              </span>
            </div>
            <div className="studioChat">
              {active.messages.map((m, i) => (
                <div key={i} className={"bubbleRow " + m.role}>
                  <div className={"bubble " + m.role}>
                    <p>{m.text}</p>
                    {m.images &&
                      m.images.map((u, j) => (
                        <img key={j} src={u} alt="upload" />
                      ))}
                    {m.image && (
                      <>
                        <img src={m.image} alt="generated" />
                        <a
                          className="download chatDl"
                          href={m.image}
                          download
                          target="_blank"
                          rel="noreferrer"
                        >
                          ⬇ Download
                        </a>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="bubbleRow bot">
                  <div className="bubble bot typing">
                    {progress || "Image bana rahi hoon…"}
                  </div>
                </div>
              )}
            </div>
            {uploads.length > 0 && (
              <div className="uploadRow">
                {uploads.map((u, i) => (
                  <span key={i}>
                    <img src={u.url} alt={u.name} />
                    <button
                      onClick={() =>
                        setUploads(uploads.filter((_, j) => j !== i))
                      }
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="chatInput">
              <button
                title="Upload photo"
                onClick={() => fileRef.current.click()}
              >
                📎
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => handleFiles(e.target.files)}
              />
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={(e) => handleFiles(e.clipboardData.files)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") send();
                }}
                placeholder="Hinglish mein bolo… ya photo paste/drop karo"
              />
              <button onClick={send} disabled={busy}>
                Bhejo ➤
              </button>
            </div>
          </>
        )}
        {view === "characters" && (
          <div className="panePage">
            <h3>Character Library</h3>
            {characters.map((ch) => (
              <div key={ch.id} className="card">
                <strong>{ch.name}</strong>
                <p>{ch.desc}</p>
                <button
                  onClick={() => {
                    setActiveChar(ch);
                    setView("chat");
                  }}
                >
                  Generate with this Character
                </button>
                <button
                  onClick={() =>
                    setCharacters(characters.filter((x) => x.id !== ch.id))
                  }
                >
                  Delete
                </button>
              </div>
            ))}
            <input
              placeholder="Character name"
              value={charName}
              onChange={(e) => setCharName(e.target.value)}
            />
            <textarea
              placeholder="Description"
              value={charDesc}
              onChange={(e) => setCharDesc(e.target.value)}
            />
            <button
              className="newChat"
              onClick={() => {
                if (charName && charDesc) {
                  setCharacters([
                    ...characters,
                    { id: Date.now(), name: charName, desc: charDesc },
                  ]);
                  setCharName("");
                  setCharDesc("");
                }
              }}
            >
              + Add Character
            </button>
          </div>
        )}
        {view === "gallery" && (
          <div className="panePage">
            <h3>Gallery</h3>
            <div className="thumbs">
              {gallery.map((g, i) => (
                <a key={i} href={g.url} target="_blank" rel="noreferrer">
                  <img src={g.url} alt={g.prompt} />
                  <span>
                    {g.prompt} • {g.backend}
                  </span>
                </a>
              ))}
            </div>
            {gallery.length === 0 && (
              <p>Abhi koi image nahi. Chat mein pehli image banao!</p>
            )}
          </div>
        )}
        {view === "settings" && (
          <div className="panePage">
            <h3>Settings</h3>
            <label>Image backend</label>
            <div className="grid">
              <button
                className={backend === "pollinations" ? "chip active" : "chip"}
                onClick={() => setBackend("pollinations")}
              >
                Pollinations Flux HD (fast)
              </button>
              <button
                className={backend === "horde" ? "chip active" : "chip"}
                onClick={() => setBackend("horde")}
              >
                AI Horde (SD/Realism, queue)
              </button>
            </div>
            <label>AI Horde model</label>
            <select
              value={hordeModel}
              onChange={(e) => setHordeModel(e.target.value)}
            >
              {HORDE_MODELS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <p className="muted">
              Horde: anonymous key, nsfw off, censor_nsfw true, 512×768, 25
              steps, queue progress, Pollinations fallback. Uploaded photo Horde
              mein img2img reference banti hai.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
