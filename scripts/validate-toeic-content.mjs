import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const ETS_THEMES = [
  'corporate-dev',
  'dining-out',
  'entertainment',
  'finance-budgeting',
  'general-business',
  'health',
  'housing-property',
  'manufacturing',
  'offices',
  'personnel',
  'purchasing',
  'technical-areas',
  'travel',
];

export const GRAMMAR_TAGS = [
  'word-form',
  'tense',
  'agreement',
  'passive',
  'preposition',
  'connector',
  'gerund-infinitive',
  'pronoun',
  'relative-clause',
  'adjective-ed-ing',
  'collocation',
  'inversion-subjunctive',
];

const ETS_THEME_SET = new Set(ETS_THEMES);
const GRAMMAR_TAG_SET = new Set(GRAMMAR_TAGS);
const LETTERS = ['A', 'B', 'C', 'D'];

function readJsonFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Extract groups and standalone questions from a TOEIC JSON payload.
 * Supports:
 * - Array of ToeicPassageGroup (items with `.questions`)
 * - Array of ToeicQuestion (items with `.choices` & `.part`)
 * - Object with `{ groups?: [], questions?: [] }`
 */
function extractItems(data, fileName, errors) {
  const groups = [];
  const questions = [];

  const handleEntry = (entry, idx) => {
    if (!entry || typeof entry !== 'object') {
      errors.push(`[${fileName}] Entry #${idx} is not an object.`);
      return;
    }
    if (Array.isArray(entry.questions)) {
      groups.push(entry);
      for (const q of entry.questions) {
        questions.push({ question: q, group: entry });
      }
    } else if (Array.isArray(entry.choices) && typeof entry.part === 'number') {
      questions.push({ question: entry, group: null });
    } else {
      errors.push(`[${fileName}] Entry #${idx} is neither a PassageGroup nor a Question.`);
    }
  };

  if (Array.isArray(data)) {
    data.forEach((entry, idx) => handleEntry(entry, idx));
  } else if (data && typeof data === 'object') {
    if (Array.isArray(data.groups)) {
      data.groups.forEach((g, idx) => handleEntry(g, idx));
    }
    if (Array.isArray(data.questions)) {
      data.questions.forEach((q, idx) => handleEntry(q, idx));
    }
    if (!Array.isArray(data.groups) && !Array.isArray(data.questions)) {
      errors.push(`[${fileName}] Object root must contain 'groups' and/or 'questions' array.`);
    }
  } else {
    errors.push(`[${fileName}] Root JSON value must be an array or object.`);
  }

  return { groups, questions };
}

function checkDistribution(label, counts, numChoices, errors, warnings) {
  const total = counts.slice(0, numChoices).reduce((a, b) => a + b, 0);
  if (total < 20) return;

  // For 4-choice questions (A..D): strict 20%-30% per SKILL.md rule 3.
  // For 3-choice Part 2 (A..C): 100%/3 = 33.3%, so 20%-30% is mathematically impossible (sum <= 90%).
  // Enforce balanced bounds [25%, 42%] around 33.3% for 3-choice batches.
  const minPct = numChoices === 4 ? 20 : 25;
  const maxPct = numChoices === 4 ? 30 : 42;

  for (let i = 0; i < numChoices; i++) {
    const pct = (counts[i] / total) * 100;
    if (pct < minPct || pct > maxPct) {
      errors.push(
        `[Distribution] ${label} (${total} Q): choice ${LETTERS[i]} is ${counts[i]}/${total} (${pct.toFixed(1)}%), outside [${minPct}%, ${maxPct}%].`
      );
    }
  }

  if (numChoices === 3) {
    warnings.push(
      `[Distribution] ${label} (${total} Q, 3 choices): checked balanced [25%, 42%] around 33.3% because 3×30% = 90% < 100%. Actual: ${counts
        .slice(0, 3)
        .map((c, i) => `${LETTERS[i]}=${c} (${((c / total) * 100).toFixed(1)}%)`)
        .join(', ')}.`
    );
  }
}

