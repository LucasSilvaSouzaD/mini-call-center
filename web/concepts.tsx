import { useEffect, useState } from 'react';
import { concepts, type Concept } from './concepts-data.js';

/**
 * Um desenho passo a passo, com e sem o problema.
 * A step-by-step drawing, with and without the problem.
 */
function Player({ concept }: { concept: Concept }) {
  const [solved, setSolved] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const frames = solved ? concept.after : concept.before;
  const frame = frames[step]!;
  const last = step === frames.length - 1;

  useEffect(() => {
    if (!playing) return;
    if (last) return setPlaying(false);
    const timer = setTimeout(() => setStep(step + 1), 2_200);
    return () => clearTimeout(timer);
  }, [playing, step, last]);

  const choose = (value: boolean) => {
    setSolved(value);
    setStep(0);
    setPlaying(true);
  };

  return (
    <article>
      <h2>{concept.pt} <i>{concept.en}</i></h2>
      <p>{concept.impactPt} <i>{concept.impactEn}</i></p>

      <div className="actions">
        <button aria-pressed={!solved} onClick={() => choose(false)}>Com o problema <i>With the problem</i></button>
        <button aria-pressed={solved} onClick={() => choose(true)}>Resolvido <i>Solved</i></button>
      </div>

      <div className="lanes">
        {frame.lanes.map(([name, ...items]) => (
          <div key={name} className="lane">
            <strong>{name}</strong>
            <div>
              {items.map((item, i) => (
                <span key={`${item}-${i}`} className={item.startsWith('!') ? 'bad' : item.startsWith('*') ? 'ok' : ''}>
                  {item.replace(/^[!*]/, '')}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="note" aria-live="polite">{frame.pt} <i>{frame.en}</i></p>

      <div className="actions">
        <button disabled={step === 0} onClick={() => { setPlaying(false); setStep(step - 1); }}>Voltar <i>Back</i></button>
        <button disabled={last} onClick={() => { setPlaying(false); setStep(step + 1); }}>Avançar <i>Next</i></button>
        <button onClick={() => { if (last) setStep(0); setPlaying(!playing); }}>
          {playing ? <>Pausar <i>Pause</i></> : <>Tocar <i>Play</i></>}
        </button>
        <span>{step + 1} / {frames.length}</span>
      </div>

      <details key={concept.id}>
        <summary>Por que acontece e como se resolve <i>Why it happens and how to solve it</i></summary>
        <p>{concept.whyPt}</p>
        <p><i>{concept.whyEn}</i></p>
      </details>
    </article>
  );
}

export function Concepts() {
  const [id, setId] = useState(concepts[0]!.id);
  const concept = concepts.find((c) => c.id === id)!;
  return (
    <main className="concepts">
      <nav aria-label="Problemas / Problems">
        {concepts.map((c) => (
          <button key={c.id} aria-pressed={c.id === id} onClick={() => setId(c.id)}>
            <b>{c.id}</b> {c.pt} <i>{c.en}</i>
          </button>
        ))}
      </nav>
      <Player key={concept.id} concept={concept} />
    </main>
  );
}
