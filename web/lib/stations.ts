export type PopularRoute = {
  from: string
  to: string
}

export const stations = [
  "Bogura",
  "Chattogram",
  "Cox's Bazar",
  "Dhaka",
  "Jamalpur",
  "Khulna",
  "Mymensingh",
  "Rajshahi",
  "Rangpur",
  "Sylhet",
] as const

export const popularRoutes: PopularRoute[] = [
  { from: "Dhaka", to: "Chattogram" },
  { from: "Dhaka", to: "Sylhet" },
  { from: "Dhaka", to: "Cox's Bazar" },
]
