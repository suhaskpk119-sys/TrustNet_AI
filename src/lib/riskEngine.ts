import { NO_MATCH_MESSAGE, RISK_BANDS } from './types';
import type { IncidentMatch, RiskCategory, RiskFactor, RiskResult } from './types';

export function riskCategoryFor(score: number): RiskCategory {
  for (const band of RISK_BANDS) {
    if (score >= band.min && score <= band.max) return band.category;
  }
  return 'VERY HIGH';
}

export function riskColorFor(category: RiskCategory): string {
  return RISK_BANDS.find((b) => b.category === category)?.color ?? '#34d399';
}

const RECENT_WINDOW_MS = 90 * 24 * 60 * 60 * 1000;

interface ScoreInput {
  matchingIncidentCount: number;
  matchingIncidents: IncidentMatch[];
  verificationStatus: string;
  userEnteredSource: boolean;
}

export function scoreIdentifierMatches({
  matchingIncidentCount,
  matchingIncidents,
  verificationStatus,
  userEnteredSource,
}: ScoreInput): { score: number; factors: RiskFactor[] } {
  const factors: RiskFactor[] = [];
  if (matchingIncidentCount === 0) {
    return {
      score: 0,
      factors: [
        {
          label: 'No historical reports',
          detail: NO_MATCH_MESSAGE,
          weight: 0,
        },
      ],
    };
  }

  let score = 0;

  const reportWeight = Math.min(35, 15 + (matchingIncidentCount - 1) * 10);
  score += reportWeight;
  factors.push({
    label: 'Historical reports',
    detail: `This identifier appears in ${matchingIncidentCount} previously registered incident${matchingIncidentCount > 1 ? 's' : ''} in the shared intelligence database.`,
    weight: reportWeight,
  });

  const distinctIncidents = new Set(matchingIncidents.map((m) => m.id)).size;
  if (distinctIncidents > 1) {
    const repeatWeight = Math.min(15, (distinctIncidents - 1) * 5);
    score += repeatWeight;
    factors.push({
      label: 'Repeated across incidents',
      detail: `The identifier was linked to ${distinctIncidents} distinct incidents, which raises the pattern weight.`,
      weight: repeatWeight,
    });
  }

  const verified = verificationStatus === 'verified_fraud';
  const sourceWeight = verified ? 20 : userEnteredSource ? 12 : 6;
  score += sourceWeight;
  factors.push({
    label: 'Source reliability',
    detail: verified
      ? 'Records linked to this identifier carry a verified status, which increases the weight given to them.'
      : userEnteredSource
        ? 'Records were user-reported. User reports are weighted moderately because they are not independently verified.'
        : 'Records came from automated extraction and carry lower weight.',
    weight: sourceWeight,
  });

  const newest = matchingIncidents.reduce((acc, m) => Math.max(acc, new Date(m.created_at).getTime()), 0);
  const recency = Date.now() - newest;
  if (recency < RECENT_WINDOW_MS) {
    const recencyWeight = 10;
    score += recencyWeight;
    factors.push({
      label: 'Recent activity',
      detail: 'The most recent linked incident was reported within the last 90 days.',
      weight: recencyWeight,
    });
  }

  return { score: Math.min(100, Math.round(score)), factors };
}

export const STANDARD_LIMITATIONS = [
  'Risk scores are prototype indicators produced by configurable rules. They are not statistically validated probabilities.',
  'A report only shows that an identifier appeared in a past complaint. It does not establish who currently controls the identifier or who is responsible for anything.',
  'No prediction can be made about any person. TRUSTNET AI never labels an individual as a fraudster; it only summarises what recorded incidents contain.',
];

export const STANDARD_RECOMMENDATIONS_HIGH = [
  'Do not proceed with any payment or information sharing involving this identifier.',
  'If you have already interacted with it, gather your records (screenshots, transaction references) before doing anything else.',
  'Consider reporting to your bank and the national cybercrime reporting channels for your country.',
];

export const STANDARD_RECOMMENDATIONS_LOW = [
  'No historical reports were found, but absence of reports never guarantees safety.',
  'Verify the request independently through official channels before paying anyone.',
  'Never share OTPs, PINs, passwords or card details, whatever the urgency claimed.',
];

export function buildNoMatchResult(input: string, inputType: RiskResult['inputType'], verificationStatus = 'unverified'): RiskResult {
  return {
    score: 0,
    category: 'LOW',
    reasons: [
      {
        label: 'No historical reports',
        detail: NO_MATCH_MESSAGE,
        weight: 0,
      },
    ],
    recommendations: STANDARD_RECOMMENDATIONS_LOW,
    limitations: STANDARD_LIMITATIONS,
    matches: [],
    noMatches: true,
    input,
    inputType,
    verificationStatus,
  };
}

