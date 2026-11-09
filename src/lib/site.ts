// Company details shown on the public site. Replace with the real ones before launch.
export const SITE = {
  name: "Company A",
  city: "Kochi, Kerala",
  phone: process.env.NEXT_PUBLIC_PHONE || "+91 00000 00000",
  email: process.env.NEXT_PUBLIC_EMAIL || "hello@companya.example",
  hours: "Mon–Sat, 9 am–6 pm IST",
  url: (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, ""),
};
