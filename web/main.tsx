import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CallCenter } from './call-center.js';
import { Concepts } from './concepts.js';

function App() {
  const [tab, setTab] = useState<'center' | 'concepts'>('center');
  return (
    <>
      <header>
        <strong>Mini Central de Chamadas</strong>
        <nav>
          <button aria-pressed={tab === 'center'} onClick={() => setTab('center')}>
            A central ao vivo <i>Live call center</i>
          </button>
          <button aria-pressed={tab === 'concepts'} onClick={() => setTab('concepts')}>
            Os problemas, desenhados <i>The problems, drawn</i>
          </button>
        </nav>
      </header>
      {tab === 'center' ? <CallCenter /> : <Concepts />}
    </>
  );
}

// StrictMode monta cada componente duas vezes em desenvolvimento, para achar efeitos sem limpeza.
// StrictMode mounts each component twice in development, to find effects without a cleanup.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
