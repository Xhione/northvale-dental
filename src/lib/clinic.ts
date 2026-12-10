// Everything about the (fictional) clinic lives here, so the site, the AI assistant
// and the admin panel always use the same facts.

export const clinic = {
  name: "Northvale Dental Studio",
  shortName: "Northvale",
  phone: "+1 (555) 014-2290",
  phoneHref: "tel:+15550142290",
  email: "hello@northvale.example",
  address: "1820 Maple Avenue, Suite 300, Springfield",
  timezone: "America/Chicago",
  hours: [
    { days: "Mon – Thu", time: "8:00 – 18:00" },
    { days: "Fri", time: "8:00 – 15:00" },
    { days: "Sat", time: "9:00 – 13:00" },
    { days: "Sun", time: "Closed" },
  ],
  emergency: "Same-day emergency visits on weekdays. Call before 11:00.",
  insurance: ["Delta Dental", "Cigna", "Aetna", "MetLife", "Guardian", "United Concordia"],
  rating: { value: 4.9, count: 412 },
} as const;

// Services, prices and doctors are edited in the admin panel: see src/lib/content.ts.

export const unsplash = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

export const photos = {
  hero: "photo-1489278353717-f64c6ee8a4d2",
  office: "photo-1728342057953-94bfad8f0e7e",
  lounge: "photo-1762625570087-6d98fca29531",
  consult: "photo-1777331903190-341a3dd0441b",
  treatmentRoom: "photo-1629909613654-28e377c37b09",
};
