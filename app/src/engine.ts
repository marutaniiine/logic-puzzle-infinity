// Logic puzzle generator: syllogism / constraint satisfaction puzzles

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export interface Premise {
  text: string;
  type: 'all' | 'no' | 'some' | 'if-then' | 'order';
}

export interface Puzzle {
  id: string;
  difficulty: Difficulty;
  premises: Premise[];
  question: string;
  choices: string[];
  correctIdx: number;
  explanation: string[];
}

// ── Entity pools ──────────────────────────────────────────────────────────────
const ENTITIES_A = ['田中さん', '鈴木さん', '山田さん', '佐藤さん', '高橋さん', '中村さん', '小林さん', '加藤さん'];
const ENTITIES_B = ['アリス', 'ボブ', 'チャーリー', 'ダイアナ', 'エドワード', 'フィオナ', 'ジョージ'];
const THINGS    = ['りんご', 'ねこ', '本', 'コーヒー', '傘', '靴', '帽子', '眼鏡'];
const PROPS_A   = ['背が高い', '頭がいい', '足が速い', '親切', '几帳面', '大胆', '慎重'];
const PROPS_B   = ['走れる', '泳げる', '料理できる', '歌える', '絵が描ける', '楽器を弾ける'];

function pickN<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

function uid(): string {
  return Math.random().toString(36).slice(2, 8);
}

// ── Generators by difficulty ──────────────────────────────────────────────────

/** Lv1: Simple syllogism: All A are B, All B are C → All A are C */
function genLv1(): Puzzle {
  const [A, B, C] = pickN(THINGS, 3);
  // All A are B: A is B; All B are C: B has C
  const premises: Premise[] = [
    { text: `すべての${A}は${B}だ`, type: 'all' },
    { text: `すべての${B}は${C}だ`, type: 'all' },
  ];
  const correctAnswer = `すべての${A}は${C}だ`;
  const wrongChoices = [
    `すべての${C}は${A}だ`,
    `${A}は${B}ではない`,
    `一部の${A}は${C}だ`,
  ];
  const choices = [correctAnswer, ...wrongChoices].sort(() => Math.random() - 0.5);
  const correctIdx = choices.indexOf(correctAnswer);
  return {
    id: uid(),
    difficulty: 1,
    premises,
    question: `前提から確実にいえることは？`,
    choices,
    correctIdx,
    explanation: [
      `「すべての${A}は${B}」かつ「すべての${B}は${C}」なら、`,
      `${A}は必ず${B}に含まれ、${B}は必ず${C}に含まれるので、`,
      `「すべての${A}は${C}」が必然的に成立します。`,
      `これを三段論法（Barbara）といいます。`,
    ],
  };
}

/** Lv2: Modus Ponens + Modus Tollens */
function genLv2(): Puzzle {
  const people = pickN(ENTITIES_A, 2);
  const [P, Q] = pickN(PROPS_A, 2);
  const useMP = Math.random() < 0.5;
  if (useMP) {
    // If A then B; A is true → B is true (Modus Ponens)
    const person = people[0];
    const premises: Premise[] = [
      { text: `もし${person}が${P}なら、${person}は${Q}だ`, type: 'if-then' },
      { text: `${person}は${P}だ`, type: 'all' },
    ];
    const correct = `${person}は${Q}だ`;
    const wrongs = [`${person}は${Q}ではない`, `${person}は${P}ではない`, `${person}が${Q}なら${P}だ`];
    const choices = [correct, ...wrongs].sort(() => Math.random() - 0.5);
    return {
      id: uid(), difficulty: 2, premises,
      question: '結論として確実に正しいのは？',
      choices, correctIdx: choices.indexOf(correct),
      explanation: [
        `「P→Q」かつ「P」なら「Q」が成立します（前件肯定：Modus Ponens）。`,
        `${person}は${P}という前提が与えられているので、`,
        `「もし${P}なら${Q}」から${person}は${Q}といえます。`,
      ],
    };
  } else {
    // Modus Tollens: If A then B; B is false → A is false
    const person = people[0];
    const premises: Premise[] = [
      { text: `もし${person}が${P}なら、${person}は${Q}だ`, type: 'if-then' },
      { text: `${person}は${Q}ではない`, type: 'all' },
    ];
    const correct = `${person}は${P}ではない`;
    const wrongs = [`${person}は${P}だ`, `${person}は${Q}だ`, `${person}が${Q}なら${P}ではない`];
    const choices = [correct, ...wrongs].sort(() => Math.random() - 0.5);
    return {
      id: uid(), difficulty: 2, premises,
      question: '確実にいえることは？',
      choices, correctIdx: choices.indexOf(correct),
      explanation: [
        `「P→Q」かつ「¬Q（Qではない）」なら「¬P（Pではない）」が成立します（後件否定：Modus Tollens）。`,
        `${person}は${Q}ではないので、前件の${P}も否定されます。`,
      ],
    };
  }
}

