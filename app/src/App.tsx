import { useState, useCallback, useEffect } from 'react';
import { generatePuzzle, DIFFICULTY_LABELS, DIFFICULTY_COLORS } from './engine';
import type { Difficulty, Puzzle } from './engine';
import './App.css';

type Screen = 'menu' | 'playing' | 'solved' | 'wrong';
interface SessionStats { solved: number; wrong: number; streak: number; bestStreak: number; difficultyHistory: { diff: Difficulty; correct: boolean }[]; }

export default function App() {
  const [difficulty, setDifficulty] = useState<Difficulty>(1);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [screen, setScreen] = useState<Screen>('menu');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [stats, setStats] = useState<SessionStats>({ solved: 0, wrong: 0, streak: 0, bestStreak: 0, difficultyHistory: [] });
  const [autoDiffMode, setAutoDiffMode] = useState(false);

  const loadNewPuzzle = useCallback((diff: Difficulty) => {
    setPuzzle(generatePuzzle(diff));
    setSelectedIdx(null);
    setShowExplanation(false);
    setScreen('playing');
  }, []);

  const startGame = useCallback((diff: Difficulty, auto: boolean) => {
    setAutoDiffMode(auto);
    setDifficulty(diff);
    setStats({ solved: 0, wrong: 0, streak: 0, bestStreak: 0, difficultyHistory: [] });
    loadNewPuzzle(diff);
  }, [loadNewPuzzle]);

  const handleAnswer = useCallback((idx: number) => {
    if (!puzzle || selectedIdx !== null) return;
    setSelectedIdx(idx);
    const isCorrect = idx === puzzle.correctIdx;
    setStats(prev => {
      const newStreak = isCorrect ? prev.streak + 1 : 0;
      return { solved: prev.solved + (isCorrect ? 1 : 0), wrong: prev.wrong + (isCorrect ? 0 : 1), streak: newStreak, bestStreak: Math.max(prev.bestStreak, newStreak), difficultyHistory: [...prev.difficultyHistory, { diff: puzzle.difficulty, correct: isCorrect }] };
    });
    setScreen(isCorrect ? 'solved' : 'wrong');
  }, [puzzle, selectedIdx]);

  const handleNext = useCallback(() => {
    let nextDiff = difficulty;
    if (autoDiffMode) {
      const wasCorrect = screen === 'solved';
      const last2 = stats.difficultyHistory.slice(-2);
      if (last2.length === 2 && last2.every(h => h.correct) && wasCorrect && difficulty < 5) nextDiff = (difficulty + 1) as Difficulty;
      else if (!wasCorrect && difficulty > 1) nextDiff = (difficulty - 1) as Difficulty;
      setDifficulty(nextDiff);
    }
    loadNewPuzzle(nextDiff);
  }, [autoDiffMode, difficulty, stats.difficultyHistory, screen, loadNewPuzzle]);

  const goMenu = useCallback(() => { setPuzzle(null); setScreen('menu'); }, []);

  useEffect(() => {
    if (screen !== 'playing') return;
    const handler = (e: KeyboardEvent) => {
      const n = parseInt(e.key) - 1;
      if (n >= 0 && n < (puzzle?.choices.length ?? 0)) handleAnswer(n);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [screen, puzzle, handleAnswer]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <h1 className="header-title">&#8734; 論理パズル無限生成機</h1>
          <p className="header-sub">三段論法&#183;条件推論&#183;順序推論をアルゴリズムで無限生成</p>
        </div>
      </header>
      <main className="main">
        {screen === 'menu' && <MenuScreen difficulty={difficulty} onDiffChange={setDifficulty} onStart={startGame} />}
        {screen !== 'menu' && puzzle && (
          <PuzzleScreen puzzle={puzzle} selectedIdx={selectedIdx} showExplanation={showExplanation} stats={stats} difficulty={difficulty} autoDiffMode={autoDiffMode} onAnswer={handleAnswer} onNext={handleNext} onShowExplanation={() => setShowExplanation(true)} onMenu={goMenu} />
        )}
      </main>
    </div>
  );
}

function MenuScreen({ difficulty, onDiffChange, onStart }: { difficulty: Difficulty; onDiffChange: (d: Difficulty) => void; onStart: (d: Difficulty, auto: boolean) => void; }) {
  return (
    <div className="screen">
      <div className="menu-hero">
        <div className="menu-formula">
          <div className="formula-line">P1: A &#8594; B</div>
          <div className="formula-line">P2: B &#8594; C</div>
          <div className="formula-line formula-conclusion">&#8756; A &#8594; C &#10003;</div>
        </div>
        <p className="menu-desc">三段論法、仮言推論、順序推論をアルゴリズムで無限に生成。全問題はランダム生成です。</p>
      </div>
      <div className="difficulty-select">
        <div className="difficulty-label">難易度を選択</div>
        <div className="diff-btns">
          {([1, 2, 3, 4, 5] as Difficulty[]).map(d => (
            <button key={d} className={'diff-btn' + (difficulty === d ? ' active' : '')} style={{ borderColor: difficulty === d ? DIFFICULTY_COLORS[d] : undefined }} onClick={() => onDiffChange(d)}>
              <span className="diff-num" style={{ color: DIFFICULTY_COLORS[d] }}>Lv{d}</span>
              <span className="diff-name">{DIFFICULTY_LABELS[d]}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="menu-btns">
        <button className="start-btn" onClick={() => onStart(difficulty, false)}>このレベルで挑戦</button>
        <button className="start-btn adaptive" onClick={() => onStart(difficulty, true)}>&#127919; 適応難易度モード（自動調整）</button>
      </div>
      <div className="logic-facts">
        <h3>出題される推論の種類</h3>
        <div className="logic-fact-grid">
          {[
            { name: '三段論法', en: 'Syllogism', desc: 'A&#8594;B, B&#8594;C &#8756; A&#8594;C', lv: 'Lv1・3' },
            { name: '前件肯定', en: 'Modus Ponens', desc: 'P&#8594;Q, P &#8756; Q', lv: 'Lv2' },
            { name: '後件否定', en: 'Modus Tollens', desc: 'P&#8594;Q, &#172;Q &#8756; &#172;P', lv: 'Lv2' },
            { name: '推移律', en: 'Transitivity', desc: 'A&gt;B, B&gt;C &#8756; A&gt;C', lv: 'Lv4' },
            { name: '選言三段論法', en: 'Disjunctive', desc: 'A&#8744;B, &#172;A &#8756; B', lv: 'Lv5' },
          ].map(f => (
            <div key={f.name} className="logic-fact-card">
              <div className="lf-name">{f.name}</div>
              <div className="lf-en">{f.en}</div>
              <div className="lf-formula" dangerouslySetInnerHTML={{ __html: f.desc }} />
              <div className="lf-lv">{f.lv}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PuzzleScreen({ puzzle, selectedIdx, showExplanation, stats, difficulty, autoDiffMode, onAnswer, onNext, onShowExplanation, onMenu }: {
  puzzle: Puzzle; selectedIdx: number | null; showExplanation: boolean; stats: SessionStats; difficulty: Difficulty; autoDiffMode: boolean;
  onAnswer: (i: number) => void; onNext: () => void; onShowExplanation: () => void; onMenu: () => void;
}) {
  const answered = selectedIdx !== null;
  const correct = answered && selectedIdx === puzzle.correctIdx;
  return (
    <div className="screen puzzle-screen">
      <div className="stats-bar">
        <div className="stat-item green">&#10003; {stats.solved}</div>
        <div className="stat-item red">&#10007; {stats.wrong}</div>
        <div className="stat-item yellow">&#128293; {stats.streak}</div>
        <div className="stat-item" style={{ color: DIFFICULTY_COLORS[difficulty] }}>Lv{difficulty} {DIFFICULTY_LABELS[difficulty]}{autoDiffMode ? ' (適応)' : ''}</div>
      </div>
      <div className="puzzle-card">
        <div className="puzzle-header">
          <div className="puzzle-diff-badge" style={{ backgroundColor: DIFFICULTY_COLORS[puzzle.difficulty] }}>Lv{puzzle.difficulty} {DIFFICULTY_LABELS[puzzle.difficulty]}</div>
          <div className="puzzle-type-label">{puzzle.premises.some(p => p.type === 'order') ? '順序推論' : puzzle.premises.some(p => p.type === 'if-then') ? '仮言推論' : '三段論法'}</div>
        </div>
        <div className="premises-section">
          <div className="section-label">前提</div>
          {puzzle.premises.map((p, i) => (
            <div key={i} className="premise">
              <span className="premise-num">P{i + 1}</span>
              <span className="premise-text">{p.text}</span>
            </div>
          ))}
        </div>
        <div className="question-section">
          <div className="section-label">問い</div>
          <div className="question-text">{puzzle.question}</div>
        </div>
        <div className="choices-section">
          {puzzle.choices.map((choice, i) => {
            let state = 'default';
            if (answered) { if (i === puzzle.correctIdx) state = 'correct'; else if (i === selectedIdx && !correct) state = 'wrong'; else state = 'dimmed'; }
            return (
              <button key={i} className={'choice-btn ' + state} onClick={() => { if (!answered) onAnswer(i); }} disabled={answered}>
                <span className="choice-num">{i + 1}</span>
                <span className="choice-text">{choice}</span>
                {answered && i === puzzle.correctIdx && <span className="choice-mark">&#10003;</span>}
                {answered && i === selectedIdx && !correct && <span className="choice-mark wrong-mark">&#10007;</span>}
              </button>
            );
          })}
        </div>
      </div>
      {answered && (
        <div className={'result-banner ' + (correct ? 'correct' : 'wrong')}>
          {correct ? <span>&#127881; 正解！ <span className="streak-info">{stats.streak}連続正解</span></span> : <span>&#10060; 不正解</span>}
        </div>
      )}
      {answered && !showExplanation && <button className="show-explanation-btn" onClick={onShowExplanation}>&#128214; 解説を見る</button>}
      {showExplanation && (
        <div className="explanation-box">
          <div className="explanation-title">&#128214; 解説</div>
          {puzzle.explanation.map((line, i) => <p key={i} className="explanation-line">{line}</p>)}
        </div>
      )}
      {answered && (
        <div className="nav-btns">
          <button className="nav-btn next-btn-primary" onClick={onNext}>次の問題 &#8594;</button>
          <button className="nav-btn menu-btn" onClick={onMenu}>メニューへ</button>
        </div>
      )}
    </div>
  );
}
