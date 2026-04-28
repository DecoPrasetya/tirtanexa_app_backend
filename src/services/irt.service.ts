/**
 * IRT (Item Response Theory) Scoring Service
 *
 * Menggunakan Model 3PL (Three-Parameter Logistic) untuk menghitung
 * kemampuan (theta/θ) peserta berdasarkan pola jawabannya.
 *
 * Rumus 3PL:
 *   P(θ) = c + (1 - c) × [1 / (1 + e^(-a × (θ - b)))]
 *
 * Parameter:
 *   a = diskriminasi (seberapa baik soal membedakan kemampuan)
 *   b = kesulitan soal
 *   c = probabilitas tebakan (guessing)
 *   θ = kemampuan peserta (yang diestimasi)
 *
 * Estimasi menggunakan Newton-Raphson Maximum Likelihood Estimation (MLE)
 */

export interface ItemParams {
  id: string;
  paramA: number; // discrimination
  paramB: number; // difficulty
  paramC: number; // guessing
}

export interface IRTResponse {
  questionId: string;
  isCorrect: boolean;
}

export interface IRTResult {
  theta: number;       // estimated ability (-4 to 4)
  scaledScore: number; // scaled to 0-1000
  standardError: number;
  details: {
    totalQuestions: number;
    correctAnswers: number;
    rawPercentage: number;
    iterations: number;
  };
}

/**
 * Calculate probability of correct answer using 3PL model
 */
function probability3PL(theta: number, a: number, b: number, c: number): number {
  const expTerm = Math.exp(-a * (theta - b));
  return c + (1 - c) / (1 + expTerm);
}

/**
 * Estimate theta (ability) using Newton-Raphson MLE
 *
 * Iteratively finds theta that maximizes the likelihood
 * of the observed response pattern.
 */
export function calculateIRTScore(
  responses: IRTResponse[],
  items: ItemParams[]
): IRTResult {
  const MAX_ITER = 100;
  const TOL = 0.0001;
  const THETA_MIN = -4;
  const THETA_MAX = 4;

  // Count correct answers
  const correctCount = responses.filter(r => r.isCorrect).length;
  const totalCount = responses.length;
  const rawPercentage = totalCount > 0 ? (correctCount / totalCount) * 100 : 0;

  // Handle edge cases: all correct or all wrong
  if (correctCount === 0) {
    return {
      theta: THETA_MIN,
      scaledScore: 0,
      standardError: 1.0,
      details: {
        totalQuestions: totalCount,
        correctAnswers: 0,
        rawPercentage: 0,
        iterations: 0,
      },
    };
  }

  if (correctCount === totalCount) {
    return {
      theta: THETA_MAX,
      scaledScore: 1000,
      standardError: 1.0,
      details: {
        totalQuestions: totalCount,
        correctAnswers: correctCount,
        rawPercentage: 100,
        iterations: 0,
      },
    };
  }

  // Newton-Raphson iteration
  let theta = 0; // initial estimate
  let iterations = 0;

  for (let iter = 0; iter < MAX_ITER; iter++) {
    let firstDerivative = 0;  // l'(θ) — score function
    let secondDerivative = 0; // l''(θ) — information

    for (const resp of responses) {
      const item = items.find(i => i.id === resp.questionId);
      if (!item) continue;

      const { paramA: a, paramB: b, paramC: c } = item;
      const u = resp.isCorrect ? 1 : 0;

      // Calculate P(theta) and components
      const expTerm = Math.exp(-a * (theta - b));
      const pStar = 1 / (1 + expTerm);           // 2PL probability
      const qStar = 1 - pStar;                    // 1 - P*
      const P = c + (1 - c) * pStar;              // 3PL probability
      const Q = 1 - P;                             // 1 - P

      // Numerator weight for 3PL
      // w = a × (1-c) × P* × Q* / P
      const w = (a * (1 - c) * pStar * qStar) / P;

      // First derivative: Σ w × (u - P) / Q*... simplified:
      // l'(θ) = Σ [a(1-c)P*Q* / P] × (u - P)
      firstDerivative += w * (u - P);

      // Second derivative (Fisher information approximation):
      // l''(θ) ≈ -Σ w² × P × Q / (P*² × Q*²) ... simplified:
      // We use the expected information: I(θ) = Σ a²(1-c)²P*²Q* / P²
      const info = (a * a * (1 - c) * (1 - c) * pStar * pStar * qStar) / (P * P);
      secondDerivative += info;
    }

    // Newton-Raphson update: θ_new = θ_old + l'(θ) / I(θ)
    if (secondDerivative === 0) break;

    const delta = firstDerivative / secondDerivative;
    const newTheta = Math.max(THETA_MIN, Math.min(THETA_MAX, theta + delta));

    iterations = iter + 1;

    if (Math.abs(newTheta - theta) < TOL) {
      theta = newTheta;
      break;
    }

    theta = newTheta;
  }

  // Standard Error of measurement: SE = 1 / sqrt(I(θ))
  let totalInfo = 0;
  for (const resp of responses) {
    const item = items.find(i => i.id === resp.questionId);
    if (!item) continue;

    const { paramA: a, paramB: b, paramC: c } = item;
    const expTerm = Math.exp(-a * (theta - b));
    const pStar = 1 / (1 + expTerm);
    const P = c + (1 - c) * pStar;

    totalInfo += (a * a * (1 - c) * (1 - c) * pStar * pStar * (1 - pStar)) / (P * P);
  }
  const standardError = totalInfo > 0 ? 1 / Math.sqrt(totalInfo) : 1.0;

  // Scale theta (-4 to 4) to score (0 to 1000)
  const scaledScore = Math.round(((theta - THETA_MIN) / (THETA_MAX - THETA_MIN)) * 1000);
  const clampedScore = Math.max(0, Math.min(1000, scaledScore));

  return {
    theta: Math.round(theta * 1000) / 1000,
    scaledScore: clampedScore,
    standardError: Math.round(standardError * 1000) / 1000,
    details: {
      totalQuestions: totalCount,
      correctAnswers: correctCount,
      rawPercentage: Math.round(rawPercentage * 100) / 100,
      iterations,
    },
  };
}

/**
 * Get default IRT parameters based on difficulty level
 */
export function getDefaultIRTParams(difficulty: 'EASY' | 'MEDIUM' | 'HARD'): {
  paramA: number;
  paramB: number;
  paramC: number;
} {
  switch (difficulty) {
    case 'EASY':
      return { paramA: 1.0, paramB: -1.5, paramC: 0.2 };
    case 'MEDIUM':
      return { paramA: 1.2, paramB: 0.0, paramC: 0.2 };
    case 'HARD':
      return { paramA: 1.5, paramB: 1.5, paramC: 0.2 };
    default:
      return { paramA: 1.0, paramB: 0.0, paramC: 0.2 };
  }
}
