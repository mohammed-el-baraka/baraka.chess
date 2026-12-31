import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import type {
  FilterOptions,
  PlyNode,
  Puzzle,
  PuzzleManifest,
  PuzzleStatus,
  SideColor,
  TrainingMode,
  UserProgress,
  UserSettings,
} from '../types/puzzle';
import {
  computeSolutionTimeline,
  formatUci,
  getLegalDests,
  getPlayerColorFromPuzzle,
  isPromotionMove,
  parseUci,
  validatePlayerMove,
} from '../lib/chessEngine';
import {
  buildPostPuzzleLesson,
  buildStage1CoachHint,
  buildStage2CoachHint,
  diagnoseWrongMove,
} from '../lib/barkokCoach';
import { UI_STRINGS, isRtlLanguage } from '../lib/i18n';
import { puzzleRepo } from '../lib/puzzleLoader';
import {
  createInitialProgress,
  loadProgress,
  recordPuzzleOutcome,
  saveProgress,
} from '../lib/storage';
import { chessAudio } from '../lib/audio';
import type { PendingPromotion } from '../components/ChessBoard';

export interface FeedbackState {
  tone: 'neutral' | 'success' | 'error' | 'info' | 'warning';
  title: string;
  detail?: string;
  ratingDelta?: number | null;
}

export interface AnalysisMove {
  san: string;
  fen: string;
  from: string;
  to: string;
  color: 'w' | 'b';
  moveNumber: number;
  isCheck: boolean;
}

interface WrongMovePreview {
  fen: string;
  from: string;
  to: string;
}

const DEFAULT_FILTER: FilterOptions = {
  themes: [],
  minRating: 600,
  maxRating: 2600,
  unseenOnly: false,
};

