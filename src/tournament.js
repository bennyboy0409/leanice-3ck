export const tournament = {
  id: "schulturnier-2026",
  name: "Schulturnier",
  dateLabel: null, // Erst eintragen, wenn der Termin bestätigt wurde.
  enabled: true,
};

export const attendanceOptions = [
  { id: "yes", label: "Ja, ich bin da" },
  { id: "maybe", label: "Vielleicht" },
  { id: "no", label: "Nein, diesmal nicht" },
];

export const purchaseOptions = [
  { id: "certain", label: "Sehr wahrscheinlich", weight: 90 },
  { id: "likely", label: "Eher wahrscheinlich", weight: 60 },
  { id: "unsure", label: "Noch unsicher", weight: 25 },
  { id: "unlikely", label: "Eher unwahrscheinlich", weight: 10 },
];
