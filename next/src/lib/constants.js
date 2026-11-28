export const EXPIRATION_TIMES = [
  {
    period: "7 days",
    days: "7",
    starter: true,
    pro: true
  },
  {
    period: "14 days",
    days: "14",
    starter: true,
    pro: true
  },
  {
    period: "30 days",
    days: "30",
    pro: true
  },
  {
    period: "6 months",
    days: "180",
    pro: true
  },
  {
    period: "1 year",
    days: "365",
    pro: true
  }
];

export const DEFAULT_TRANSFER_EXPIRY_DAYS = EXPIRATION_TIMES[0].days

export function getDefaultTransferExpiryDays({ defaultTransferExpiryDays, plan }) {
  const preferred = EXPIRATION_TIMES.find(option => option.days === defaultTransferExpiryDays)
  return preferred?.[plan] ? preferred.days : DEFAULT_TRANSFER_EXPIRY_DAYS
}