export function usePuzzleSession() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [manifest, setManifest] = useState<PuzzleManifest | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [isLoadingPuzzle, setIsLoadingPuzzle] = useState<boolean>(true);
  const [emptyPoolMessage, setEmptyPoolMessage] = useState<string | null>(null);

  const [mode, setMode] = useState<TrainingMode>('rated');
  const [filter, setFilter] = useState<FilterOptions>(DEFAULT_FILTER);
  const [matchingCount, setMatchingCount] = useState<number | null>(null);

  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [timeline, setTimeline] = useState<PlyNode[]>([]);
  const [currentPly, setCurrentPly] = useState<number>(0);
  const [viewPly, setViewPly] = useState<number>(0);
  const [status, setStatus] = useState<PuzzleStatus>('loading');
  const [orientation, setOrientation] = useState<SideColor>('white');
  const [playerColor, setPlayerColor] = useState<SideColor>('white');

  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [shakeKey, setShakeKey] = useState<number>(0);
  const [wrongShape, setWrongShape] = useState<DrawShape[] | null>(null);
  const [wrongPreview, setWrongPreview] = useState<WrongMovePreview | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState>({
    tone: 'neutral',
    title: 'Loading puzzles…',
  });

  // Free analysis exploration state
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisBaseFen, setAnalysisBaseFen] = useState<string | null>(null);
  const [analysisMoves, setAnalysisMoves] = useState<AnalysisMove[]>([]);

  // Per-puzzle attempt tracking (prevents double rating penalty on retry)
  const outcomeRecordedRef = useRef<boolean>(false);
  const madeMistakeRef = useRef<boolean>(false);
  const usedAnyHintRef = useRef<boolean>(false);
  const usedRevealOrFullHintRef = useRef<boolean>(false);
  const sessionSeenRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<number[]>([]);

  // Keep latest progress in a ref for async callbacks
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  // Persist progress & sync audio/theme/RTL language side effects
  useEffect(() => {
    saveProgress(progress);
    chessAudio.setEnabled(progress.settings.soundEnabled);
    const root = document.documentElement;
    if (progress.settings.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const lang = progress.settings.language || 'en';
    root.lang = lang;
    root.dir = isRtlLanguage(lang) ? 'rtl' : 'ltr';
  }, [progress]);

  // Cleanup timers on unmount
  useEffect(() => () => clearTimers(), [clearTimers]);

  const startPuzzleInstance = useCallback(
    (nextPuzzle: Puzzle) => {
      clearTimers();
      const nextTimeline = computeSolutionTimeline(nextPuzzle);
      const side = getPlayerColorFromPuzzle(nextPuzzle);

      outcomeRecordedRef.current = false;
      madeMistakeRef.current = false;
      usedAnyHintRef.current = false;
      usedRevealOrFullHintRef.current = false;

      setEmptyPoolMessage(null);
      setPuzzle(nextPuzzle);
      setTimeline(nextTimeline);
      setPlayerColor(side);
      setOrientation(side);
      setCurrentPly(0);
      setViewPly(0);
      setStatus('setup');
      setHintLevel(0);
      setWrongShape(null);
      setWrongPreview(null);
      setPendingPromotion(null);
      setIsAnalyzing(false);
      setAnalysisBaseFen(null);
      setAnalysisMoves([]);
      setIsLoadingPuzzle(false);
      const ui = UI_STRINGS[progressRef.current.settings.language || 'en'];
      setFeedback({
        tone: 'info',
        title: ui.settingUpTitle,
        detail: ui.watchOpponentMove,
        ratingDelta: null,
      });

      // Automatically play opponent's setup move (moves[0]) after a crisp beat
      scheduleTimer(() => {
        const afterSetup = nextTimeline[1];
        if (!afterSetup) return;
        const curUi = UI_STRINGS[progressRef.current.settings.language || 'en'];
        setCurrentPly(1);
        setViewPly(1);
        setStatus('solving');
        if (afterSetup.isCheck) {
          chessAudio.play('check');
        } else if (afterSetup.isCapture) {
          chessAudio.play('capture');
        } else {
          chessAudio.play('setup');
        }
        setFeedback({
          tone: 'neutral',
          title: side === 'white' ? curUi.yourTurnWhite : curUi.yourTurnBlack,
          detail: curUi.opponentPlayed(afterSetup.san ?? ''),
          ratingDelta: null,
        });
      }, 380);
    },
    [clearTimers, scheduleTimer],
  );

  const loadNextPuzzle = useCallback(
    async (opts?: {
      targetMode?: TrainingMode;
      targetFilter?: FilterOptions;
      specificPuzzleId?: string;
      specificRatingHint?: number;
    }) => {
      clearTimers();
      const activeMode = opts?.targetMode ?? mode;
      const activeFilter = opts?.targetFilter ?? filter;
      const curProgress = progressRef.current;

      setIsLoadingPuzzle(true);
      setEmptyPoolMessage(null);
      setPendingPromotion(null);
      setWrongShape(null);
      setWrongPreview(null);
      setIsAnalyzing(false);

      try {
        if (opts?.specificPuzzleId) {
          const found = await puzzleRepo.getPuzzleById(
            opts.specificPuzzleId,
            opts.specificRatingHint,
          );
          if (found) {
            sessionSeenRef.current.add(found.id);
            startPuzzleInstance(found);
            return;
          }
        }

        if (activeMode === 'mistakes') {
          const queue = curProgress.mistakeQueue;
          if (queue.length === 0) {
            setIsLoadingPuzzle(false);
            setPuzzle(null);
            setEmptyPoolMessage(
              'Your mistake review queue is empty! Solve puzzles in Rated or Theme mode — any missed puzzles will appear here for targeted practice.',
            );
            return;
          }
          const sorted = [...queue].sort((a, b) => a.lastTriedAt - b.lastTriedAt);
          const pick = sorted.find((m) => m.puzzleId !== puzzle?.id) ?? sorted[0];
          const found = await puzzleRepo.getPuzzleById(pick.puzzleId, pick.rating);
          if (!found) {
            setIsLoadingPuzzle(false);
            setEmptyPoolMessage(`Could not locate queued puzzle #${pick.puzzleId} in the current dataset.`);
            return;
          }
          startPuzzleInstance(found);
          return;
        }

        const seenCombined = new Set<string>([
          ...Object.keys(curProgress.solvedIds),
          ...sessionSeenRef.current,
        ]);

        if (activeMode === 'custom') {
          const { puzzle: picked, totalMatching } = await puzzleRepo.pickFilteredPuzzle(
            activeFilter,
            seenCombined,
            puzzle?.id,
          );
          setMatchingCount(totalMatching);
          if (!picked) {
            setIsLoadingPuzzle(false);
            setPuzzle(null);
            setEmptyPoolMessage(
              totalMatching > 0 && activeFilter.unseenOnly
                ? `You've already solved all ${totalMatching} matching puzzles! Disable "Unseen only" to replay them.`
                : 'No puzzles match your selected themes and rating range. Try widening the rating window or clearing a theme filter.',
            );
            return;
          }
          sessionSeenRef.current.add(picked.id);
          startPuzzleInstance(picked);
          return;
        }

        // Default: Rated / Adaptive Practice — alternate White/Black preference for natural variety
        const preferredNextColor: SideColor | undefined = puzzle
          ? playerColor === 'white'
            ? 'black'
            : 'white'
          : undefined;

        const picked = await puzzleRepo.pickAdaptivePuzzle(
          curProgress.rating,
          seenCombined,
          puzzle?.id,
          preferredNextColor,
        );
        if (!picked) {
          setIsLoadingPuzzle(false);
          setEmptyPoolMessage('No puzzles found in the loaded dataset.');
          return;
        }
        sessionSeenRef.current.add(picked.id);
        startPuzzleInstance(picked);
      } catch (err) {
        setIsLoadingPuzzle(false);
        setManifestError(err instanceof Error ? err.message : 'Failed to load puzzle shard.');
      }
    },
    [clearTimers, filter, mode, playerColor, puzzle, startPuzzleInstance],
  );

  // Initial manifest boot
  const bootDataset = useCallback(
    async (baseUrlOverride?: string) => {
      setManifestError(null);
      setIsLoadingPuzzle(true);
      puzzleRepo.setBaseUrl(baseUrlOverride ?? progressRef.current.settings.customPuzzleBaseUrl);
      try {
        const mf = await puzzleRepo.getManifest();
        setManifest(mf);
        setFilter((prev) => ({
          ...prev,
          minRating: Math.max(400, mf.ratingMin),
          maxRating: Math.min(3200, Math.max(mf.ratingMax, 2400)),
        }));
        await loadNextPuzzle({ targetMode: 'rated' });
      } catch (err) {
        setIsLoadingPuzzle(false);
        setManifestError(
          err instanceof Error ? err.message : 'Unable to load puzzle dataset manifest.',
        );
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    void bootDataset();
  }, [bootDataset]);

  const applyOutcomeOnce = useCallback(
    (activePuzzle: Puzzle, solved: boolean): number | null => {
      if (outcomeRecordedRef.current) return null;
      outcomeRecordedRef.current = true;
      const affectsRating = mode === 'rated';
      const firstTryClean = solved && !madeMistakeRef.current && !usedRevealOrFullHintRef.current;

      const { next, ratingDelta } = recordPuzzleOutcome(progressRef.current, activePuzzle, {
        solved,
        affectsRating,
        firstTryClean,
        fromMistakeMode: mode === 'mistakes',
      });
      progressRef.current = next;
      setProgress(next);
      return affectsRating ? ratingDelta : null;
    },
    [mode],
  );

  const executePlayerMove = useCallback(
    (from: string, to: string, promotion?: PieceSymbol) => {
      if (!puzzle || timeline.length === 0) return;

      // Free analysis exploration branch
      if (isAnalyzing) {
        const currentFen =
          analysisMoves.length > 0
            ? analysisMoves[analysisMoves.length - 1].fen
            : (analysisBaseFen ?? timeline[viewPly]?.fen ?? puzzle.fen);
        const chess = new Chess(currentFen);
        const moveColor = chess.turn();
        const moveNumber = chess.moveNumber();
        try {
          const moved = chess.move({
            from: from as Square,
            to: to as Square,
            ...(promotion ? { promotion } : {}),
          });
          if (!moved) return;
          if (chess.inCheck()) chessAudio.play('check');
          else if (moved.promotion) chessAudio.play('promote');
          else if (moved.captured) chessAudio.play('capture');
          else chessAudio.play('move');

          setAnalysisMoves((prev) => [
            ...prev,
            {
              san: moved.san,
              fen: chess.fen(),
              from: moved.from,
              to: moved.to,
              color: moveColor,
              moveNumber,
              isCheck: chess.inCheck(),
            },
          ]);
        } catch {
          // Ignore illegal analysis moves
        }
        return;
      }

      if (status !== 'solving') return;
      const expectedUci = puzzle.moves[currentPly];
      const currentNode = timeline[currentPly];
      if (!expectedUci || !currentNode) return;

      const remainingPlies = puzzle.moves.length - currentPly;
      const isMateObjective =
        puzzle.themes.includes('mate') || Boolean(timeline[timeline.length - 1]?.isCheckmate);
      const allowAlternateMateIn2 = isMateObjective && remainingPlies === 3;

      const check = validatePlayerMove(currentNode.fen, from, to, expectedUci, promotion, {
        allowAlternateMateIn2,
      });
      if (!check.legal) return;

      setHintLevel(0);
      setWrongShape(null);
      setWrongPreview(null);

      if (check.correct) {
        const nextPly = currentPly + 1;
        let activePuzzle = puzzle;
        let activeTimeline = timeline;

        // Branch 1: Alternate forced Mate in 2 -> dynamically splice stubborn defense + mating target
        if (check.isAlternateMate && check.alternateContinuation) {
          const [defReply, mateMove] = check.alternateContinuation;
          activePuzzle = {
            ...puzzle,
            moves: [...puzzle.moves.slice(0, currentPly), check.uci, defReply, mateMove],
          };
          activeTimeline = computeSolutionTimeline(activePuzzle);
          setPuzzle(activePuzzle);
          setTimeline(activeTimeline);
        } else if (check.isAlternateMate && check.isCheckmate && check.fen && check.san) {
          // Branch 2: Alternate immediate Checkmate in 1
          const copy = timeline.slice(0, currentPly + 1);
          copy.push({
            ply: nextPly,
            fen: check.fen,
            uci: check.uci,
            san: check.san,
            from,
            to,
            color: playerColor === 'white' ? 'w' : 'b',
            isCheck: check.isCheck,
            isCheckmate: true,
            isCapture: check.isCapture,
          });
          activeTimeline = copy;
          setTimeline(copy);
        }

        const isLastMove = nextPly >= activePuzzle.moves.length || check.isCheckmate;

        setCurrentPly(nextPly);
        setViewPly(nextPly);

        if (isLastMove) {
          const lang = progressRef.current.settings.language || 'en';
          const ui = UI_STRINGS[lang];
          setStatus('solved');
          chessAudio.play('solved');
          const cleanSolve = !madeMistakeRef.current && !usedRevealOrFullHintRef.current;
          const delta = applyOutcomeOnce(activePuzzle, cleanSolve);
          setFeedback({
            tone: 'success',
            title: check.isCheckmate ? ui.checkmateSolvedTitle : ui.brilliantSolvedTitle,
            detail: check.isAlternateMate
              ? ui.foundAltMate(check.san ?? '')
              : cleanSolve
                ? usedAnyHintRef.current
                  ? ui.solvedWithHint
                  : ui.solvedFirstTry
                : ui.solvedAfterRetry,
            ratingDelta: delta,
          });

          if (progressRef.current.settings.autoAdvance) {
            scheduleTimer(() => {
              void loadNextPuzzle();
            }, 1450);
          }
        } else {
          const lang = progressRef.current.settings.language || 'en';
          const ui = UI_STRINGS[lang];
          if (check.isCheck) chessAudio.play('check');
          else if (check.isPromotion) chessAudio.play('promote');
          else if (check.isCapture) chessAudio.play('capture');
          else chessAudio.play('move');

          setStatus('opponent_reply');
          setFeedback({
            tone: 'success',
            title: ui.goodMoveTitle(check.san ?? ''),
            detail: check.isAlternateMate ? ui.altMateFollowup : ui.keepGoingDetail,
            ratingDelta: null,
          });

          scheduleTimer(() => {
            const replyPly = nextPly + 1;
            const replyNode = activeTimeline[replyPly];
            if (!replyNode) return;
            const curUi = UI_STRINGS[progressRef.current.settings.language || 'en'];
            setCurrentPly(replyPly);
            setViewPly(replyPly);
            setStatus('solving');
            if (replyNode.isCheck) chessAudio.play('check');
            else if (replyNode.isCapture) chessAudio.play('capture');
            else chessAudio.play('move');

            setFeedback({
              tone: 'neutral',
              title: playerColor === 'white' ? curUi.whiteToMove : curUi.blackToMove,
              detail: curUi.opponentReplied(replyNode.san ?? ''),
              ratingDelta: null,
            });
          }, 340);
        }
      } else {
        // Legal move, but NOT the puzzle solution: Coach Barkok diagnoses WHY it failed!
        const lang = progressRef.current.settings.language || 'en';
        const ui = UI_STRINGS[lang];
        madeMistakeRef.current = true;
        chessAudio.play('error');
        setShakeKey((k) => k + 1);
        setStatus('wrong');
        if (check.fen) {
          setWrongPreview({ fen: check.fen, from, to });
        }
        setWrongShape([{ orig: from as Key, dest: to as Key, brush: 'red' }]);

        const delta = applyOutcomeOnce(puzzle, false);
        const diagnosis = check.fen
          ? diagnoseWrongMove(
              currentNode.fen,
              check.fen,
              check.uci,
              expectedUci,
              puzzle.themes,
              lang,
            )
          : 'Try again, take a hint, or view Barkok’s explanation';

        setFeedback({
          tone: 'error',
          title: ui.wrongMoveTitle(check.san ?? formatUci(from, to)),
          detail: diagnosis,
          ratingDelta: delta,
        });

        scheduleTimer(() => {
          setWrongPreview(null);
          setWrongShape(null);
          setStatus('solving');
        }, 520);
      }
    },
    [
      analysisBaseFen,
      analysisMoves,
      applyOutcomeOnce,
      currentPly,
      isAnalyzing,
      loadNextPuzzle,
      playerColor,
      puzzle,
      scheduleTimer,
      status,
      timeline,
      viewPly,
    ],
  );

  const handleBoardMove = useCallback(
    (from: string, to: string) => {
      if (!puzzle || timeline.length === 0) return;
      if (!isAnalyzing && status !== 'solving') return;

      // If user had scrubbed back in history and tries to play, jump back to live ply first
      if (!isAnalyzing && viewPly !== currentPly) {
        setViewPly(currentPly);
        return;
      }

      const activeFen = isAnalyzing
        ? analysisMoves.length > 0
          ? analysisMoves[analysisMoves.length - 1].fen
          : (analysisBaseFen ?? timeline[viewPly]?.fen ?? puzzle.fen)
        : timeline[currentPly]?.fen;

      if (!activeFen) return;
      const chess = new Chess(activeFen);

      if (isPromotionMove(chess, from, to)) {
        const piece = chess.get(from as Square);
        setPendingPromotion({
          from,
          to,
          color: piece?.color === 'b' ? 'black' : 'white',
        });
        return;
      }

      executePlayerMove(from, to);
    },
    [
      analysisBaseFen,
      analysisMoves,
      currentPly,
      executePlayerMove,
      isAnalyzing,
      puzzle,
      status,
      timeline,
      viewPly,
    ],
  );

  const handleSelectPromotion = useCallback(
    (piece: PieceSymbol) => {
      if (!pendingPromotion) return;
      const { from, to } = pendingPromotion;
      setPendingPromotion(null);
      executePlayerMove(from, to, piece);
    },
    [executePlayerMove, pendingPromotion],
  );

  const handleCancelPromotion = useCallback(() => {
    setPendingPromotion(null);
  }, []);

  const requestHint = useCallback(() => {
    if (!puzzle || status !== 'solving' || isAnalyzing) return;
    if (viewPly !== currentPly) {
      setViewPly(currentPly);
    }
    const expectedUci = puzzle.moves[currentPly];
    const currentNode = timeline[currentPly];
    if (!expectedUci || !currentNode) return;
    const lang = progressRef.current.settings.language || 'en';

    if (hintLevel === 0) {
      usedAnyHintRef.current = true;
      setHintLevel(1);
      const coach = buildStage1CoachHint(currentNode.fen, expectedUci, puzzle.themes, lang);
      setFeedback({
        tone: 'info',
        title: coach.title,
        detail: coach.detail,
        ratingDelta: null,
      });
    } else {
      usedRevealOrFullHintRef.current = true;
      setHintLevel(2);
      const coach = buildStage2CoachHint(currentNode.fen, expectedUci, puzzle.themes, lang);
      setFeedback({
        tone: 'warning',
        title: coach.title,
        detail: coach.detail,
        ratingDelta: null,
      });
    }
  }, [currentPly, hintLevel, isAnalyzing, puzzle, status, timeline, viewPly]);

  const revealSolution = useCallback(() => {
    if (!puzzle || timeline.length === 0) return;
    clearTimers();
    const lang = progressRef.current.settings.language || 'en';
    usedRevealOrFullHintRef.current = true;
    const delta = applyOutcomeOnce(puzzle, false);
    const finalPly = timeline.length - 1;
    setCurrentPly(finalPly);
    setViewPly(finalPly);
    setStatus('revealed');
    setHintLevel(0);
    setWrongShape(null);
    setWrongPreview(null);
    setIsAnalyzing(false);
    setAnalysisMoves([]);
    const lesson = buildPostPuzzleLesson(puzzle, timeline, lang);
    setFeedback({
      tone: 'info',
      title: lesson.headline,
      detail: lesson.explanation,
      ratingDelta: delta,
    });
  }, [applyOutcomeOnce, clearTimers, puzzle, timeline]);

  const retryPuzzle = useCallback(() => {
    if (!puzzle) return;
    clearTimers();
    setIsAnalyzing(false);
    setAnalysisBaseFen(null);
    setAnalysisMoves([]);
    setHintLevel(0);
    setWrongShape(null);
    setWrongPreview(null);
    setPendingPromotion(null);
    setCurrentPly(0);
    setViewPly(0);
    setStatus('setup');
    setFeedback({
      tone: 'info',
      title: 'Retrying puzzle…',
      detail: 'Watch the opponent’s setup move',
      ratingDelta: null,
    });

    scheduleTimer(() => {
      const afterSetup = timeline[1];
      if (!afterSetup) return;
      setCurrentPly(1);
      setViewPly(1);
      setStatus('solving');
      chessAudio.play('setup');
      setFeedback({
        tone: 'neutral',
        title: playerColor === 'white' ? 'Your turn — White to move' : 'Your turn — Black to move',
        detail: `Opponent played ${afterSetup.san ?? ''}`,
        ratingDelta: null,
      });
    }, 320);
  }, [clearTimers, playerColor, puzzle, scheduleTimer, timeline]);

  const toggleAnalyze = useCallback(() => {
    if (!puzzle || timeline.length === 0) return;
    if (isAnalyzing) {
      setIsAnalyzing(false);
      setAnalysisBaseFen(null);
      setAnalysisMoves([]);
      setPendingPromotion(null);
    } else {
      clearTimers();
      const baseFen = timeline[viewPly]?.fen ?? timeline[currentPly]?.fen ?? puzzle.fen;
      setIsAnalyzing(true);
      setAnalysisBaseFen(baseFen);
      setAnalysisMoves([]);
      setPendingPromotion(null);
      setHintLevel(0);
      setWrongShape(null);
      setWrongPreview(null);
    }
  }, [clearTimers, currentPly, isAnalyzing, puzzle, timeline, viewPly]);

  const undoAnalysisMove = useCallback(() => {
    setAnalysisMoves((prev) => prev.slice(0, -1));
  }, []);

  const resetAnalysis = useCallback(() => {
    setAnalysisMoves([]);
  }, []);

  const goToPly = useCallback(
    (target: number) => {
      if (timeline.length === 0) return;
      const maxAllowed =
        status === 'solved' || status === 'revealed' ? timeline.length - 1 : currentPly;
      const clamped = Math.max(0, Math.min(maxAllowed, target));
      setViewPly(clamped);
      if (isAnalyzing) {
        setAnalysisBaseFen(timeline[clamped].fen);
        setAnalysisMoves([]);
      }
    },
    [currentPly, isAnalyzing, status, timeline],
  );

  const flipBoard = useCallback(() => {
    setOrientation((o) => (o === 'white' ? 'black' : 'white'));
  }, []);

  const switchMode = useCallback(
    (nextMode: TrainingMode) => {
      setMode(nextMode);
      void loadNextPuzzle({ targetMode: nextMode });
    },
    [loadNextPuzzle],
  );

  const applyFilter = useCallback(
    (nextFilter: FilterOptions) => {
      setFilter(nextFilter);
      setMode('custom');
      void loadNextPuzzle({ targetMode: 'custom', targetFilter: nextFilter });
    },
    [loadNextPuzzle],
  );

  const practiceTheme = useCallback(
    (themeId: string) => {
      const nextFilter: FilterOptions = {
        themes: [themeId],
        minRating: manifest?.ratingMin ?? 600,
        maxRating: manifest?.ratingMax ?? 2700,
        unseenOnly: false,
      };
      setFilter(nextFilter);
      setMode('custom');
      void loadNextPuzzle({ targetMode: 'custom', targetFilter: nextFilter });
    },
    [loadNextPuzzle, manifest],
  );

  const practiceSpecificMistake = useCallback(
    (puzzleId: string, ratingHint: number) => {
      setMode('mistakes');
      void loadNextPuzzle({
        targetMode: 'mistakes',
        specificPuzzleId: puzzleId,
        specificRatingHint: ratingHint,
      });
    },
    [loadNextPuzzle],
  );

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      setProgress((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      if (
        patch.customPuzzleBaseUrl !== undefined &&
        patch.customPuzzleBaseUrl !== progressRef.current.settings.customPuzzleBaseUrl
      ) {
        void bootDataset(patch.customPuzzleBaseUrl);
      }
    },
    [bootDataset],
  );

  const replaceProgress = useCallback((imported: UserProgress) => {
    setProgress(imported);
    saveProgress(imported);
  }, []);

  const resetProgress = useCallback(() => {
    const fresh = createInitialProgress();
    fresh.settings = { ...progressRef.current.settings };
    setProgress(fresh);
    saveProgress(fresh);
    sessionSeenRef.current.clear();
  }, []);

  const clearMistakeQueue = useCallback(() => {
    setProgress((prev) => ({ ...prev, mistakeQueue: [] }));
  }, []);

  // Derive current board presentation state
  const boardState = useMemo(() => {
    const fallbackFen = '8/8/8/8/8/8/8/8 w - - 0 1';
    if (!puzzle || timeline.length === 0) {
      return {
        fen: fallbackFen,
        turnColor: 'white' as SideColor,
        dests: new Map<Key, Key[]>(),
        movableColor: undefined as SideColor | 'both' | undefined,
        lastMove: undefined as [Key, Key] | undefined,
        inCheck: false,
        shapes: [] as DrawShape[],
      };
    }

    if (isAnalyzing) {
      const latest = analysisMoves[analysisMoves.length - 1];
      const activeFen = latest?.fen ?? analysisBaseFen ?? timeline[viewPly]?.fen ?? puzzle.fen;
      const chess = new Chess(activeFen);
      const turnColor: SideColor = chess.turn() === 'w' ? 'white' : 'black';
      const lastNode = timeline[viewPly];
      const lastMove: [Key, Key] | undefined = latest
        ? [latest.from as Key, latest.to as Key]
        : lastNode?.from && lastNode?.to
          ? [lastNode.from as Key, lastNode.to as Key]
          : undefined;

      return {
        fen: activeFen,
        turnColor,
        dests: getLegalDests(chess),
        movableColor: 'both' as const,
        lastMove,
        inCheck: chess.inCheck(),
        shapes: [] as DrawShape[],
      };
    }

    if (wrongPreview) {
      const chess = new Chess(wrongPreview.fen);
      const turnColor: SideColor = chess.turn() === 'w' ? 'white' : 'black';
      return {
        fen: wrongPreview.fen,
        turnColor,
        dests: new Map<Key, Key[]>(),
        movableColor: undefined,
        lastMove: [wrongPreview.from as Key, wrongPreview.to as Key] as [Key, Key],
        inCheck: chess.inCheck(),
        shapes: wrongShape ?? [],
      };
    }

    const activeNode = timeline[viewPly] ?? timeline[currentPly] ?? timeline[0];
    const chess = new Chess(activeNode.fen);
    const turnColor: SideColor = chess.turn() === 'w' ? 'white' : 'black';
    const isAtLiveSolvingPly = status === 'solving' && viewPly === currentPly;

    const shapes: DrawShape[] = [];
    if (wrongShape) {
      shapes.push(...wrongShape);
    } else if (isAtLiveSolvingPly && hintLevel > 0) {
      const expected = puzzle.moves[currentPly];
      if (expected) {
        const { from, to } = parseUci(expected);
        if (hintLevel === 1) {
          shapes.push({ orig: from as Key, brush: 'green' });
        } else if (hintLevel === 2) {
          shapes.push({ orig: from as Key, dest: to as Key, brush: 'green' });
        }
      }
    }

    return {
      fen: activeNode.fen,
      turnColor,
      dests: isAtLiveSolvingPly ? getLegalDests(chess) : new Map<Key, Key[]>(),
      movableColor: isAtLiveSolvingPly ? playerColor : undefined,
      lastMove:
        activeNode.from && activeNode.to
          ? ([activeNode.from as Key, activeNode.to as Key] as [Key, Key])
          : undefined,
      inCheck: activeNode.isCheck,
      shapes,
    };
  }, [
    analysisBaseFen,
    analysisMoves,
    currentPly,
    hintLevel,
    isAnalyzing,
    playerColor,
    puzzle,
    status,
    timeline,
    viewPly,
    wrongPreview,
    wrongShape,
  ]);

  const maxReplayPly =
    status === 'solved' || status === 'revealed'
      ? Math.max(0, timeline.length - 1)
      : currentPly;

  return {
    progress,
    manifest,
    manifestError,
    isLoadingPuzzle,
    emptyPoolMessage,
    mode,
    filter,
    matchingCount,
    puzzle,
    timeline,
    currentPly,
    viewPly,
    maxReplayPly,
    status,
    orientation,
    playerColor,
    hintLevel,
    shakeKey,
    pendingPromotion,
    feedback,
    isAnalyzing,
    analysisMoves,
    boardState,
    // Actions
    handleBoardMove,
    handleSelectPromotion,
    handleCancelPromotion,
    requestHint,
    revealSolution,
    retryPuzzle,
    toggleAnalyze,
    undoAnalysisMove,
    resetAnalysis,
    goToPly,
    flipBoard,
    loadNextPuzzle,
    switchMode,
    applyFilter,
    practiceTheme,
    practiceSpecificMistake,
    updateSettings,
    replaceProgress,
    resetProgress,
    clearMistakeQueue,
    bootDataset,
  };
}
