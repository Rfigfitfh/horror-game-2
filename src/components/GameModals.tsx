import React from 'react';
import { FastForward } from 'lucide-react';
import { countClearedLocks, countTrainEscapeParts } from '../game/rules';
import { EscapeRouteType, GameHudState } from '../game/types';
import { BookOfEscapeModal } from './BookOfEscapeModal';

interface GameModalsProps {
  hud: GameHudState;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onCloseBook: () => void;
  onCloseClueNote: () => void;
  onSkipCutscene: () => void;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function routeDescription(route: EscapeRouteType | null): { title: string; subtitle: string } {
  switch (route) {
    case 'train_tunnel':
      return {
        title: 'Underground Train Escape',
        subtitle:
          'You repaired the maintenance railcar, pulled the railway lever, and sped down the dark tracks.',
      };
    case 'yard_gate':
      return {
        title: 'Backyard Gate Escape',
        subtitle:
          'You cut the rusted chain, unlocked the yard padlock, and slipped past the perimeter.',
      };
    default:
      return {
        title: 'Front Door Escape',
        subtitle: 'You pried the boards, powered the breaker, and slipped into the cold night air.',
      };
  }
}

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  onResume,
  onRestart,
  onMainMenu,
  onCloseBook,
  onCloseClueNote,
  onSkipCutscene,
}) => {
  if (hud.bookOpen && hud.phase === 'playing') {
    return <BookOfEscapeModal onClose={onCloseBook} />;
  }

  if (hud.clueNoteOpen && hud.phase === 'playing') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="basement-clue-note-title"
        className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/86 p-4 pointer-events-auto"
      >
        <div className="relative w-full max-w-lg rounded-lg bg-[#1c1510] border-2 border-[#6b502c]/70 shadow-2xl p-6 sm:p-7 text-[#eadbc0]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#b89760] mb-1">
            Weathered Caretaker&rsquo;s Note
          </p>
          <h2
            id="basement-clue-note-title"
            className="font-display text-2xl font-semibold text-[#f6ead2] border-b border-[#6b502c]/45 pb-3 mb-4"
          >
            The Hidden Basement Secret Door
          </h2>
          <p className="text-sm leading-relaxed text-[#d7c6a9] mb-4">
            &ldquo;Descend through the Kitchen staircase into the{' '}
            <span className="text-[#f4e4c4] font-medium">Boiler Room</span> and follow the pipes
            west into the <span className="text-[#f4e4c4] font-medium">Wine Cellar</span>. On the
            cellar&rsquo;s north stone wall stands an iron-strapped oak vault door.&rdquo;
          </p>
          <p className="text-sm leading-relaxed text-[#c9b99e] mb-6">
            Search the house drawers and cabinets for the{' '}
            <span className="text-[#96e4b4] font-medium">Basement Secret Key</span> (or bring the{' '}
            <span className="text-[#f4e4c4] font-medium">Skeleton Key</span>) to unlock the{' '}
            <span className="text-[#f4e4c4] font-medium">Hidden Lower Vault</span> and claim the
            stockpiled supplies inside.
          </p>
          <div className="flex items-center justify-between pt-3 border-t border-[#6b502c]/45">
            <span className="text-xs text-[#9c8c73]">Press Esc or Close to continue</span>
            <button
              type="button"
              onClick={onCloseClueNote}
              className="py-2 px-5 text-sm font-semibold text-[#f5ece0] bg-[#7d2520] hover:bg-[#962d27] rounded-md transition-colors cursor-pointer"
            >
              Close Note
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'escape_cutscene') {
    const route = routeDescription(hud.escapeRoute);
    return (
      <div
        data-testid="escape-cutscene-overlay"
        className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none overflow-hidden"
      >
        <div className="relative z-20 h-14 sm:h-16 bg-[#020305] border-b border-white/10 flex items-center justify-between px-4 sm:px-8">
          <span className="text-xs tracking-[0.2em] uppercase text-[#87b88d] font-medium">
            The 5th Day: Undead Manor · {route.title}
          </span>
          <button
            type="button"
            data-testid="skip-escape-cutscene-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onSkipCutscene();
            }}
            className="pointer-events-auto flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold tracking-wide text-[#f2ece3] bg-[#121620] hover:bg-[#2a5c3a] border border-white/18 rounded-md transition-colors cursor-pointer"
          >
            <FastForward className="w-4 h-4" />
            <span>Skip Cutscene</span>
          </button>
        </div>

        <div className="relative z-20 pb-8 sm:pb-12 pt-5 px-6 bg-[#020305]/92 border-t border-white/10 text-center">
          <p className="font-display text-xl sm:text-3xl text-[#f2ece3] max-w-2xl mx-auto">
            {hud.escapeSubtitle || route.subtitle}
          </p>
        </div>
      </div>
    );
  }

  if (hud.phase === 'caught') {
    const lidPct = Math.min(48, Math.max(0, hud.caughtBlink) * 48);
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#180405]/65 pointer-events-none overflow-hidden">
        <div
          className="fixed top-0 left-0 right-0 bg-[#020305] transition-[height] duration-75"
          style={{ height: `${lidPct}%` }}
        />
        <div
          className="fixed bottom-0 left-0 right-0 bg-[#020305] transition-[height] duration-75"
          style={{ height: `${lidPct}%` }}
        />
        <div className="relative z-10 text-center px-6">
          <p className="text-xs tracking-[0.25em] uppercase text-[#d87c78] mb-2">
            The 5th Day: Undead Manor · It Found You
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[#f5ece5]">
            {hud.day >= hud.maxDays ? 'Final Night Over' : `Waking Up — Day ${hud.day + 1}`}
          </h2>
        </div>
      </div>
    );
  }

  if (hud.phase === 'execution') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, transparent 34%, rgba(65, 4, 6, 0.84) 100%)',
          }}
        />
        <div className="relative text-center mt-4">
          <p className="text-xs tracking-[0.28em] uppercase text-[#e07b77] mb-1">
            Day 5 · Basement Execution Room
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#f5ece5]">
            No Escape Left
          </h2>
        </div>
        <div className="relative text-center mb-4">
          <p className="text-xs sm:text-sm text-[#cbbab3] tracking-wide">
            Dragged beneath the house behind the locked iron gate...
          </p>
        </div>
      </div>
    );
  }

  if (hud.phase === 'paused') {
    const yardParts = Number(hud.yardGate.chainCut) + Number(hud.yardGate.padlockUnlocked);
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#06080c]/82 p-4 pointer-events-auto">
        <div className="w-full max-w-sm bg-[#0d1118] border border-white/12 rounded-lg p-6 shadow-2xl">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#c5a36c] mb-1">
            The 5th Day: Undead Manor
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#f2ece3] mb-1">
            Paused
          </h2>
          <p className="text-xs text-[#9c9489] mb-6 font-mono-num">
            Day {hud.day}/{hud.maxDays} · Door {countClearedLocks(hud.locks)}/3 · Yard {yardParts}/2
            {' · '}Train {countTrainEscapeParts(hud.trainEscape)}/3
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 px-4 text-sm font-semibold text-[#f5efe6] bg-[#8f2622] hover:bg-[#a82e29] rounded-md transition-colors cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 px-4 text-sm font-medium text-[#dcd5ca] bg-[#171d27] hover:bg-[#202836] border border-white/10 rounded-md transition-colors cursor-pointer"
            >
              Restart Mansion
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="w-full py-2.5 px-4 text-sm font-medium text-[#9f978c] hover:text-white rounded-md transition-colors cursor-pointer"
            >
              Return to Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'gameover') {
    const escaped = hud.outcome === 'escaped';
    const route = routeDescription(hud.escapeRoute);

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#06080c]/88 p-4 pointer-events-auto">
        <div className="w-full max-w-md bg-[#0d1118] border border-white/12 rounded-lg p-7 shadow-2xl">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#c5a36c] mb-1.5">
            The 5th Day: Undead Manor
          </p>
          <p
            className={`text-xs tracking-[0.2em] uppercase mb-2 ${
              escaped ? 'text-[#87b88d]' : 'text-[#cf6c68]'
            }`}
          >
            {escaped
              ? `SURVIVED IN ${hud.day} ${hud.day === 1 ? 'DAY' : 'DAYS'} · ${route.title}`
              : 'Lost Inside'}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#f2ece3] mb-2">
            {escaped ? 'YOU ESCAPED' : 'YOU DIED — TRAPPED FOREVER'}
          </h2>
          <p className="text-sm text-[#a69e93] mb-6">
            {escaped
              ? route.subtitle
              : 'The zombie dragged you into the locked basement execution room on the final night.'}
          </p>

          <div className="grid grid-cols-3 gap-3 mb-6 py-3.5 px-4 rounded-md bg-[#121721] border border-white/8">
            <div>
              <div className="text-[11px] text-[#8c857b]">Days</div>
              <div className="text-lg font-semibold text-[#f2ece3] font-mono-num">
                {hud.day}/{hud.maxDays}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8c857b]">Door Locks</div>
              <div className="text-lg font-semibold text-[#f2ece3] font-mono-num">
                {countClearedLocks(hud.locks)}/3
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8c857b]">Time</div>
              <div className="text-lg font-semibold text-[#f2ece3] font-mono-num">
                {formatDuration(hud.elapsedSeconds)}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 py-3 px-5 text-sm font-semibold text-[#f5efe6] bg-[#8f2622] hover:bg-[#a82e29] rounded-md transition-colors cursor-pointer"
            >
              {escaped ? 'Play Again' : 'Restart'}
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="py-3 px-5 text-sm font-medium text-[#cfc7bc] bg-[#171d27] hover:bg-[#202836] border border-white/10 rounded-md transition-colors cursor-pointer"
            >
              Home Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
