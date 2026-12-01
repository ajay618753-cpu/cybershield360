export interface PasswordEvaluation {
  length: number;
  strengthLabel: 'Very Weak' | 'Weak' | 'Moderate' | 'Strong' | 'Very Strong';
  score: number; // 0-100
  estimatedEntropyBits: number;
  crackResistance: string;
  hasLower: boolean;
  hasUpper: boolean;
  hasDigit: boolean;
  hasSymbol: boolean;
  isCommonPassword: boolean;
  patternsDetected: string[];
  suggestions: string[];
}

const COMMON_PASSWORDS = new Set([
  '123456',
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'password123',
  'qwerty',
  'qwerty123',
  'qwertyuiop',
  'abc123',
  '111111',
  '000000',
  'admin',
  'admin123',
  'letmein',
  'welcome',
  'monkey',
  'dragon',
  'iloveyou',
  'football',
  'baseball',
  'sunshine',
  'princess',
  'passw0rd',
  'p@ssword',
  'p@ssw0rd',
  'cybershield',
  'changeme',
  'trustno1',
  'master',
  'shadow',
]);

const COMMON_BASE_WORDS = [
  'password',
  'admin123',
  'welcome',
  'letmein',
  'qwerty',
  'asdfgh',
  'zxcvbn',
  'dragon',
  'monkey',
  'football',
  'baseball',
  'sunshine',
  'princess',
  'iloveyou',
  'shadow',
  'master',
  'changeme',
  'trustno1',
];

const SEQUENCES = [
  '01234567890',
  '09876543210',
  'abcdefghijklmnopqrstuvwxyz',
  'zyxwvutsrqponmlkjihgfedcba',
  'qwertyuiop',
  'poiuytrewq',
  'asdfghjkl',
  'lkjhgfdsa',
  'zxcvbnm',
  'mnbvcxz',
];

function normalizeLeetspeak(input: string): string {
  return input
    .toLowerCase()
    .replace(/@/g, 'a')
    .replace(/4/g, 'a')
    .replace(/3/g, 'e')
    .replace(/1/g, 'i')
    .replace(/!/g, 'i')
    .replace(/0/g, 'o')
    .replace(/\$/g, 's')
    .replace(/5/g, 's')
    .replace(/7/g, 't');
}

function findSequentialRuns(lower: string): string[] {
  const found: string[] = [];
  let i = 0;
  while (i < lower.length) {
    let bestMatch = '';
    // Require 4+ consecutive characters to avoid false positives on normal English words (e.g., "street", "student", "defend")
    for (let len = Math.min(lower.length - i, 16); len >= 4; len--) {
      const sub = lower.slice(i, i + len);
      if (SEQUENCES.some((seq) => seq.includes(sub))) {
        bestMatch = sub;
        break;
      }
    }
    if (bestMatch) {
      found.push(bestMatch);
      i += bestMatch.length;
    } else {
      i += 1;
    }
  }
  return found;
}