/** Lv3: "No A is B" type (Celarent) + mixed */
function genLv3(): Puzzle {
  const [A, B, C] = pickN(THINGS, 3);
  // No A is B; All C is A → No C is B (Celarent)
  const premises: Premise[] = [
    { text: `${A}は一つも${B}ではない`, type: 'no' },
    { text: `すべての${C}は${A}だ`, type: 'all' },
  ];
  const correct = `${C}は一つも${B}ではない`;
  const wrongs = [
    `すべての${B}は${C}だ`,
    `一部の${C}は${B}だ`,
    `${A}と${C}は同じだ`,
  ];
  const choices = [correct, ...wrongs].sort(() => Math.random() - 0.5);
  return {
    id: uid(), difficulty: 3, premises,
    question: '前提から確実にいえることは？',
    choices, correctIdx: choices.indexOf(correct),
    explanation: [
      `「${A}は一つも${B}ではない」→ AとBに重なりはゼロ。`,
      `「すべての${C}は${A}」→ CはAの部分集合。`,
      `AとBに重なりがなく、CはAに含まれるので、CとBも重ならない。`,
      `「${C}は一つも${B}ではない」が成立します（Celarent）。`,
    ],
  };
}

/** Lv4: Order / ranking puzzle with 3-4 variables */
function genLv4(): Puzzle {
  const people = pickN(ENTITIES_B, 4);
  const [A, B, C, D] = people;
  // Generate consistent ordering, then ask a deducible fact
  // Order: A > B > C > D (fastest/tallest/etc)
  type PropInfo = { label: string; positive: string; negative: string; same: string };
  const propList: PropInfo[] = [
    { label: '身長の高い順', positive: '背が高い', negative: '背が低い', same: '身長が同じ' },
    { label: '足の速い順',   positive: '足が速い', negative: '足が遅い', same: '走る速さが同じ' },
    { label: 'テストの点数が高い順', positive: 'テストの点数が高い', negative: 'テストの点数が低い', same: 'テストの点数が同じ' },
    { label: '年齢が上の順', positive: '年上だ', negative: '年下だ', same: '年齢が同じ' },
  ];
  const propInfo = propList[Math.floor(Math.random() * propList.length)];
  const premises: Premise[] = [
    { text: `${A}は${B}より${propInfo.positive}`, type: 'order' },
    { text: `${B}は${C}より${propInfo.positive}`, type: 'order' },
    { text: `${C}は${D}より${propInfo.positive}`, type: 'order' },
  ];
  const correct = `${A}は${D}より${propInfo.positive}`;
  const wrongs = [
    `${D}は${A}より${propInfo.positive}`,
    `${B}は${D}より${propInfo.negative}`,
    `${A}と${D}は${propInfo.same}`,
  ];
  const choices = [correct, ...wrongs].sort(() => Math.random() - 0.5);
  return {
    id: uid(), difficulty: 4, premises,
    question: `${propInfo.label}で確実にいえることは？`,
    choices, correctIdx: choices.indexOf(correct),
    explanation: [
      `推移律により、A > B、B > C、C > D ならば A > D が成立します。`,
      `${A} > ${B} > ${C} > ${D} の順序なので、`,
      `${A}は${D}より確実に${propInfo.positive}といえます。`,
    ],
  };
}

/** Lv5: Complex multi-step with false dilemma / contradiction detection */
function genLv5(): Puzzle {
  const people = pickN(ENTITIES_A, 3);
  const [A, B, C] = people;
  const [P, Q] = pickN(PROPS_B, 2);
  // Puzzle: A or B can X; A cannot X → B can X; B and C: if B can X then C cannot
  const premises: Premise[] = [
    { text: `${A}と${B}のどちらか一方だけが${P}できる`, type: 'all' },
    { text: `${A}は${P}できない`, type: 'no' },
    { text: `もし${B}が${P}できるなら、${C}は${Q}できない`, type: 'if-then' },
  ];
  const correct = `${C}は${Q}できない`;
  const wrongs = [
    `${A}は${P}できる`,
    `${B}は${P}できない`,
    `${C}は${Q}できる`,
  ];
  const choices = [correct, ...wrongs].sort(() => Math.random() - 0.5);
  return {
    id: uid(), difficulty: 5, premises,
    question: '3つの前提から確実に導けることは？',
    choices, correctIdx: choices.indexOf(correct),
    explanation: [
      `①「${A}か${B}のどちらか一方のみ${P}できる」`,
      `②「${A}は${P}できない」→ ①と合わせて「${B}は${P}できる」が確定`,
      `③「${B}が${P}できる → ${C}は${Q}できない」`,
      `②の結果を③に適用（Modus Ponens）→「${C}は${Q}できない」が成立`,
    ],
  };
}

// ── Main generator ────────────────────────────────────────────────────────────
export function generatePuzzle(difficulty: Difficulty): Puzzle {
  switch (difficulty) {
    case 1: return genLv1();
    case 2: return genLv2();
    case 3: return genLv3();
    case 4: return genLv4();
    case 5: return genLv5();
  }
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  1: '入門',
  2: '初級',
  3: '中級',
  4: '上級',
  5: '超上級',
};

export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  1: '#22c55e',
  2: '#3b82f6',
  3: '#f59e0b',
  4: '#ef4444',
  5: '#a855f7',
};
