import { useEffect, useState } from 'react';
import { AlertCircle, FlipVertical2, RefreshCw, SlidersHorizontal, X } from 'lucide-react';
import { usePuzzleSession } from './hooks/usePuzzleSession';
import { ChessBoard } from './components/ChessBoard';
import { Header } from './components/Header';
import { ControlPanel } from './components/ControlPanel';
import { MobileActionBar } from './components/MobileActionBar';
import { FilterDrawer } from './components/FilterDrawer';
import { MistakesPanel } from './components/MistakesPanel';
import { StatsModal } from './components/StatsModal';
import { SettingsModal } from './components/SettingsModal';
import { getObjectiveText } from './data/themes';

export function App() {
  const session = usePuzzleSession();
  const [filterOpen, setFilterOpen] = useState(false);
  const [mistakesOpen, setMistakesOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  // Desktop keyboard shortcuts (ignored when typing in inputs or modals open)
  useEffect(() => {
    const anyModalOpen = filterOpen || mistakesOpen || statsOpen || settingsOpen;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen || session.pendingPromotion) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        session.goToPly(session.viewPly - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        session.goToPly(session.viewPly + 1);
      } else if (e.key.toLowerCase() === 'h') {
        session.requestHint();
      } else if (e.key.toLowerCase() === 'r') {
        session.retryPuzzle();
      } else if (e.key.toLowerCase() === 's') {
        session.revealSolution();
      } else if (e.key.toLowerCase() === 'a') {
        session.toggleAnalyze();
      } else if (e.key.toLowerCase() === 'f') {
        session.flipBoard();
      } else if (
        (e.key === ' ' || e.key === 'Enter') &&
        (session.status === 'solved' || session.status === 'revealed')
      ) {
        e.preventDefault();
        void session.loadNextPuzzle();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filterOpen, mistakesOpen, session, settingsOpen, statsOpen]);

  const isCompleted = session.status === 'solved' || session.status === 'revealed';
  const mobileObjective = session.puzzle
    ? getObjectiveText(session.puzzle.themes, session.progress.settings.showObjectiveHint)
    : '';

  const mobileToneBanner = session.isAnalyzing
    ? 'border-[#7C3AED]/40 dark:border-[#A78BFA]/45 bg-[#EDE9FE] dark:bg-[#3B2D6E]/75 text-[#5B21B6] dark:text-[#F5F3FF]'
    : session.feedback.tone === 'success'
      ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
      : session.feedback.tone === 'error'
        ? 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300'
        : session.feedback.tone === 'warning'
          ? 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300'
          : 'border-[#7C3AED]/15 dark:border-[#A78BFA]/18 bg-white dark:bg-[#1A162B] text-[#1E1B2E] dark:text-[#F5F3FF]';

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col bg-[#FAF8FF] dark:bg-[#0F0D1A] text-[#1E1B2E] dark:text-[#F5F3FF]">
      <Header
        mode={session.mode}
        progress={session.progress}
        onSelectMode={(next) => {
          if (next === 'custom' && session.mode !== 'custom') {
            setFilterOpen(true);
          }
          session.switchMode(next);
        }}
        onOpenFilter={() => setFilterOpen(true)}
        onOpenMistakes={() => setMistakesOpen(true)}
        onOpenStats={() => setStatsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleSound={() =>
          session.updateSettings({ soundEnabled: !session.progress.settings.soundEnabled })
        }
        onToggleTheme={() =>
          session.updateSettings({
            themeMode: session.progress.settings.themeMode === 'dark' ? 'light' : 'dark',
          })
        }
      />

      {/* Main Content Workspace */}
      <main className="flex-1 min-h-0 flex flex-col lg:flex-row items-center lg:items-stretch justify-center max-w-7xl w-full mx-auto px-2.5 sm:px-5 py-2 sm:py-4 lg:py-5 gap-3 lg:gap-7">
        {/* Mobile Compact Turn & Live Feedback Strip (above board) */}
        <div className="lg:hidden w-full max-w-[min(100%,540px)] flex items-center gap-2">
          <div
            className={`flex-1 min-w-0 rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-colors ${mobileToneBanner}`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-6 h-6 rounded-md flex items-center justify-center border shrink-0 text-sm leading-none ${
                  session.playerColor === 'white'
                    ? 'bg-white border-zinc-300 text-zinc-900'
                    : 'bg-zinc-900 border-zinc-600 text-white'
                }`}
              >
                {session.playerColor === 'white' ? '♔' : '♚'}
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-xs font-bold truncate">
                  {session.isAnalyzing ? 'Analysis Sandbox' : session.feedback.title}
                </p>
                <p className="text-[11px] opacity-80 truncate">
                  {session.isAnalyzing
                    ? 'Free play for both sides'
                    : isCompleted
                      ? session.feedback.detail
                      : mobileObjective}
                </p>
              </div>
            </div>

            {typeof session.feedback.ratingDelta === 'number' && !session.isAnalyzing && (
              <span
                className={`shrink-0 px-1.5 py-0.5 rounded text-xs font-bold tabular-nums ${
                  session.feedback.ratingDelta >= 0
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                }`}
              >
                {session.feedback.ratingDelta >= 0
                  ? `+${session.feedback.ratingDelta}`
                  : session.feedback.ratingDelta}
              </span>
            )}
          </div>

          {session.mode === 'custom' && (
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              aria-label="Edit theme and rating filters"
              className="p-2.5 rounded-xl border border-[#7C3AED]/15 dark:border-[#A78BFA]/18 bg-white dark:bg-[#1A162B] text-[#1E1B2E] dark:text-[#F5F3FF] shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={session.flipBoard}
            aria-label="Flip board"
            className="p-2.5 rounded-xl border border-[#7C3AED]/15 dark:border-[#A78BFA]/18 bg-white dark:bg-[#1A162B] text-[#1E1B2E] dark:text-[#F5F3FF] shrink-0"
          >
            <FlipVertical2 className="w-4 h-4" />
          </button>
        </div>

        {/* Left / Center Prominent Board Column */}
        <section className="flex-1 min-h-0 w-full flex flex-col items-center justify-center">
          <div className="w-full max-w-[min(100%,calc(100dvh-236px),560px)] lg:max-w-[min(100%,calc(100dvh-104px),680px)] relative">
            {session.manifestError ? (
              <div className="aspect-square w-full rounded-2xl border border-rose-500/30 bg-white dark:bg-[#1A162B] p-6 flex flex-col items-center justify-center text-center gap-3">
                <AlertCircle className="w-9 h-9 text-rose-500" />
                <div>
                  <h2 className="text-base font-bold text-[#1E1B2E] dark:text-[#F5F3FF]">
                    Could not load puzzle dataset
                  </h2>
                  <p className="text-xs text-[#5B5478] dark:text-[#A9A2C6] mt-1 max-w-sm">
                    {session.manifestError}
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    type="button"
                    onClick={() => void session.bootDataset()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7C3AED] dark:bg-[#A78BFA] hover:opacity-90 text-white dark:text-[#0F0D1A] text-xs font-bold"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="px-4 py-2 rounded-full border border-[#7C3AED]/20 dark:border-[#A78BFA]/25 text-xs font-semibold"
                  >
                    Dataset Settings
                  </button>
                </div>
              </div>
            ) : session.emptyPoolMessage ? (
              <div className="aspect-square w-full rounded-2xl border border-[#7C3AED]/15 dark:border-[#A78BFA]/18 bg-white dark:bg-[#1A162B] p-6 flex flex-col items-center justify-center text-center gap-3">
                <p className="text-base font-bold text-[#1E1B2E] dark:text-[#F5F3FF]">
                  {session.mode === 'mistakes' ? 'All caught up!' : 'No matching puzzles'}
                </p>
                <p className="text-xs text-[#5B5478] dark:text-[#A9A2C6] max-w-sm leading-relaxed">
                  {session.emptyPoolMessage}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  {session.mode === 'custom' && (
                    <button
                      type="button"
                      onClick={() => setFilterOpen(true)}
                      className="px-4 py-2 rounded-full bg-[#7C3AED] dark:bg-[#A78BFA] hover:opacity-90 text-white dark:text-[#0F0D1A] text-xs font-bold"
                    >
                      Adjust Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => session.switchMode('rated')}
                    className="px-4 py-2 rounded-full border border-[#7C3AED]/20 dark:border-[#A78BFA]/25 text-xs font-semibold hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]"
                  >
                    Back to Rated Mode
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative">
                <ChessBoard
                  fen={session.boardState.fen}
                  orientation={session.orientation}
                  turnColor={session.boardState.turnColor}
                  dests={session.boardState.dests}
                  movableColor={session.boardState.movableColor}
                  lastMove={session.boardState.lastMove}
                  inCheck={session.boardState.inCheck}
                  shapes={session.boardState.shapes}
                  boardTheme={session.progress.settings.boardTheme}
                  pieceTheme={session.progress.settings.pieceTheme}
                  showCoordinates={session.progress.settings.showCoordinates}
                  shakeKey={session.shakeKey}
                  pendingPromotion={session.pendingPromotion}
                  onMove={session.handleBoardMove}
                  onSelectPromotion={session.handleSelectPromotion}
                  onCancelPromotion={session.handleCancelPromotion}
                />

                {session.isLoadingPuzzle && (
                  <div className="absolute inset-0 z-20 rounded-2xl bg-[#0F0D1A]/35 backdrop-blur-[1px] flex items-center justify-center">
                    <div className="px-4 py-2 rounded-full bg-[#1A162B]/95 border border-[#A78BFA]/25 text-[#F5F3FF] text-xs font-semibold shadow-lg flex items-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#A78BFA]" />
                      Loading puzzle shard…
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Desktop Spacious Right Control Panel */}
        <div className="hidden lg:flex w-[372px] xl:w-[400px] shrink-0 flex-col justify-center overflow-y-auto slim-scroll py-1">
          <ControlPanel
            mode={session.mode}
            filter={session.filter}
            matchingCount={session.matchingCount}
            puzzle={session.puzzle}
            timeline={session.timeline}
            currentPly={session.currentPly}
            viewPly={session.viewPly}
            maxReplayPly={session.maxReplayPly}
            status={session.status}
            playerColor={session.playerColor}
            orientation={session.orientation}
            hintLevel={session.hintLevel}
            feedback={session.feedback}
            isAnalyzing={session.isAnalyzing}
            analysisMoves={session.analysisMoves}
            activeFen={session.boardState.fen}
            progress={session.progress}
            onHint={session.requestHint}
            onRetry={session.retryPuzzle}
            onReveal={session.revealSolution}
            onToggleAnalyze={session.toggleAnalyze}
            onUndoAnalysis={session.undoAnalysisMove}
            onResetAnalysis={session.resetAnalysis}
            onFlip={session.flipBoard}
            onNext={() => void session.loadNextPuzzle()}
            onGoToPly={session.goToPly}
            onOpenFilter={() => setFilterOpen(true)}
            onOpenMistakes={() => setMistakesOpen(true)}
            onPracticeTheme={session.practiceTheme}
          />
        </div>
      </main>

      {/* Mobile Thumb-Friendly Action Bar */}
      <MobileActionBar
        hasPuzzle={Boolean(session.puzzle)}
        status={session.status}
        isAnalyzing={session.isAnalyzing}
        onHint={session.requestHint}
        onRetry={session.retryPuzzle}
        onReveal={session.revealSolution}
        onToggleAnalyze={session.toggleAnalyze}
        onOpenDetails={() => setMobileDetailsOpen(true)}
        onNext={() => void session.loadNextPuzzle()}
      />

      {/* Mobile Slide-Up Move List & Puzzle Info Drawer */}
      {mobileDetailsOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/55 backdrop-blur-[2px]"
          onClick={() => setMobileDetailsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Puzzle moves and details"
        >
          <div
            className="w-full max-h-[82dvh] rounded-t-3xl bg-[#FAF8FF] dark:bg-[#0F0D1A] border-t border-[#7C3AED]/15 dark:border-[#A78BFA]/20 p-4 overflow-y-auto slim-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-[#1E1B2E] dark:text-[#F5F3FF]">
                Moves & Puzzle Details
              </span>
              <button
                type="button"
                onClick={() => setMobileDetailsOpen(false)}
                aria-label="Close details drawer"
                className="p-1.5 rounded-full text-[#5B5478] dark:text-[#A9A2C6] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ControlPanel
              mode={session.mode}
              filter={session.filter}
              matchingCount={session.matchingCount}
              puzzle={session.puzzle}
              timeline={session.timeline}
              currentPly={session.currentPly}
              viewPly={session.viewPly}
              maxReplayPly={session.maxReplayPly}
              status={session.status}
              playerColor={session.playerColor}
              orientation={session.orientation}
              hintLevel={session.hintLevel}
              feedback={session.feedback}
              isAnalyzing={session.isAnalyzing}
              analysisMoves={session.analysisMoves}
              activeFen={session.boardState.fen}
              progress={session.progress}
              onHint={() => {
                session.requestHint();
                setMobileDetailsOpen(false);
              }}
              onRetry={() => {
                session.retryPuzzle();
                setMobileDetailsOpen(false);
              }}
              onReveal={session.revealSolution}
              onToggleAnalyze={() => {
                session.toggleAnalyze();
                setMobileDetailsOpen(false);
              }}
              onUndoAnalysis={session.undoAnalysisMove}
              onResetAnalysis={session.resetAnalysis}
              onFlip={session.flipBoard}
              onNext={() => {
                void session.loadNextPuzzle();
                setMobileDetailsOpen(false);
              }}
              onGoToPly={session.goToPly}
              onOpenFilter={() => {
                setMobileDetailsOpen(false);
                setFilterOpen(true);
              }}
              onOpenMistakes={() => {
                setMobileDetailsOpen(false);
                setMistakesOpen(true);
              }}
              onPracticeTheme={(t) => {
                session.practiceTheme(t);
                setMobileDetailsOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Drawers & Modals */}
      <FilterDrawer
        open={filterOpen}
        manifest={session.manifest}
        filter={session.filter}
        onClose={() => setFilterOpen(false)}
        onApply={session.applyFilter}
      />

      <MistakesPanel
        open={mistakesOpen}
        progress={session.progress}
        onClose={() => setMistakesOpen(false)}
        onPracticeMistake={session.practiceSpecificMistake}
        onPracticeTheme={session.practiceTheme}
        onStartMistakeSession={() => session.switchMode('mistakes')}
        onClearQueue={session.clearMistakeQueue}
      />

      <StatsModal
        open={statsOpen}
        progress={session.progress}
        onClose={() => setStatsOpen(false)}
        onImportProgress={session.replaceProgress}
        onResetProgress={session.resetProgress}
        onPracticeTheme={session.practiceTheme}
      />

      <SettingsModal
        open={settingsOpen}
        settings={session.progress.settings}
        manifest={session.manifest}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={session.updateSettings}
      />
    </div>
  );
}

export default App;
