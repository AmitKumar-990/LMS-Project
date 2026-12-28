// Stripe uses paise. The current Checkout writer and refunded field use rupees.
// Prefer explicit units, session provenance and matching Stripe payloads.
// Untagged imports need review. Never guess a unit from a course's current price.
const stripeAmount = {
  $ifNull: [
    "$raw.amount_total",
    "$raw.amount_received",
    "$raw.amount",
    "$raw.data.object.amount_total",
    "$raw.data.object.amount_received",
    "$raw.data.object.amount",
    null,
  ],
};
const hasSession = { $ne: [{ $ifNull: ["$sessionId", ""] }, ""] };
const source = {
  $switch: {
    branches: [
      {
        case: { $in: ["$amountUnit", ["rupees", "paise"]] },
        then: "$amountUnit",
      },
      { case: { $eq: [stripeAmount, "$amount"] }, then: "paise" },
      {
        case: {
          $eq: [stripeAmount, { $round: [{ $multiply: ["$amount", 100] }, 0] }],
        },
        then: "rupees",
      },
      { case: hasSession, then: "rupees" },
    ],
    default: "legacy",
  },
};
export const paymentStages = [
  { $set: { sourceUnit: source } },
  {
    $set: {
      estimated: { $eq: ["$sourceUnit", "legacy"] },
      grossPaise: {
        $round: [
          {
            $cond: [
              { $eq: ["$sourceUnit", "rupees"] },
              { $multiply: ["$amount", 100] },
              "$amount",
            ],
          },
          0,
        ],
      },
      refundPaise: {
        $round: [{ $multiply: [{ $ifNull: ["$refunded", 0] }, 100] }, 0],
      },
    },
  },
  {
    $set: {
      netPaise: {
        $cond: [
          { $eq: ["$status", "succeeded"] },
          { $max: [0, { $subtract: ["$grossPaise", "$refundPaise"] }] },
          0,
        ],
      },
      amount: { $divide: ["$grossPaise", 100] },
      refunded: { $divide: ["$refundPaise", 100] },
    },
  },
];
