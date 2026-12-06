import type { Metadata } from "next"

import { TrainForm } from "@/components/dashboard/train-form"

export const metadata: Metadata = {
  title: "New train | Trackline",
  description: "Create a new Trackline train.",
}

export default function NewTrainPage() {
  return <TrainForm />
}
