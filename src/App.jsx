import { useEffect, useRef, useState } from "react";
import "./App.css";
import useGameState from "./hooks/useGameState.js";
import ImmersiveExperience from "./immersive/ImmersiveExperience.jsx";
import { LANGUAGES, localizeDeep, translate } from "./i18n.js";

const LEARNING = [
  {
    title: "What is rabies?",
    icon: "🧠",
    body: [
      "Rabies is a preventable viral disease that affects mammals.",
      "It is usually transmitted when saliva from an infected animal enters a bite, scratch or broken skin/mucosa.",
      "Once clinical symptoms appear, rabies is fatal.",
    ],
  },
  {
    title: "How does rabies spread?",
    icon: "🐕",
    body: [
      "Dog bites and scratches are an important route of human exposure.",
      "Saliva contacting broken skin or mucous membranes can also create an exposure risk.",
      "Avoid handling unfamiliar or sick animals without appropriate guidance.",
    ],
  },
  {
    title: "Prevention",
    icon: "💉",
    body: [
      "Vaccinating dogs is a key population-level rabies prevention strategy.",
      "Responsible animal care and safe interactions reduce avoidable exposures.",
      "Community awareness helps people act quickly after a possible exposure.",
    ],
  },
  {
    title: "After a possible exposure",
    icon: "🧼",
    body: [
      "Wash and flush the wound thoroughly with soap and running water immediately.",
      "Seek urgent professional medical evaluation after a possible exposure.",
      "Do not wait for symptoms before getting medical advice.",
    ],
  },
  {
    title: "Responsible animal & community care",
    icon: "🏡",
    body: [
      "Support routine animal vaccination and responsible pet ownership.",
      "Do not provoke or approach unfamiliar animals.",
      "Human health, animal health and community action work together in rabies prevention.",
    ],
  },
];

const SCENARIOS = [
  {
    id: "bite",
    title: "The Safe Choice",
    text: "A person has just been bitten by a dog. What is the safest next step?",
    options: [
      "Ignore the wound",
      "Apply a random household substance",
      "Wash the wound thoroughly and seek medical care",
      "Wait for symptoms",
    ],
    correct: 2,
    feedback:
      "Correct. Immediate wound washing and prompt professional evaluation are important after a possible rabies exposure.",
  },
  {
    id: "scratch",
    title: "Don't Dismiss a Scratch",
    text: "A scratch breaks the skin. What should happen next?",
    options: [
      "Assume it is harmless",
      "Wash the area and seek professional medical advice",
      "Cover it and wait a week",
      "Only search social media",
    ],
    correct: 1,
    feedback:
      "Good choice. Possible exposures should be cleaned promptly and assessed by a qualified professional.",
  },
  {
    id: "myth",
    title: "Myth Buster",
    text: "True or false: a bite that looks small can automatically be ignored.",
    options: ["True", "False"],
    correct: 1,
    feedback:
      "False. Exposure risk depends on the contact and should be assessed promptly by healthcare professionals.",
  },
];

const QUIZ = [
  ["Rabies is caused by:", ["A bacterium", "A virus", "A fungus", "A parasite"], 1],
  ["A common route of rabies transmission is:", ["Dog bite", "Mosquito bite", "Dirty water", "Sunlight"], 0],
  ["A key animal-level prevention measure is:", ["Skipping vaccines", "Animal vaccination", "Waiting for symptoms", "Avoiding water"], 1],
  ["After a possible exposure, the wound should be:", ["Ignored", "Covered only", "Washed thoroughly", "Scratched again"], 2],
  ["Rabies prevention involves:", ["Only humans", "Only pets", "Humans, animals and communities", "Only hospitals"], 2],
  ["Responsible animal care includes:", ["Provoking unfamiliar animals", "Supporting vaccination", "Ignoring bites", "Hiding exposures"], 1],
  ["Myths should be handled by:", ["Repeating them", "Checking trusted guidance", "Waiting for social media", "Guessing"], 1],
  ["PAWS PROTECT is intended as:", ["A diagnostic device", "A treatment service", "An awareness and learning tool", "A vaccine dispenser"], 2],
];

const SOURCES = {
  who: "https://www.who.int/news-room/fact-sheets/detail/rabies",
  whoPec: "https://www.who.int/teams/control-of-neglected-tropical-diseases/rabies/vaccinations-and-immunization",
  cdcPep: "https://www.cdc.gov/rabies/hcp/clinical-care/post-exposure-prophylaxis.html",
};

const DOSE_STEPS = [
  {
    number: 1,
    title: "CHECKPOINT 1 • EXPOSURE RESPONSE",
    gameEffect: "Your fictional decay meter snaps back toward safety.",
    fact: "Real-world first aid starts with immediate, thorough washing and flushing of the wound with soap and water.",
    action: "Wash the wound for about 15 minutes, then seek professional care.",
  },
  {
    number: 2,
    title: "CHECKPOINT 2 • STAY ON SCHEDULE",
    gameEffect: "The character's health meter stabilizes again.",
    fact: "Rabies PEP works best when the recommended care is started promptly and the vaccine schedule is completed as directed.",
    action: "Do not stop just because the wound looks better.",
  },
  {
    number: 3,
    title: "CHECKPOINT 3 • KEEP THE COURSE GOING",
    gameEffect: "The glitch effects fade and movement becomes stable.",
    fact: "Real vaccination schedules vary with previous vaccination, exposure category and local guidance.",
    action: "Follow the exact schedule given by your clinician or public-health service.",
  },
  {
    number: 4,
    title: "CHECKPOINT 4 • RESCUE COMPLETE",
    gameEffect: "GAME RESCUE: the fictional decay meter returns to normal.",
    fact: "For some previously unvaccinated people, CDC guidance uses a four-dose vaccine series; other regimens can differ. Real PEP may also include rabies immunoglobulin when indicated.",
    action: "Finish the course exactly as prescribed — and seek care urgently after a possible exposure.",
  },
];

