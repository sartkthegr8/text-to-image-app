import { useEffect, useRef, useState } from "react";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAP = [
  ["ladki", "young woman"],
  ["ladka", "young man"],
  ["aurat", "woman"],
  ["aadmi", "man"],
  ["bachcha", "child"],
  ["billi", "cat"],
  ["kutta", "dog"],
  ["ghoda", "horse"],
  ["sundar", "beautiful"],
  ["khoobsurat", "beautiful"],
  ["laal", "red"],
  ["neeli", "blue"],
  ["neela", "blue"],
  ["hari", "green"],
  ["peeli", "yellow"],
  ["gulabi", "pink"],
  ["kaali", "black"],
  ["safed", "white"],
  ["sunehri", "golden"],
  ["saree", "elegant saree"],
  ["sari", "elegant saree"],
  ["lehenga", "elegant lehenga"],
  ["kurti", "kurti outfit"],
  ["ghar", "house"],
  ["sheher", "city"],
  ["gaon", "village"],
  ["pahad", "mountains"],
  ["nadi", "river"],
  ["samundar", "sea"],
  ["jheel", "lake"],
  ["baarish", "rain"],
  ["barish", "rain"],
  ["dhoop", "sunlight"],
  ["raat", "night"],
  ["subah", "morning"],
  ["shaam", "evening"],
  ["chaand", "moon"],
  ["chand", "moon"],
  ["taare", "stars"],
  ["aasmaan", "sky"],
  ["asman", "sky"],
  ["phool", "flowers"],
  ["bagh", "garden"],
  ["chai", "chai tea"],
  ["rooftop par", "on a rooftop"],
  ["chhat par", "on a rooftop"],
  ["sunset ke saath", "at sunset, golden hour"],
  ["mein", "wearing/in"],
  ["ke saath", "with"],
  ["par", "on"],
  ["ek", "a"],
  ["mujhe", ""],
  ["banao", ""],
  ["dikhao", ""],
  ["chahiye", ""],
  ["please", ""],
];
function toEnglish(text) {
  let out = " " + text.toLowerCase() + " ";
  for (const [hi, en] of MAP) {
    out = out.split(" " + hi + " ").join(" " + en + " ");
  }
  return out.replace(/\s+/g, " ").trim();
}
const REFINE = [
  "ab ",
  "change",
  "badal",
  "kar do",
  "kardo",
  "instead",
  "aur ",
  "more",
  "zyada",
  "night",
  "raat",
  "blue",
  "neeli",
  "smile",
  "closeup",
  "close up",
];
async function chatReply(userText, scene) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const sys =
      "You are a friendly Hinglish assistant in a text-to-image app. Reply in natural Hinglish, 1-2 short sentences, confirm the image you are generating: " +
      scene;
    const res = await fetch(
      "https://text.pollinations.ai/" +
        encodeURIComponent(sys + " User said: " + userText),
      { signal: ctrl.signal },
    );
    clearTimeout(t);
    if (res.ok) {
      const txt = (await res.text()).trim();
      if (
        txt &&
        txt.length < 400 &&
        !txt.toLowerCase().includes("not available")
      )
        return txt;
    }
  } catch (e) {}
  const replies = [
    "Wah, badhiya idea hai! Main abhi tumhare liye ye image bana rahi hoon — thoda wait karo, HD mein aa rahi hai ✨",
    "Samajh gayi! Tumne jo bola, waisa hi scene bana rahi hoon. Ek minute, magic ho raha hai 🎨",
    "Kya baat hai! Ye wala scene toh kamaal lagega. Image generate kar rahi hoon, bas thodi der aur 💫",
  ];
  return replies[Math.floor(Math.random() * replies.length)];
}
async function fetchImage(scene, onStatus) {
  const seed = Math.floor(Math.random() * 1000000);
  const prompt =
    scene +
    ", glamorous, romantic cinematic lighting, ultra realistic photography, ultra detailed, sharp focus, intricate details, high resolution, masterpiece quality, elegant, tasteful";
  const url =
    "https://image.pollinations.ai/prompt/" +
    encodeURIComponent(prompt) +
    "?width=1152&height=1536&seed=" +
    seed +
    "&model=flux&enhance=true&nologo=true";
  for (let a = 0; a < 4; a++) {
    const res = await fetch(url);
    if (res.ok) {
      const blob = await res.blob();
      if (blob.type.startsWith("image"))
        return { url: URL.createObjectURL(blob), seed };
    }
    if (res.status === 402 || res.status === 429) {
      onStatus("Free tier busy hai, auto-retry kar rahi hoon…");
      await sleep(20000 * (a + 1));
      continue;
    }
    throw new Error("Generation failed (" + res.status + ")");
  }
  throw new Error("Rate limit — ek minute baad phir try karo.");
}
export default function Chat() {
  const [messages, setMessages] = useState([
    {
      role: "bot",
      text: "Namaste! 🙏 Main tumhari image dost hoon. Jo bhi bolo — jaise ek ladki red dress mein rooftop par sunset ke saath — main waisi hi image bana dungi. Batao, kya banau?",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [scene, setScene] = useState("");
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);
  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setBusy(true);
    setMessages((m) => [...m, { role: "user", text }]);
    const lower = text.toLowerCase();
    const isRefine = scene && REFINE.some((w) => lower.includes(w));
    const english = toEnglish(text);
    const newScene = isRefine
      ? scene.replace(/red|sunset, golden hour|sunset/g, "") + ", " + english
      : english;
    setScene(newScene);
    const reply = await chatReply(text, newScene);
    setMessages((m) => [...m, { role: "bot", text: reply }]);
    try {
      const img = await fetchImage(newScene, (s) =>
        setMessages((m) => [
          ...m.slice(0, -1),
          { role: "bot", text: reply + " (" + s + ")" },
        ]),
      );
      setMessages((m) => [
        ...m,
        {
          role: "bot",
          text: isRefine
            ? "Ho gaya! Updated image dekho — aur kuch change karna hai toh bolo 😊"
            : "Ye lo tumhari image! Pasand aayi? Kuch change chahiye toh bas bol do, jaise ab dress blue kar do ya night scene bana do 😊",
          image: img.url,
          seed: img.seed,
          scene: newScene,
        },
      ]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: "bot",
          text:
            "Arre, image nahi ban payi: " +
            e.message +
            " Thodi der baad phir bolo, main try karungi.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }
  function download(url, seed) {
    const a = document.createElement("a");
    a.href = url;
    a.download = "chat-image-" + seed + ".jpg";
    a.click();
  }
  return (
    <section className="chatPanel">
      <div className="chatHead">
        <div className="avatar">💬</div>
        <div>
          <h2>Chat karke Image Banao</h2>
          <p>Hinglish mein bolo, image yahi chat mein banegi</p>
        </div>
      </div>
      <div className="chatBox">
        {messages.map((m, i) => (
          <div key={i} className={"bubbleRow " + m.role}>
            <div className={"bubble " + m.role}>
              <p>{m.text}</p>
              {m.image && (
                <>
                  <img src={m.image} alt={m.scene} />
                  <button
                    className="download chatDl"
                    onClick={() => download(m.image, m.seed)}
                  >
                    ⬇ Download
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="bubbleRow bot">
            <div className="bubble bot typing">
              Image bana rahi hoon<span>.</span>
              <span>.</span>
              <span>.</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div className="chatInput">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
          placeholder="Bolo… ek ladki red dress mein rooftop par sunset ke saath"
        />
        <button onClick={send} disabled={busy || !input.trim()}>
          Bhejo ➤
        </button>
      </div>
    </section>
  );
}