export function evaluatePasswordLocally(password: string): PasswordEvaluation {
  const length = password.length;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  if (length === 0) {
    return {
      length: 0,
      strengthLabel: 'Very Weak',
      score: 0,
      estimatedEntropyBits: 0,
      crackResistance: 'Not evaluated',
      hasLower: false,
      hasUpper: false,
      hasDigit: false,
      hasSymbol: false,
      isCommonPassword: false,
      patternsDetected: [],
      suggestions: ['Enter a password or passphrase to evaluate it locally in memory.'],
    };
  }

  const lower = password.toLowerCase();
  const leet = normalizeLeetspeak(password);
  const isCommonPassword = COMMON_PASSWORDS.has(lower) || COMMON_PASSWORDS.has(leet);
  const patternsDetected: string[] = [];

  if (isCommonPassword) {
    patternsDetected.push('Matches a widely known breached/common password.');
  }

  // Detect sequential runs of 4+ chars (1234567890, abcd, qwerty, etc.)
  const seqRuns = findSequentialRuns(lower);
  const seqCoveredChars = seqRuns.reduce((sum, r) => sum + r.length, 0);
  if (seqRuns.length > 0) {
    patternsDetected.push(
      `Contains predictable sequential/keyboard run (${seqRuns.map((r) => `"${r}"`).join(', ')}).`
    );
  }

  // Detect repeated character runs (aaa, 1111) and repeated multi-char chunks (abcabc, 121212)
  const repeatedMatches = password.match(/(.)\1{2,}/g) || [];
  const repeatedChars = repeatedMatches.reduce((sum, m) => sum + (m.length - 1), 0);
  if (repeatedMatches.length > 0) {
    patternsDetected.push('Contains 3 or more repeated identical characters.');
  }
  if (/(.{3,})\1+/.test(lower) || /(.{2})\1{2,}/.test(lower)) {
    patternsDetected.push('Contains repeating character chunks.');
  }

  // Detect common dictionary base words (including leetspeak for words >= 6 chars)
  const matchedWord = COMMON_BASE_WORDS.find(
    (w) => lower.includes(w) || (w.length >= 6 && leet.includes(w))
  );
  if (matchedWord && !isCommonPassword) {
    patternsDetected.push(`Contains predictable common word ("${matchedWord}").`);
  }

  // Detect classic human patterns: single word + trailing digits (e.g. bhusan1234567890, bhusan6746@)
  const isWordPlusDigits = /^[a-zA-Z]{3,14}\d{2,12}[!?@#$%&*_.-]*$/.test(password);
  const hasTrailingOrMidSymbol = hasSymbol;
  if (isWordPlusDigits) {
    patternsDetected.push(
      seqRuns.length > 0
        ? 'Follows a predictable "name/word + sequential numbers" pattern easily targeted by rule-based crackers.'
        : 'Uses a single word/name + trailing numbers; avoid using personal names or dictionary words as the base.'
    );
  }

  // Detect realistic 4-digit years (1950-2039)
  const hasYearPattern = /(?:19[5-9]\d|20[0-3]\d)/.test(password);
  if (hasYearPattern && length < 16) {
    patternsDetected.push('Contains a predictable 4-digit year pattern.');
  }

  // Calculate EFFECTIVE unpredictable length instead of naive raw length
  const uniqueChars = new Set(password).size;
  let predictableCharSavings = 0;
  for (const run of seqRuns) {
    predictableCharSavings += Math.max(0, run.length - 1);
  }
  predictableCharSavings += repeatedChars;

  if (matchedWord) {
    predictableCharSavings += Math.max(0, matchedWord.length - 2);
  } else if (isWordPlusDigits) {
    const letterPrefix = password.match(/^[a-zA-Z]+/)?.[0] || '';
    predictableCharSavings += Math.floor(letterPrefix.length * 0.35);
  }

  const effectiveLength = Math.max(1, length - predictableCharSavings);

  let poolSize = 0;
  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasDigit) poolSize += 10;
  if (hasSymbol) poolSize += 33;

  let effectiveEntropy = Math.round(effectiveLength * Math.log2(Math.max(poolSize, 2)));

  if (isCommonPassword) {
    effectiveEntropy = Math.min(effectiveEntropy, 10);
  } else if (seqCoveredChars / length >= 0.5) {
    effectiveEntropy = Math.min(effectiveEntropy, 26);
  } else if (isWordPlusDigits) {
    if (seqRuns.length > 0) {
      effectiveEntropy = Math.min(effectiveEntropy, 30);
    } else if (hasUpper && hasTrailingOrMidSymbol && length >= 12) {
      effectiveEntropy = Math.min(effectiveEntropy, 56);
    } else if ((hasUpper || hasTrailingOrMidSymbol) && length >= 10) {
      effectiveEntropy = Math.min(effectiveEntropy, 42);
    } else {
      effectiveEntropy = Math.min(effectiveEntropy, 30);
    }
  }

  // Only cap entropy for extremely low character variety (e.g. "abababab", "11112222")
  if (uniqueChars <= 4 && length >= 6) {
    effectiveEntropy = Math.min(effectiveEntropy, 24);
  }

  // Convert effective entropy to 0-100 score (78 bits effective ~= 100)
  let score = Math.min(100, Math.round((effectiveEntropy / 78) * 100));

  // Hard realism caps for truly weak patterns
  if (length < 8) score = Math.min(score, 24);
  if (isCommonPassword) score = Math.min(score, 12);
  if (seqCoveredChars / length >= 0.5) score = Math.min(score, 26);
  if (isWordPlusDigits) {
    if (seqRuns.length > 0 && !hasUpper && !hasSymbol) score = Math.min(score, 28);
    else if (seqRuns.length > 0) score = Math.min(score, 38);
    else if (!hasUpper && !hasSymbol) score = Math.min(score, 38);
    else if (hasUpper && hasSymbol && length >= 12) score = Math.min(score, 72);
    else score = Math.min(score, 58);
  }
  if (matchedWord && matchedWord.length / length >= 0.5) {
    score = Math.min(score, 36);
  }

  score = Math.max(0, Math.min(100, score));

  const strengthLabel: PasswordEvaluation['strengthLabel'] =
    score >= 85
      ? 'Very Strong'
      : score >= 65
        ? 'Strong'
        : score >= 45
          ? 'Moderate'
          : score >= 25
            ? 'Weak'
            : 'Very Weak';

  const crackResistance =
    score >= 85
      ? 'High resistance (years to centuries against offline brute force)'
      : score >= 65
        ? 'Good resistance (months to years against typical attacks)'
        : score >= 45
          ? 'Moderate resistance (days to weeks against targeted guessing)'
          : score >= 25
            ? 'Low resistance (seconds to hours via dictionary/rule attacks)'
            : 'Very low resistance (cracked almost instantly in offline attacks)';

  const suggestions: string[] = [];
  if (seqRuns.length > 0) {
    suggestions.push('Remove sequential number or keyboard runs (such as 1234567890 or qwerty); they add virtually zero security.');
  }
  if (isWordPlusDigits || (matchedWord && matchedWord.length / length >= 0.5)) {
    suggestions.push('Avoid combining a single name or dictionary word with trailing numbers. Use 4+ unrelated random words or a password manager.');
  }
  if (length < 14) {
    suggestions.push('Aim for at least 14–16+ unpredictable characters (length without predictable patterns matters most).');
  }
  if (!hasUpper || !hasLower) {
    suggestions.push('Mix uppercase and lowercase letters across the password, not only on the first letter.');
  }
  if (!hasSymbol) {
    suggestions.push('Include unexpected separators or symbols between words/segments.');
  }
  if (suggestions.length === 0) {
    suggestions.push('Strong effective unpredictability. Ensure this password is unique to a single account and protected with MFA.');
  }

  return {
    length,
    strengthLabel,
    score,
    estimatedEntropyBits: Math.max(0, effectiveEntropy),
    crackResistance,
    hasLower,
    hasUpper,
    hasDigit,
    hasSymbol,
    isCommonPassword,
    patternsDetected,
    suggestions,
  };
}
