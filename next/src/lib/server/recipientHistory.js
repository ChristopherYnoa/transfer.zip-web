import "server-only"
import { RECIPIENT_EMAIL_PATTERN } from "@/lib/recipientEmail"
import Transfer from "@/lib/server/mongoose/models/Transfer"
import User from "@/lib/server/mongoose/models/User"

const HISTORY_LIMIT = 200

export async function rememberRecipient(userId, email) {
  const address = typeof email === "string" ? email.trim() : ""
  if (!userId || address.length > 254 || !RECIPIENT_EMAIL_PATTERN.test(address)) return

  // Update the order and remove duplicates atomically when sends overlap.
  await User.updateOne({ _id: userId }, [{
    $set: {
      recentTransferRecipients: {
        $slice: [{
          $concatArrays: [{
            $filter: {
              input: { $ifNull: ["$recentTransferRecipients", []] },
              as: "recipient",
              cond: { $ne: [{ $toLower: "$$recipient" }, address.toLowerCase()] },
            },
          }, { $literal: [address] }],
        }, -HISTORY_LIMIT],
      },
    },
  }])
}

export async function getRecentRecipients(user) {
  const recipients = new Map()
  for (const email of [...(user.recentTransferRecipients ?? [])].reverse()) {
    recipients.set(email.toLowerCase(), email)
  }

  if (recipients.size < HISTORY_LIMIT) {
    // Include completed transfers created before account-level history existed.
    const previous = await Transfer.aggregate([
      { $match: { author: user._id, finishedUploading: true, transferRequest: null, "emailsSharedWith.0": { $exists: true } } },
      { $unwind: "$emailsSharedWith" },
      { $match: { "emailsSharedWith.email": RECIPIENT_EMAIL_PATTERN } },
      { $sort: { "emailsSharedWith.time": -1 } },
      {
        $group: {
          _id: { $toLower: "$emailsSharedWith.email" },
          email: { $first: "$emailsSharedWith.email" },
          lastSent: { $first: "$emailsSharedWith.time" },
        },
      },
      { $sort: { lastSent: -1, _id: 1 } },
      { $limit: HISTORY_LIMIT },
    ])
    for (const { _id, email } of previous) {
      if (recipients.size === HISTORY_LIMIT) break
      if (!recipients.has(_id)) recipients.set(_id, email)
    }
  }

  return [...recipients.values()]
}