const tx = (lang, text, vars) => translate(lang || "en", text, vars);

function LanguageSwitcher({ model, compact = false }) {
  return (
    <label className={`language-switcher ${compact ? "compact" : ""}`}>
      <span>{tx(model.language, "Language")}</span>
      <select value={model.language || "en"} onChange={(event) => model.setLanguage(event.target.value)} aria-label={tx(model.language, "Language")}>
        {LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
      </select>
    </label>
  );
}

function StartupLanguageGate({ model }) {
  return (
    <div className="startup-language-screen">
      <div className="startup-language-card">
        <div className="brand-mark">🐾</div>
        <div className="eyebrow">PAWS PROTECT</div>
        <h1>{tx(model.language || "en", "Select your language:")}</h1>
        <p>{tx(model.language || "en", "Choose your language to begin.")}</p>
        <div className="startup-language-options">
          {LANGUAGES.map((item) => <button key={item.code} className="language-option" onClick={() => model.setLanguage(item.code)}>{item.name}</button>)}
        </div>
      </div>
    </div>
  );
}

function StatPill({ label, value }) {
  return (
    <div className="stat-pill">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function TopBar({ model, onHome }) {
  return (
    <header className="topbar">
      <button className="brand-button" onClick={onHome} aria-label={tx(model.language, "Go to home")}>
        <span className="brand-mark">🐾</span>
        <span><strong>PAWS PROTECT</strong><small>{tx(model.language, "Rabies Awareness · Learn. Prevent. Protect.")}</small></span>
      </button>
      <div className="topbar-tools">
        <div className="top-stats">
          <StatPill label="XP" value={model.state.xp} /><StatPill label={tx(model.language, "Level")} value={model.level.name} /><StatPill label={tx(model.language, "Badges")} value={`${model.state.badges.length}/8`} />
        </div>
        <LanguageSwitcher model={model} compact />
      </div>
    </header>
  );
}

function Home({ model }) {
  const lang = model.language || "en";
  const facts = [
    ["🐕", tx(lang, "KNOW IT"), tx(lang, "Rabies is a viral disease. Once clinical symptoms appear, it is fatal."), "learn"],
    ["🧼", tx(lang, "ACT FAST"), tx(lang, "After a possible exposure: wash the wound immediately and seek professional care."), "missions"],
    ["💉", tx(lang, "PREVENT IT"), tx(lang, "Dog vaccination, responsible animal care and community awareness help prevent rabies."), "learn"],
  ];

  return (
    <div className="page-shell">
      <section className="hero-grid">
        <div className="hero-card hero-copy">
          <div className="eyebrow">{tx(model.language, "PAWS FOR PROTECTION · SRM KTR")}</div>
          <h1>{tx(model.language, "Learn. Prevent.")}<br /><span>{tx(model.language, "Protect.")}</span></h1>
          <p>
{tx(model.language, "Explore rabies awareness through a retro interactive game, short lessons, quick decisions and a progress system designed to make life-saving actions memorable.")}
          </p>
          <div className="hero-actions">
            <button className="primary-btn game-launch-btn" onClick={() => model.setPhase("game")}>
              {tx(model.language, "🎮 PLAY THE INTERACTIVE GAME")}
            </button>
            <button className="ghost-btn" onClick={() => model.setPhase("learn")}>{tx(model.language, "Start Learning")}</button>
          </div>
          <div className="mini-note"><span>🐾</span> {tx(model.language, "Built for the “Immersive Education using AR/VR and Gamification” theme — with CARE RUN as the 2D core and WebXR as the immersive showcase.")}</div>
        </div>

        <div className="preview-card retro-preview">
          <div className="retro-sky">
            <div className="scanline" />
            <div className="pixel-road" />
            <div className="pixel-sign">RABIES<br />RUN</div>
            <div className="pixel-dog-preview">🐕</div>
            <div className="pixel-person-preview">🧍</div>
            <div className="pixel-cross">+</div>
          </div>
          <div className="preview-caption">
            <span>{tx(model.language, "RETRO SAFETY RUN")}</span>
            <strong>{tx(model.language, "Beat the clock. Complete every care checkpoint.")}</strong>
          </div>
        </div>
      </section>

      <section className="immersive-feature">
        <div className="immersive-feature-copy">
          <div className="eyebrow">{tx(model.language, "🥽 IMMERSIVE EXPERIENCE · WebXR")}</div>
          <h2>{tx(model.language, "Step inside the story — not just a screen.")}</h2>
          <p>{tx(model.language, "Explore a stylized 3D rabies-safety world, interact with real learning checkpoints, and switch to VR or AR when your device supports it.")}</p>
          <div className="immersive-badges-row">
            <span>{tx(model.language, "3D WORLD")}</span><span>{tx(model.language, "VR READY")}</span><span>{tx(model.language, "AR READY")}</span><span>{tx(model.language, "DESKTOP FALLBACK")}</span>
          </div>
          <button className="primary-btn" onClick={() => model.setPhase("immersive")}>{tx(model.language, "ENTER IMMERSIVE EXPERIENCE →")}</button>
        </div>
        <div className="immersive-feature-preview">
          <div className="mini-city">
            <div className="mini-building a" /><div className="mini-building b" /><div className="mini-building c" />
            <div className="mini-ring" /><div className="mini-dog">🐕</div><div className="mini-health">✚</div>
            <div className="mini-scanline" />
          </div>
          <div className="immersive-feature-caption"><strong>{tx(model.language, "IMMERSIVE RESCUE")}</strong><span>{tx(model.language, "Observe · interact · learn · protect")}</span></div>
        </div>
      </section>

      <section className="front-facts">
        {facts.map(([icon, title, copy, phase]) => (
          <button key={title} className="fact-card" onClick={() => model.setPhase(phase)}>
            <div className="fact-icon">{icon}</div>
            <div>
              <div className="eyebrow">{title}</div>
              <p>{copy}</p>
            </div>
            <span className="arrow">↗</span>
          </button>
        ))}
      </section>

      <section className="prevention-panel">
        <div className="section-intro">
          <div className="eyebrow">{tx(model.language, "HOW TO PREVENT RABIES")}</div>
          <h2>{tx(model.language, "Three habits. One simple message: act early.")}</h2>
          <p>{tx(model.language, "🐶 Keep animals vaccinated · 🧼 Wash possible exposure wounds · 🏥 Get professional assessment quickly.")}</p>
        </div>
        <div className="prevention-grid">
          {[
            ["🐶", "Vaccinate dogs", "Dog vaccination is a powerful population-level prevention strategy."],
            ["🐾", "Safe animal care", "Avoid provoking unfamiliar animals and teach safe interactions."],
            ["🧼", "Wash immediately", "Wash and flush a possible exposure thoroughly with soap and water."],
            ["🏥", "Seek care", "Get urgent professional advice after a possible exposure."],
            ["🌍", "Think One Health", "Human health, animal health and community action are connected."],
            ["🚫", "Skip myths", "Do not rely on home remedies or wait for symptoms."],
          ].map(([icon, title, body]) => (
            <div className="prevention-item" key={title}>
              <span>{icon}</span>
              <div><strong>{tx(model.language, title)}</strong><p>{tx(model.language, body)}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="warning-strip">
        <div>
          <div className="eyebrow">{tx(model.language, "IMPORTANT")}</div>
          <strong>{tx(model.language, "PAWS PROTECT is an educational awareness game — not a diagnostic or treatment service.")}</strong>
        </div>
        <button className="ghost-btn small-btn" onClick={() => model.setPhase("about")}>{tx(model.language, "Sources & Safety")}</button>
      </section>
    </div>
  );
}

function Learn({ model }) {
  const [index, setIndex] = useState(0);
  const lang = model.language || "en";
  const item = localizeDeep(LEARNING[index], lang);
  const done = model.state.completedLearning.includes(index);

  return (
    <div className="content-page narrow">
      <PageHeading eyebrow={tx(lang, "LEARN")} title={tx(lang, "Rabies, in five quick cards.")} copy={tx(lang, "Short facts before the game and missions. Complete each card to earn XP.")} />
      <div className="lesson-shell">
        <div className="lesson-index"><span>{index + 1} / {LEARNING.length}</span><span>+20 XP</span></div>
        <div className="lesson-icon">{item.icon}</div>
        <h2>{item.title}</h2>
        <ul>{item.body.map((point) => <li key={point}>{point}</li>)}</ul>
        <div className="progress-track"><span style={{ width: `${((index + 1) / LEARNING.length) * 100}%` }} /></div>
        <div className="lesson-actions">
          <button className="ghost-btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>← {tx(lang, "Back")}</button>
          {!done && <button className="primary-btn" onClick={() => model.completeLearning(index)}>{tx(lang, "Complete")} +20 XP</button>}
          {index < LEARNING.length - 1
            ? <button className="secondary-btn" onClick={() => setIndex(index + 1)}>{tx(lang, "Next →")}</button>
            : <button className="secondary-btn" onClick={() => model.setPhase("game")}>{tx(lang, "Play Game →")}</button>}
        </div>
      </div>
    </div>
  );
}

function Missions({ model }) {
  const [step, setStep] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const lang = model.language || "en";
  const item = localizeDeep(SCENARIOS[step], lang);
  const solved = model.state.completedMissions.includes(item.id);

  const choose = (index) => {
    const correct = index === item.correct;
    setFeedback(correct ? { ok: true, text: item.feedback } : { ok: false, text: tx(lang, "Not the safest choice. Read the guidance and try again.") });
    if (correct && !solved) model.completeMission(item.id, step === 0 ? 50 : 25);
  };

  return (
    <div className="content-page narrow">
      <PageHeading eyebrow={tx(lang, "SAFETY MISSIONS")} title={tx(lang, "What would you do?")} copy={tx(lang, "Three fast scenarios turn awareness into action.")} />
      <div className="scenario-card">
        <div className="scenario-top"><span>{tx(lang, "MISSION")} {step + 1} / {SCENARIOS.length}</span>{solved && <em>✓ {tx(lang, "COMPLETE")}</em>}</div>
        <h2>{item.title}</h2>
        <p className="scenario-text">{item.text}</p>
        <div className="option-grid">{item.options.map((option, i) => <button key={option} className="option-btn" onClick={() => choose(i)}>{String.fromCharCode(65 + i)}<span>{option}</span></button>)}</div>
        {feedback && <div className={`feedback ${feedback.ok ? "good" : "bad"}`}><strong>{feedback.ok ? tx(lang, "Correct choice") : tx(lang, "Try again")}</strong><span>{feedback.text}</span></div>}
        <div className="lesson-actions">
          <button className="ghost-btn" onClick={() => model.setPhase("home")}>{tx(lang, "Exit")}</button>
          <button className="secondary-btn" disabled={step >= SCENARIOS.length - 1} onClick={() => { setStep(step + 1); setFeedback(null); }}>{tx(lang, "Next mission →")}</button>
        </div>
      </div>
    </div>
  );
}

function Quiz({ model }) {
  const [index, setIndex] = useState(0);
  const lang = model.language || "en";
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState(null);
  const [finished, setFinished] = useState(false);

  if (finished) {
    const pct = Math.round((score / QUIZ.length) * 100);
    return (
      <div className="content-page narrow center-page">
        <div className="result-card">
          <div className="result-icon">🏆</div>
          <div className="eyebrow">{tx(lang, "QUIZ")} {tx(lang, "COMPLETE")}</div>
          <h2>{score} / {QUIZ.length}</h2>
          <p>{tx(lang, "You scored {pct}%.", { pct })} {pct >= 75 ? tx(lang, "Great job — you are building strong rabies awareness.") : tx(lang, "Good start — revisit Learn and try again.")}</p>
          <div className="result-actions">
            <button className="primary-btn" onClick={() => model.setPhase("progress")}>{tx(lang, "Progress")}</button>
            <button className="ghost-btn" onClick={() => { setIndex(0); setScore(0); setSelected(null); setFinished(false); }}>{tx(lang, "Try again")}</button>
          </div>
        </div>
      </div>
    );
  }

  const [question, options, correct] = localizeDeep(QUIZ[index], lang);
  const choose = (i) => {
    if (selected !== null) return;
    setSelected(i);
    if (i === correct) setScore((s) => s + 1);
  };
  const next = () => {
    if (index === QUIZ.length - 1) {
      model.completeQuiz(score + (selected === correct ? 1 : 0));
      setFinished(true);
      return;
    }
    setIndex(index + 1);
    setSelected(null);
  };

  return (
    <div className="content-page narrow">
      <PageHeading eyebrow={tx(lang, "QUIZ")} title={tx(lang, "Test what you know.")} copy={tx(lang, "Eight questions. Instant feedback. One hundred bonus XP for first completion.")} />
      <div className="quiz-card">
        <div className="quiz-meta"><span>{tx(lang, "QUESTION")} {index + 1} / {QUIZ.length}</span><strong>{score} {tx(lang, "correct")}</strong></div>
        <div className="progress-track"><span style={{ width: `${((index + 1) / QUIZ.length) * 100}%` }} /></div>
        <h2>{question}</h2>
        <div className="quiz-options">
          {options.map((option, i) => (
            <button
              key={option}
              disabled={selected !== null}
              className={`quiz-option ${selected === i ? (i === correct ? "correct" : "wrong") : ""} ${selected !== null && i === correct ? "correct" : ""}`}
              onClick={() => choose(i)}
            >
              {option}{selected !== null && i === correct ? " ✓" : ""}
            </button>
          ))}
        </div>
        {selected !== null && <div className={`feedback ${selected === correct ? "good" : "bad"}`}><strong>{selected === correct ? tx(lang, "Correct!") : tx(lang, "Not quite.")}</strong><span>{selected === correct ? tx(lang, "Nice work.") : tx(lang, "Check the learning cards for the key idea.")}</span></div>}
        <div className="lesson-actions">
          <button className="ghost-btn" onClick={() => model.setPhase("home")}>{tx(lang, "Exit")}</button>
          <button className="primary-btn" disabled={selected === null} onClick={next}>{index === QUIZ.length - 1 ? tx(lang, "Finish Quiz") : tx(lang, "Next Question →")}</button>
        </div>
      </div>
    </div>
  );
}

function GameIntroCard({ onStart, language = "en" }) {
  return (
    <div className="game-intro-card">
      <div className="retro-kicker">{tx(language, "PAWS PROTECT // CASE 04")}</div>
      <h2>{tx(language, "THE BITE")}</h2>
      <p>{tx(language, "Something went wrong. Your mission is to reach all four care checkpoints before the clock hits zero.")}</p>
      <div className="game-warning">
        <span>⚠</span>
        <div><strong>{tx(language, "GAMEPLAY NOTICE")}</strong><p>{tx(language, "The decay meter is a fictional retro-game challenge device. It is not a model of real rabies symptom progression.")}</p></div>
      </div>
      <button className="primary-btn" onClick={onStart}>▶ {tx(language, "START MISSION")}</button>
    </div>
  );
}

function PixelDog({ biting = false, language = "en" }) {
  return (
    <div className={`sprite sprite-dog ${biting ? "biting" : ""}`} aria-label={tx(language, "Retro dog sprite")}>
      <svg viewBox="0 0 64 64" role="img">
        <rect x="18" y="15" width="28" height="26" rx="6" fill="#6f4a2d" />
        <rect x="13" y="20" width="10" height="21" fill="#593a24" />
        <rect x="42" y="20" width="9" height="18" fill="#593a24" />
        <rect x="24" y="30" width="5" height="5" fill="#f7d29b" />
        <rect x="36" y="30" width="5" height="5" fill="#f7d29b" />
        <rect x="28" y="37" width="10" height="4" fill="#d34f42" />
        <rect x="18" y="40" width="7" height="13" fill="#6f4a2d" />
        <rect x="39" y="40" width="7" height="13" fill="#6f4a2d" />
        <rect x="10" y="10" width="9" height="10" fill="#6f4a2d" />
        <rect x="47" y="10" width="9" height="10" fill="#6f4a2d" />
        <rect x="48" y="33" width="11" height="8" fill="#6f4a2d" />
      </svg>
    </div>
  );
}

function PixelPerson({ decay, language = "en" }) {
  const level = decay > 75 ? "decay-severe" : decay > 45 ? "decay-mid" : decay > 15 ? "decay-low" : "decay-normal";
  return (
    <div className={`sprite sprite-person ${level}`} aria-label={tx(language, "Retro person sprite")}>
      <svg viewBox="0 0 64 72" role="img">
        <rect x="24" y="7" width="18" height="18" fill="#d2a679" />
        <rect x="20" y="5" width="25" height="9" fill="#17181b" />
        <rect x="15" y="25" width="34" height="26" fill="#223b52" />
        <rect x="9" y="28" width="9" height="20" fill="#263b49" />
        <rect x="46" y="28" width="9" height="20" fill="#263b49" />
        <rect x="18" y="49" width="11" height="18" fill="#1c2630" />
        <rect x="35" y="49" width="11" height="18" fill="#1c2630" />
        <rect x="26" y="29" width="10" height="6" fill="#b6d1d8" />
        <rect x="31" y="35" width="5" height="10" fill="#d34f42" />
      </svg>
      {decay > 35 && <div className="pixel-glitch" />}
    </div>
  );
}

function GameScreen({ model }) {
  const lang = model.language || "en";
  const [scene, setScene] = useState("bite");
  const [started, setStarted] = useState(false);
  const [player, setPlayer] = useState({ x: 11, y: 76 });
  const [doses, setDoses] = useState([
    { id: 1, x: 22, y: 30, collected: false },
    { id: 2, x: 72, y: 22, collected: false },
    { id: 3, x: 80, y: 70, collected: false },
    { id: 4, x: 30, y: 75, collected: false },
  ]);
  const [timeLeft, setTimeLeft] = useState(55);
  const [decay, setDecay] = useState(0);
  const [collected, setCollected] = useState(0);
  const [popup, setPopup] = useState(null);
  const [lastStep, setLastStep] = useState(null);
  const lastStepView = lastStep ? localizeDeep(lastStep, lang) : null;
  const popupStepView = popup?.step ? localizeDeep(popup.step, lang) : null;

  const playerRef = useRef(player);
  const dosesRef = useRef(doses);
  const timeRef = useRef(timeLeft);
  const decayRef = useRef(decay);
  const countRef = useRef(collected);
  const runningRef = useRef(false);
  const controlsRef = useRef({});
  const completionTimerRef = useRef(null);

  useEffect(() => {
    if (scene !== "bite") return undefined;
    const timer = window.setTimeout(() => {
      setScene("game");
      setStarted(true);
      runningRef.current = true;
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [scene]);

  useEffect(() => {
    if (scene !== "game" || !started) return undefined;
    const interval = window.setInterval(() => {
      if (!runningRef.current) return;
      timeRef.current = Math.max(0, timeRef.current - 1);
      decayRef.current = Math.min(100, decayRef.current + 3.2);
      setTimeLeft(timeRef.current);
      setDecay(decayRef.current);
      if (timeRef.current <= 0) {
        runningRef.current = false;
        setScene("failed");
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [scene, started]);

  useEffect(() => {
    return () => {
      if (completionTimerRef.current) {
        window.clearTimeout(completionTimerRef.current);
      }
      runningRef.current = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      const controls = { w: [0, -5], arrowup: [0, -5], s: [0, 5], arrowdown: [0, 5], a: [-5, 0], arrowleft: [-5, 0], d: [5, 0], arrowright: [5, 0] };
      if (controls[key]) {
        event.preventDefault();
        controlsRef.current.move?.(controls[key][0], controls[key][1]);
      }
      if (key === "r") controlsRef.current.reset?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);


  useEffect(() => {
    if (!popup) return undefined;
    const t = window.setTimeout(() => setPopup(null), 5000);
    return () => window.clearTimeout(t);
  }, [popup]);

  function beginManualGame() {
    setScene("game");
    setStarted(true);
    runningRef.current = true;
  }

  function resetGame() {
    const freshDoses = [
      { id: 1, x: 22, y: 30, collected: false },
      { id: 2, x: 72, y: 22, collected: false },
      { id: 3, x: 80, y: 70, collected: false },
      { id: 4, x: 30, y: 75, collected: false },
    ];
    setScene("bite");
    setStarted(false);
    setPlayer({ x: 11, y: 76 });
    setDoses(freshDoses);
    setTimeLeft(55);
    setDecay(0);
    setCollected(0);
    setPopup(null);
    setLastStep(null);
    playerRef.current = { x: 11, y: 76 };
    dosesRef.current = freshDoses;
    timeRef.current = 55;
    decayRef.current = 0;
    countRef.current = 0;
    runningRef.current = false;
  }


  function movePlayer(dx, dy) {
    if (scene !== "game" || !runningRef.current) return;
    const next = {
      x: Math.max(8, Math.min(92, playerRef.current.x + dx)),
      y: Math.max(12, Math.min(85, playerRef.current.y + dy)),
    };
    playerRef.current = next;
    setPlayer(next);

    const hit = dosesRef.current.find((dose) =>
      !dose.collected && Math.hypot(dose.x - next.x, dose.y - next.y) < 9
    );

    if (hit) collectDose(hit.id);
  }

  function collectDose(id) {
    if (!runningRef.current) return;
    const target = dosesRef.current.find((dose) => dose.id === id);
    if (!target || target.collected) return;

    const nextDoses = dosesRef.current.map((dose) =>
      dose.id === id ? { ...dose, collected: true } : dose
    );
    dosesRef.current = nextDoses;
    countRef.current += 1;
    setDoses(nextDoses);
    setCollected(countRef.current);
    setDecay(8);
    decayRef.current = 8;
    setLastStep(DOSE_STEPS[id - 1]);
    setPopup({ type: "dose", step: DOSE_STEPS[id - 1] });

    model.recordGameDose(id);

    if (countRef.current === 4) {
      runningRef.current = false;
      completionTimerRef.current = window.setTimeout(() => {
        model.completeGame(timeRef.current);
        setScene("victory");
        completionTimerRef.current = null;
      }, 900);
    }
  }

  useEffect(() => {
    controlsRef.current = { move: movePlayer, reset: resetGame };
  });


  if (scene === "bite") {
    return (
      <div className="game-page">
        <div className="game-bite-stage">
          <div className="bite-header">
            <span>{tx(lang, "PAWS PROTECT / INTERACTIVE GAME")}</span>
            <button className="ghost-btn dark-btn" onClick={() => model.setPhase("home")}>{tx(lang, "Exit")}</button>
          </div>
          <div className="bite-city">
            <div className="city-block city-a" />
            <div className="city-block city-b" />
            <div className="city-block city-c" />
            <div className="street-line" />
            <PixelPerson decay={0} language={lang} />
            <PixelDog biting language={lang} />
            <div className="bite-flash">{tx(lang, "BITE!")}</div>
            <div className="bite-copy">
              <div className="retro-kicker">{tx(lang, "1997-STYLE PIXEL SAFETY RUN")}</div>
              <h1>{tx(lang, "THE BITE")}</h1>
              <p>{tx(lang, "Find every care checkpoint before the clock runs out.")}</p>
            </div>
          </div>
          {!started && (
            <div className="bite-bottom-card">
              <GameIntroCard onStart={beginManualGame} language={lang} />
            </div>
          )}
          <div className="bite-progress">
            <span className="progress-light active" /><span className="progress-light" /><span className="progress-light" /><span className="progress-light" />
          </div>
        </div>
      </div>
    );
  }

  if (scene === "game") {
    return (
      <div className="game-page game-active">
        <div className="game-topbar">
          <div>
            <div className="retro-kicker">{tx(lang, "PAWS PROTECT / STREET MODE")}</div>
            <strong>{tx(lang, "CARE RUN")}</strong>
          </div>
          <div className={`timer-box ${timeLeft <= 12 ? "danger-pulse" : ""}`}>
            <span>{tx(lang, "TIME")}</span><strong>{String(timeLeft).padStart(2, "0")}s</strong>
          </div>
          <div className="dose-count"><span>{tx(lang, "CHECKPOINTS")}</span><strong>{collected}/4</strong></div>
        </div>

        <div className="game-board">
          <div className="board-vignette" />
          <div className="board-sign">PAWS PROTECT<br /><small>{tx(lang, "LEARN • PREVENT • PROTECT")}</small></div>

          {doses.filter((dose) => !dose.collected).map((dose) => (
            <button
              key={dose.id}
              className="dose-token"
              style={{ left: `${dose.x}%`, top: `${dose.y}%` }}
              onClick={() => {
                playerRef.current = { x: dose.x, y: dose.y };
                setPlayer(playerRef.current);
                collectDose(dose.id);
              }}
              aria-label={tx(lang, "Collect dose checkpoint {id}", { id: dose.id })}
            >
              <span className="dose-glow" />
              <span className="dose-vial">💉</span>
              <strong>D{dose.id}</strong>
            </button>
          ))}

          <div className="player-wrapper" style={{ left: `${player.x}%`, top: `${player.y}%` }}>
            <PixelPerson decay={decay} language={lang} />
            <div className="player-shadow" />
          </div>

          <div className="road-mark r1" /><div className="road-mark r2" /><div className="road-mark r3" />
          <div className="game-help">{tx(lang, "WASD / ARROWS to move · click a dose to dash · R restarts after failure")}</div>

          <div className="decay-panel">
            <div className="panel-line"><span>{tx(lang, "GAME EFFECT / DECAY")}</span><strong>{Math.round(decay)}%</strong></div>
            <div className="decay-track"><span style={{ width: `${decay}%` }} /></div>
            <small>{tx(lang, "Fictional gameplay meter — not a real symptom timeline.")}</small>
          </div>
        </div>

        <div className="game-side-panel">
          <div className="mini-title">{tx(lang, "OBJECTIVE")}</div>
          <h3>{tx(lang, "Collect all 4 checkpoints.")}</h3>
          <p>{tx(lang, "The screen intentionally gets more glitched as time passes. Each checkpoint resets the game effect.")}</p>
          {lastStepView && (
            <div className="side-fact">
              <span>✓</span>
              <div><strong>{lastStepView.title}</strong><p>{lastStepView.action}</p></div>
            </div>
          )}
          <button className="ghost-btn" onClick={() => model.setPhase("home")}>{tx(lang, "Exit Game")}</button>
        </div>

        {popup && (
          <div className="dose-popup">
            <div className="popup-tag">{tx(lang, "CHECKPOINT {id} SECURED", { id: popupStepView?.number ?? popup.step.number })}</div>
            <h2>{popupStepView?.title}</h2>
            <p className="popup-effect">{popupStepView?.gameEffect}</p>
            <div className="popup-fact"><strong>{tx(lang, "RABIES FACT")}</strong><p>{popupStepView?.fact}</p></div>
            <div className="popup-action"><strong>{tx(lang, "REAL-WORLD ACTION")}</strong><p>{popupStepView?.action}</p></div>
            <small>{tx(lang, "Sources: WHO rabies guidance · CDC PEP guidance")}</small>
          </div>
        )}
      </div>
    );
  }

  if (scene === "victory") {
    return (
      <div className="game-result-page success-screen">
        <div className="game-result-card">
          <div className="result-burst">🏆</div>
          <div className="retro-kicker">{tx(lang, "MISSION COMPLETE")}</div>
          <h1>{tx(lang, "FOUR CHECKPOINTS.")}<br /><span>{tx(lang, "ONE RESCUE.")}</span></h1>
          <p>{tx(lang, "You made it before the clock hit zero.")}</p>
          <div className="result-stats">
            <div><strong>{collected}/4</strong><span>{tx(lang, "Checkpoints")}</span></div>
            <div><strong>{timeLeft}s</strong><span>{tx(lang, "Time left")}</span></div>
            <div><strong>+100</strong><span>{tx(lang, "First-clear XP")}</span></div>
          </div>
          <div className="fact-callout">
            <strong>{tx(lang, "THE REAL LESSON")}</strong>
            <p>{tx(lang, "Rabies prevention is time-critical. Real post-exposure care is individualized and may include wound washing, vaccine and immunoglobulin when indicated.")}</p>
          </div>
          <div className="result-actions">
            <button className="primary-btn" onClick={resetGame}>{tx(lang, "Play Again")}</button>
            <button className="ghost-btn" onClick={() => model.setPhase("learn")}>{tx(lang, "Review Rabies Facts")}</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="game-result-page fail-screen">
      <div className="game-result-card">
        <div className="result-burst">☠</div>
        <div className="retro-kicker">{tx(lang, "TIME OUT")}</div>
        <h1>{tx(lang, "MISSION FAILED.")}</h1>
        <p>{tx(lang, "The character ran out of time. That death state is purely a fictional game mechanic.")}</p>
        <div className="fact-callout danger-callout">
          <strong>{tx(lang, "REAL-WORLD LESSON")}</strong>
          <p>{tx(lang, "Do not wait for rabies symptoms. After a possible exposure, wash the wound immediately and seek urgent professional medical assessment.")}</p>
        </div>
        <div className="result-actions">
          <button className="primary-btn" onClick={resetGame}>{tx(lang, "↻ Try Again")}</button>
          <button className="ghost-btn" onClick={() => model.setPhase("home")}>{tx(lang, "Back Home")}</button>
        </div>
      </div>
    </div>
  );
}

function Progress({ model }) {
  const lang = model.language || "en";
  const next = model.level.next;
  const progress = next ? Math.min(100, Math.round(((model.state.xp - model.level.min) / (next - model.level.min)) * 100)) : 100;

  return (
    <div className="content-page">
      <PageHeading eyebrow={tx(lang, "MY PROGRESS")} title={tx(lang, "Your awareness journey.")} copy={tx(lang, "Progress is stored locally in this browser for a simple offline demo.")} />
      <div className="stats-grid">
        <div className="big-stat"><span>{tx(lang, "Current level")}</span><strong>{model.level.name}</strong><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><small>{next ? `${model.state.xp} / ${next} XP` : `${model.state.xp} XP`}</small></div>
        <div className="big-stat"><span>{tx(lang, "Learning")}</span><strong>{model.state.completedLearning.length} / {LEARNING.length}</strong><small>{tx(lang, "Cards completed")}</small></div>
        <div className="big-stat"><span>{tx(lang, "Missions")}</span><strong>{model.state.completedMissions.length} / {SCENARIOS.length}</strong><small>{tx(lang, "Scenarios completed")}</small></div>
        <div className="big-stat"><span>{tx(lang, "Game")}</span><strong>{model.state.gameCompleted ? tx(lang, "Rescued") : `${model.state.gameDoses.length}/4`}</strong><small>{model.state.gameBestTime ? tx(lang, "{value}s best time", { value: model.state.gameBestTime }) : tx(lang, "Four checkpoints")}</small></div>
        <div className="big-stat"><span>{tx(lang, "Immersive")}</span><strong>{model.state.immersiveCompleted ? tx(lang, "Complete") : `${model.state.immersiveCheckpoints.length}/4`}</strong><small>{model.state.immersiveBestTime ? tx(lang, "{value}s saved", { value: model.state.immersiveBestTime }) : tx(lang, "WebXR checkpoints")}</small></div>
      </div>
      <div className="panel">
        <div className="panel-head"><h2>{tx(lang, "Badges")}</h2><span>{model.state.badges.length}/8 {tx(lang, "unlocked")}</span></div>
        <div className="badge-grid">{model.badges.map((b) => <div key={b.id} className={`badge-card ${b.unlocked ? "unlocked" : "locked"}`}><span>{b.icon}</span><strong>{b.name}</strong><small>{b.unlocked ? tx(lang, "Unlocked") : tx(lang, "Keep exploring")}</small></div>)}</div>
        <div className="panel-actions"><button className="danger-lite" onClick={model.resetProgress}>{tx(lang, "Reset demo progress")}</button></div>
      </div>
    </div>
  );
}

function OneHealth({ model }) {
  const lang = model.language || "en";
  return (
    <div className="content-page narrow">
      <PageHeading eyebrow={tx(lang, "ONE HEALTH")} title={tx(lang, "Rabies prevention is connected.")} copy={tx(lang, "Human health, animal health and community action all matter.")} />
      <div className="one-health-card">
        <div className="oh-node"><span>👤</span><strong>{tx(lang, "HUMAN HEALTH")}</strong><small>{tx(lang, "Awareness & early action")}</small></div>
        <div className="oh-link">↕</div>
        <div className="oh-node"><span>🐕</span><strong>{tx(lang, "ANIMAL HEALTH")}</strong><small>{tx(lang, "Vaccination & responsible care")}</small></div>
        <div className="oh-link">↕</div>
        <div className="oh-node"><span>🌍</span><strong>{tx(lang, "COMMUNITY")}</strong><small>{tx(lang, "Education & prevention")}</small></div>
      </div>
      <div className="about-card">
        <h3>{tx(lang, "Why One Health?")}</h3>
        <p>{tx(lang, "Rabies prevention becomes stronger when human health, veterinary care, animal vaccination and community awareness work together.")}</p>
      </div>
      <div className="lesson-actions"><button className="ghost-btn" onClick={() => model.setPhase("home")}>{tx(lang, "Back Home")}</button><button className="primary-btn" onClick={() => model.setPhase("game")}>{tx(lang, "Play Care Run →")}</button></div>
    </div>
  );
}

function About({ model }) {
  const lang = model.language || "en";
  return (
    <div className="content-page two-col">
      <div>
        <PageHeading eyebrow={tx(lang, "ABOUT")} title={tx(lang, "Built for Paws for Protection.")} copy={tx(lang, "A focused second-year student prototype combining education, a retro interactive game, decisions and gamification.")} />
        <div className="about-card">
          <h3>Team Pawsentinals</h3>
          <p>Argha Atta · Sarhan Sheriff · Priyanshu Mishra</p>
          <p><strong>SRM Institute of Science and Technology</strong><br />Kattankulathur Campus (SRM KTR)</p>
          <p><strong>Paws for Protection – Rabies Awareness Hackathon</strong><br />Topic: “Immersive Education using AR/VR and Gamification”</p>
        </div>
      </div>
      <div className="about-stack">
        <div className="about-mini"><span>🎯 {tx(lang, "PURPOSE")}</span><p>{tx(lang, "Make emergency rabies-prevention actions memorable through play and visual learning.")}</p></div>
        <div className="about-mini"><span>🩺 {tx(lang, "SAFETY")}</span><p>{tx(lang, "Educational awareness only — not a diagnostic or treatment service. Gameplay mechanics are intentionally labeled as fictional.")}</p></div>
        <div className="about-mini"><span>🌐 WHO</span><p><a href={SOURCES.who} target="_blank" rel="noreferrer">{tx(lang, "WHO Rabies fact sheet")}</a><br /><a href={SOURCES.whoPec} target="_blank" rel="noreferrer">{tx(lang, "WHO vaccination & immunization guidance")}</a></p></div>
        <div className="about-mini"><span>💉 CDC</span><p><a href={SOURCES.cdcPep} target="_blank" rel="noreferrer">{tx(lang, "CDC Post-exposure Prophylaxis guidance")}</a></p></div>
        <div className="about-mini"><span>⚖️ {tx(lang, "ATTRIBUTION")}</span><p>{tx(lang, "The immersive module uses the React Three Fiber / @react-three/xr approach and was developed from the Meta Quest WebXR First Steps repository as a technical reference. The reference repository is MIT licensed; required attribution is retained in this project.")}</p></div>
      </div>
    </div>
  );
}

function PageHeading({ eyebrow, title, copy }) {
  return <div className="page-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{copy}</p></div>;
}

export default function App() {
  const model = useGameState();

  if (!model.language) return <StartupLanguageGate model={model} />;

  const renderPhase = () => {
    switch (model.phase) {
      case "learn": return <Learn model={model} />;
      case "missions": return <Missions model={model} />;
      case "quiz": return <Quiz model={model} />;
      case "progress": return <Progress model={model} />;
      case "oneHealth": return <OneHealth model={model} />;
      case "game": return <GameScreen model={model} />;
      case "immersive": return <ImmersiveExperience model={model} onExit={() => model.setPhase("home")} />;
      case "about": return <About model={model} />;
      case "home":
      default: return <Home model={model} />;
    }
  };

  const isGame = model.phase === "game";
  const isImmersive = model.phase === "immersive";

  return (
    <div className={`app-container ${isGame ? "game-mode-app" : ""}`}>
      {!isGame && !isImmersive && <TopBar model={model} onHome={() => model.setPhase("home")} />}
      <main className={isGame ? "game-main" : ""}>{renderPhase()}</main>

      {!isGame && !isImmersive && (
        <nav className="quick-nav" aria-label={tx(model.language, "Primary navigation")}>
          <button onClick={() => model.setPhase("game")}>🎮 {tx(model.language, "Game")}</button>
          <button onClick={() => model.setPhase("immersive")}>🥽 {tx(model.language, "Immersive")}</button>
          <button onClick={() => model.setPhase("learn")}>{tx(model.language, "Learn")}</button>
          <button onClick={() => model.setPhase("missions")}>{tx(model.language, "Missions")}</button>
          <button onClick={() => model.setPhase("quiz")}>{tx(model.language, "Quiz")}</button>
          <button onClick={() => model.setPhase("progress")}>{tx(model.language, "Progress")}</button>
          <button onClick={() => model.setPhase("oneHealth")}>{tx(model.language, "One Health")}</button>
          <button onClick={() => model.setPhase("about")}>{tx(model.language, "About")}</button>
        </nav>
      )}

      {model.toast && <div className="toast">{model.toast}</div>}
    </div>
  );
}