export function validateToeicContent(dataDir = path.resolve(process.cwd(), 'public/data/toeic')) {
  const errors = [];
  const warnings = [];
  const stats = {
    filesChecked: [],
    totalQuestions: 0,
    exam1Counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 },
    exam1GroupCounts: { 3: 0, 4: 0, 6: 0 },
    p7SingleQuestions: 0,
    p7MultiQuestions: 0,
    pathThemesCovered: 0,
    pathNodesCount: 0,
  };

  if (!fs.existsSync(dataDir)) {
    return {
      ok: false,
      errors: [`Data directory not found: ${dataDir}`],
      warnings,
      stats,
    };
  }

  const allJsonFiles = fs
    .readdirSync(dataDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  if (allJsonFiles.length === 0) {
    return {
      ok: false,
      errors: [`No JSON files found in ${dataDir}`],
      warnings,
      stats,
    };
  }

  const seenQuestionIds = new Set();
  const questionById = new Map();
  let pathUnitsData = null;

  const exam1Questions = [];
  const exam1Groups = [];

  for (const fileName of allJsonFiles) {
    const filePath = path.join(dataDir, fileName);
    stats.filesChecked.push(fileName);

    let data;
    try {
      data = readJsonFile(filePath);
    } catch (err) {
      errors.push(`[${fileName}] Invalid JSON: ${err.message}`);
      continue;
    }

    if (fileName === 'path-units.json') {
      pathUnitsData = data;
      // If path-units.json embeds any standalone question definitions (e.g., extra drills), validate them too
      if (Array.isArray(data)) {
        for (const unit of data) {
          if (unit && Array.isArray(unit.nodes)) {
            for (const node of unit.nodes) {
              if (node && Array.isArray(node.questions)) {
                for (const q of node.questions) {
                  validateSingleQuestion(q, fileName, null, seenQuestionIds, questionById, errors);
                }
              }
            }
          }
        }
      }
      continue;
    }

    const { groups, questions } = extractItems(data, fileName, errors);

    if (fileName === 'exam-1-listening.json' || fileName === 'exam-1-reading.json') {
      exam1Groups.push(...groups);
      for (const item of questions) {
        exam1Questions.push(item);
      }
    }

    // Track per-file answer distributions (split by 4-choice vs 3-choice)
    const fileDist4 = [0, 0, 0, 0];
    const fileDist3 = [0, 0, 0];

    for (const { question, group } of questions) {
      const ok = validateSingleQuestion(question, fileName, group, seenQuestionIds, questionById, errors);
      if (ok) {
        if (question.choices.length === 4) fileDist4[question.correctIndex]++;
        else if (question.choices.length === 3) fileDist3[question.correctIndex]++;
      }
    }

    checkDistribution(`${fileName} (4-choice)`, fileDist4, 4, errors, warnings);
    checkDistribution(`${fileName} (3-choice P2)`, fileDist3, 3, errors, warnings);
  }

  stats.totalQuestions = questionById.size;

  // Per-part answer distribution for any part >= 20 questions across Exam 1
  const distByPart = new Map();
  for (const { question, group } of exam1Questions) {
    const p = question.part;
    if (p >= 1 && p <= 7) {
      stats.exam1Counts[p]++;
    }

    if (p === 7) {
      const docCount = group && Array.isArray(group.documents) ? group.documents.length : 1;
      if (docCount >= 2) stats.p7MultiQuestions++;
      else stats.p7SingleQuestions++;
    }

    if (!distByPart.has(p)) {
      distByPart.set(p, { counts: [0, 0, 0, 0], numChoices: p === 2 ? 3 : 4 });
    }
    const bucket = distByPart.get(p);
    if (Number.isInteger(question.correctIndex) && question.correctIndex >= 0 && question.correctIndex < bucket.numChoices) {
      bucket.counts[question.correctIndex]++;
    }
  }

  // Group counts for Exam 1 P3, P4, P6
  const p3Groups = exam1Groups.filter((g) => g.part === 3);
  const p4Groups = exam1Groups.filter((g) => g.part === 4);
  const p6Groups = exam1Groups.filter((g) => g.part === 6);
  stats.exam1GroupCounts[3] = p3Groups.length;
  stats.exam1GroupCounts[4] = p4Groups.length;
  stats.exam1GroupCounts[6] = p6Groups.length;

  for (const [part, { counts, numChoices }] of [...distByPart.entries()].sort((a, b) => a[0] - b[0])) {
    checkDistribution(`Exam 1 Part ${part}`, counts, numChoices, errors, warnings);
  }

  // Exact Exam 1 counts verification
  const expectedExam1 = { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 };
  for (const [partStr, expected] of Object.entries(expectedExam1)) {
    const part = Number(partStr);
    const actual = stats.exam1Counts[part];
    if (actual !== expected) {
      errors.push(`[Exam 1 Count] Part ${part}: expected ${expected} questions, got ${actual}.`);
    }
  }

  const exam1Total = Object.values(stats.exam1Counts).reduce((a, b) => a + b, 0);
  if (exam1Total !== 200) {
    errors.push(`[Exam 1 Count] Total: expected 200 questions, got ${exam1Total}.`);
  }

  if (p3Groups.length !== 13) {
    errors.push(`[Exam 1 Groups] Part 3: expected 13 groups (×3 Q), got ${p3Groups.length}.`);
  }
  for (const g of p3Groups) {
    if (!Array.isArray(g.questions) || g.questions.length !== 3) {
      errors.push(`[Exam 1 Groups] Part 3 group "${g.groupId}" expected 3 questions, got ${g.questions?.length ?? 0}.`);
    }
  }

  if (p4Groups.length !== 10) {
    errors.push(`[Exam 1 Groups] Part 4: expected 10 groups (×3 Q), got ${p4Groups.length}.`);
  }
  for (const g of p4Groups) {
    if (!Array.isArray(g.questions) || g.questions.length !== 3) {
      errors.push(`[Exam 1 Groups] Part 4 group "${g.groupId}" expected 3 questions, got ${g.questions?.length ?? 0}.`);
    }
  }

  if (p6Groups.length !== 4) {
    errors.push(`[Exam 1 Groups] Part 6: expected 4 groups (×4 Q), got ${p6Groups.length}.`);
  }
  for (const g of p6Groups) {
    if (!Array.isArray(g.questions) || g.questions.length !== 4) {
      errors.push(`[Exam 1 Groups] Part 6 group "${g.groupId}" expected 4 questions, got ${g.questions?.length ?? 0}.`);
    }
  }

  if (stats.p7SingleQuestions !== 29) {
    errors.push(`[Exam 1 P7] Single-passage questions: expected 29, got ${stats.p7SingleQuestions}.`);
  }
  if (stats.p7MultiQuestions !== 25) {
    errors.push(`[Exam 1 P7] Double/triple-passage questions: expected 25, got ${stats.p7MultiQuestions}.`);
  }

  // Rule 7: path-units.json validation
  if (!pathUnitsData) {
    errors.push('[path-units.json] File is missing.');
  } else {
    const units = Array.isArray(pathUnitsData) ? pathUnitsData : pathUnitsData.units;
    if (!Array.isArray(units)) {
      errors.push('[path-units.json] Expected an array of PathUnit objects.');
    } else {
      const coveredThemes = new Set();
      const seenNodeIds = new Set();

      for (const unit of units) {
        if (!unit || typeof unit !== 'object') {
          errors.push('[path-units.json] Found non-object unit.');
          continue;
        }
        if (!ETS_THEME_SET.has(unit.theme)) {
          errors.push(`[path-units.json] Unknown theme "${unit.theme}".`);
        } else {
          coveredThemes.add(unit.theme);
        }

        if (!Array.isArray(unit.nodes) || unit.nodes.length === 0) {
          errors.push(`[path-units.json] Unit "${unit.theme}" has no nodes.`);
          continue;
        }

        for (const node of unit.nodes) {
          stats.pathNodesCount++;
          if (!node || typeof node.id !== 'string' || !node.id.trim()) {
            errors.push(`[path-units.json] Unit "${unit.theme}" has a node with invalid id.`);
            continue;
          }
          if (seenNodeIds.has(node.id)) {
            errors.push(`[path-units.json] Duplicate node id "${node.id}".`);
          }
          seenNodeIds.add(node.id);

          if (!Array.isArray(node.questionIds) || node.questionIds.length === 0) {
            errors.push(`[path-units.json] Node "${node.id}" must have a non-empty questionIds array.`);
            continue;
          }

          for (const qId of node.questionIds) {
            if (!questionById.has(qId)) {
              errors.push(`[path-units.json] Node "${node.id}" references missing question id "${qId}".`);
            }
          }
        }
      }

      stats.pathThemesCovered = coveredThemes.size;
      for (const theme of ETS_THEMES) {
        if (!coveredThemes.has(theme)) {
          errors.push(`[path-units.json] Missing ETS theme "${theme}".`);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats,
  };
}

function validateSingleQuestion(q, fileName, group, seenIds, questionById, errors) {
  if (!q || typeof q !== 'object') {
    errors.push(`[${fileName}] Question entry is not an object.`);
    return false;
  }

  if (typeof q.id !== 'string' || !q.id.trim()) {
    errors.push(`[${fileName}] Question missing valid string 'id'.`);
    return false;
  }

  if (seenIds.has(q.id)) {
    errors.push(`[${fileName}] Duplicate question id "${q.id}".`);
    return false;
  }
  seenIds.add(q.id);
  questionById.set(q.id, q);

  let valid = true;

  if (!Number.isInteger(q.part) || q.part < 1 || q.part > 7) {
    errors.push(`[${fileName}] Question "${q.id}": invalid part "${q.part}".`);
    valid = false;
  }

  if (!ETS_THEME_SET.has(q.theme)) {
    errors.push(`[${fileName}] Question "${q.id}": invalid theme "${q.theme}".`);
    valid = false;
  }

  if (!Array.isArray(q.choices)) {
    errors.push(`[${fileName}] Question "${q.id}": missing 'choices' array.`);
    return false;
  }

  const expectedChoices = q.part === 2 ? 3 : 4;
  if (q.choices.length !== expectedChoices) {
    errors.push(
      `[${fileName}] Question "${q.id}" (Part ${q.part}): expected ${expectedChoices} choices, got ${q.choices.length}.`
    );
    valid = false;
  }

  for (let i = 0; i < q.choices.length; i++) {
    if (typeof q.choices[i] !== 'string' || !q.choices[i].trim()) {
      errors.push(`[${fileName}] Question "${q.id}": choice ${LETTERS[i] ?? i} is empty.`);
      valid = false;
    }
  }

  if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= q.choices.length) {
    errors.push(
      `[${fileName}] Question "${q.id}": invalid correctIndex "${q.correctIndex}" for ${q.choices.length} choices.`
    );
    valid = false;
  }

  // Rule 4: grammarTag mandatory on Part 5 & Part 6
  if (q.part === 5 || q.part === 6) {
    if (!q.grammarTag || !GRAMMAR_TAG_SET.has(q.grammarTag)) {
      errors.push(
        `[${fileName}] Question "${q.id}" (Part ${q.part}): missing or invalid grammarTag "${q.grammarTag}".`
      );
      valid = false;
    }
  } else if (q.grammarTag && !GRAMMAR_TAG_SET.has(q.grammarTag)) {
    errors.push(`[${fileName}] Question "${q.id}": invalid grammarTag "${q.grammarTag}".`);
    valid = false;
  }

  // Rule 6: non-empty explanationFr
  if (typeof q.explanationFr !== 'string' || !q.explanationFr.trim()) {
    errors.push(`[${fileName}] Question "${q.id}": missing or empty explanationFr.`);
    valid = false;
  }

  // Sanity: Part 1 should reference a visual (on question or group)
  if (q.part === 1 && !q.visualId && !(group && group.visualId)) {
    // Warning only in case handled differently
  }

  return valid;
}

// Run as CLI if executed directly
const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const customDir = process.argv[2] ? path.resolve(process.cwd(), process.argv[2]) : undefined;
  const result = validateToeicContent(customDir);

  console.log('=== TOEIC Content QA Validator ===');
  console.log(`Files checked: ${result.stats.filesChecked.join(', ') || '(none)'}`);
  console.log(`Unique questions: ${result.stats.totalQuestions}`);
  console.log(
    `Exam 1 counts: P1=${result.stats.exam1Counts[1]}, P2=${result.stats.exam1Counts[2]}, P3=${result.stats.exam1Counts[3]} (${result.stats.exam1GroupCounts[3]} groups), P4=${result.stats.exam1Counts[4]} (${result.stats.exam1GroupCounts[4]} groups), P5=${result.stats.exam1Counts[5]}, P6=${result.stats.exam1Counts[6]} (${result.stats.exam1GroupCounts[6]} groups), P7=${result.stats.exam1Counts[7]} (${result.stats.p7SingleQuestions} single + ${result.stats.p7MultiQuestions} multi)`
  );
  console.log(
    `Path units: ${result.stats.pathThemesCovered}/13 themes, ${result.stats.pathNodesCount} nodes`
  );

  if (result.warnings.length > 0) {
    console.log('\nWarnings:');
    for (const w of result.warnings) console.log(`  ⚠ ${w}`);
  }

  if (!result.ok) {
    console.error(`\nFAILED with ${result.errors.length} error(s):`);
    for (const e of result.errors) console.error(`  ✗ ${e}`);
    process.exit(1);
  }

  console.log('\nPASS: All TOEIC content QA rules satisfied.');
}
