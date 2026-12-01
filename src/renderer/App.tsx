import { AlertTriangle } from 'lucide-react';
import { useEffect } from 'react';
import { GameShell } from '@/layouts/GameShell';
import { Dashboard } from '@/pages/Dashboard';
import { Employees } from '@/pages/Employees';
import { Operations } from '@/pages/Operations';
import { Invest } from '@/pages/Invest';
import { Tenders } from '@/pages/Tenders';
import { WorldMap } from '@/pages/WorldMap';
import { Finance } from '@/pages/Finance';
import { MainMenu } from '@/pages/MainMenu';
import { Market } from '@/pages/Market';
import { NewGame } from '@/pages/NewGame';
import { NewProduct } from '@/pages/NewProduct';
import { News } from '@/pages/News';
import { Portfolio } from '@/pages/Portfolio';
import { Research } from '@/pages/Research';
import { Button, Modal, cx } from '@/components/ui';
import { useLang, useT } from '@/i18n';
import { useGame } from '@/store/game';

function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed bottom-12 right-4 z-[60] flex w-80 flex-col gap-2" aria-live="polite">
      {toasts.map((x) => (
        <div key={x.id} className={cx('animate-in rounded-card border px-3 py-2 text-sm shadow-lg', x.kind === 'error' ? 'border-bad/40 bg-surface text-bad' : x.kind === 'ok' ? 'border-ok/40 bg-surface text-ok' : 'border-line bg-surface text-text')}>
          {x.text}
        </div>
      ))}
    </div>
  );
}

function GameOver() {
  const t = useT();
  const state = useGame((s) => s.state);
  const exit = useGame((s) => s.exitToMenu);
  if (!state?.gameOver) return null;
  return (
    <Modal title={t('gameover.title')} onClose={() => undefined} footer={<Button variant="primary" onClick={() => void exit()}>{t('nav.mainMenu')}</Button>}>
      <div className="flex gap-3">
        <AlertTriangle className="shrink-0 text-bad" />
        <p className="text-sm">{t('gameover.text')}</p>
      </div>
    </Modal>
  );
}

function GameScreen() {
  const page = useGame((s) => s.page);
  const state = useGame((s) => s.state);
  if (!state) return <GameShell>{null}</GameShell>;
  return (
    <GameShell>
      {page === 'dashboard' && <Dashboard state={state} />}
      {page === 'news' && <News state={state} />}
      {page === 'newProduct' && <NewProduct state={state} />}
      {page === 'portfolio' && <Portfolio state={state} />}
      {page === 'research' && <Research state={state} />}
      {page === 'employees' && <Employees state={state} />}
      {page === 'operations' && <Operations state={state} />}
      {page === 'finance' && <Finance state={state} />}
      {page === 'market' && <Market state={state} />}
      {page === 'invest' && <Invest state={state} />}
      {page === 'tenders' && <Tenders state={state} />}
      {page === 'worldMap' && <WorldMap state={state} />}
      <GameOver />
    </GameShell>
  );
}

export function App() {
  const screen = useGame((s) => s.screen);
  const lang = useLang((s) => s.lang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return (
    <>
      {screen === 'menu' && <MainMenu />}
      {screen === 'newGame' && <NewGame />}
      {screen === 'game' && <GameScreen />}
      <Toasts />
    </>
  );
}
