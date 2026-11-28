import { EXPIRATION_TIMES } from "@/lib/constants";
import User from "@/lib/server/mongoose/models/User";
import { resp } from "@/lib/server/serverUtils";
import { useServerAuth } from "@/lib/server/wrappers/auth";
import { NextResponse } from "next/server";

export async function PUT(req) {
  const auth = await useServerAuth()

  const { defaultTransferExpiryDays, notificationSettings } = await req.json()
  const update = {}

  if (defaultTransferExpiryDays !== undefined) {
    const expiry = EXPIRATION_TIMES.find(option => option.days === defaultTransferExpiryDays)
    if (!expiry?.[auth.user.getPlan()]) {
      return NextResponse.json(resp("Choose an expiration available on your plan."), { status: 400 })
    }

    update.defaultTransferExpiryDays = defaultTransferExpiryDays
  }

  if (notificationSettings) {
    const allowedFields = ['transferDownloaded', 'transferReceived', 'expiryWarnings']

    for (const field of allowedFields) {
      if (notificationSettings[field] !== undefined) {
        update[`notificationSettings.${field}`] = notificationSettings[field]
      }
    }

  }

  if (Object.keys(update).length > 0) {
    await User.updateOne({ _id: auth.user._id }, { $set: update })
  }

  return NextResponse.json(resp({}))
}