export interface MessageIndicator {
  phrase: string;
  explanation: string;
  weight: number;
  category: string;
}

const MESSAGE_RULES: { re: RegExp; indicator: Omit<MessageIndicator, 'phrase'> & { phrase?: string } }[] = [
  {
    re: /\b(otp|one[\s-]?time[\s-]?password)\b/i,
    indicator: {
      category: 'Credential request',
      explanation: 'The message asks about or mentions OTPs. No legitimate payment ever needs your OTP.',
      weight: 30,
    },
  },
  {
    re: /\b(upi\s*pin|pin\s*number|cvv|card\s*number\s*(and|with)?\s*cvv|password)\b/i,
    indicator: {
      category: 'Credential request',
      explanation: 'The message references PIN, CVV or password details. Sharing these enables account takeover.',
      weight: 30,
    },
  },
  {
    re: /\b(urgent|immediately|right now|within\s*\d+\s*(minutes|mins|hours)|last\s*(warning|chance)|final\s*notice)\b/i,
    indicator: {
      category: 'Artificial urgency',
      explanation: 'The message applies time pressure, a common tactic to stop you from verifying requests.',
      weight: 20,
    },
  },
  {
    re: /\b(kyc|account\s*(is\s*)?(blocked|suspended|on\s*hold)|deactivate|expire[sd]?\s*(today|tomorrow)?)\b/i,
    indicator: {
      category: 'Impersonation / threat language',
      explanation: 'References to blocked accounts or expiring KYC imitate bank messaging used in phishing.',
      weight: 20,
    },
  },
  {
    re: /\b(prize|lottery|cashback|refund|gift|winner|won\b|lucky\s*draw|kbc)\b/i,
    indicator: {
      category: 'Too-good-to-be-true offer',
      explanation: 'Unexpected prizes or refunds are classic bait in advance-fee fraud.',
      weight: 20,
    },
  },
  {
    re: /\b(send|pay|transfer|paytm|gpay|google\s*pay|phonepe)\s*(\d{2,7}|\u20b9)/i,
    indicator: {
      category: 'Payment instruction',
      explanation: 'The message instructs you to send money, possibly with an amount embedded.',
      weight: 15,
    },
  },
  {
    re: /\b(police|cbi|customs|income\s*tax|arrest|warrant|legal\s*action|f\s*i\s*r)\b/i,
    indicator: {
      category: 'Authority impersonation',
      explanation: 'The message invokes police or government authority to intimidate you.',
      weight: 20,
    },
  },
  {
    re: /https?:\/\/[^\s]+|(?:[a-z0-9-]+\.)+(?:xyz|top|click|link|online|site|info|biz|ru|tk)\b/i,
    indicator: {
      category: 'Link / suspicious domain',
      explanation: 'A link or an unusually structured domain was found. Do not open links you cannot verify.',
      weight: 15,
    },
  },
  {
    re: /\b(\+?91)?[6-9]\d{9}\b/i,
    indicator: {
      category: 'Phone number present',
      explanation: 'A phone number is present. You can check it against historical reports in the Phone Checker.',
      weight: 10,
    },
  },
  {
    re: /\b[a-zA-Z0-9._-]+@[a-zA-Z]{2,}\b/i,
    indicator: {
      category: 'UPI ID present',
      explanation: 'A UPI-style handle is present. You can check it against historical reports in the UPI Checker.',
      weight: 10,
    },
  },
  {
    re: /\b(dear\s*customer|congratulations|sir\/madam)\b/i,
    indicator: {
      category: 'Mass-message phrasing',
      explanation: 'Generic salutations are typical of bulk phishing messages.',
      weight: 10,
    },
  },
];

export function analyzeMessage(text: string): { indicators: MessageIndicator[]; score: number; category: RiskCategory } {
  const indicators: MessageIndicator[] = [];
  for (const rule of MESSAGE_RULES) {
    const match = text.match(rule.re);
    if (match) {
      indicators.push({
        phrase: match[0].length > 60 ? `${match[0].slice(0, 60)}…` : match[0],
        ...rule.indicator,
      });
    }
  }
  const raw = indicators.reduce((sum, i) => sum + i.weight, 0);
  const score = Math.min(100, Math.round(raw * 0.9));
  return { indicators, score, category: riskCategoryFor(score) };
}
