/*
  Pakistani cities and towns for the city picker, with their province.
  Not exhaustive on purpose: anyone can still type a place that isn't listed.
*/

export interface PkCity {
  name: string;
  province:
    | "Punjab"
    | "Sindh"
    | "Khyber Pakhtunkhwa"
    | "Balochistan"
    | "Gilgit-Baltistan"
    | "Azad Kashmir"
    | "Islamabad";
  /** other spellings people type */
  aka?: string[];
}

export const PK_CITIES: PkCity[] = [
  { name: "Islamabad", province: "Islamabad" },
  // Punjab
  { name: "Lahore", province: "Punjab" },
  { name: "Rawalpindi", province: "Punjab", aka: ["Pindi"] },
  { name: "Faisalabad", province: "Punjab", aka: ["Lyallpur"] },
  { name: "Multan", province: "Punjab" },
  { name: "Gujranwala", province: "Punjab" },
  { name: "Sialkot", province: "Punjab" },
  { name: "Bahawalpur", province: "Punjab" },
  { name: "Sargodha", province: "Punjab" },
  { name: "Sheikhupura", province: "Punjab" },
  { name: "Gujrat", province: "Punjab" },
  { name: "Jhelum", province: "Punjab" },
  { name: "Sahiwal", province: "Punjab" },
  { name: "Okara", province: "Punjab" },
  { name: "Kasur", province: "Punjab" },
  { name: "Chiniot", province: "Punjab" },
  { name: "Rahim Yar Khan", province: "Punjab" },
  { name: "Dera Ghazi Khan", province: "Punjab", aka: ["DG Khan"] },
  { name: "Murree", province: "Punjab" },
  { name: "Chakwal", province: "Punjab" },
  { name: "Attock", province: "Punjab" },
  { name: "Mianwali", province: "Punjab" },
  { name: "Jhang", province: "Punjab" },
  { name: "Wazirabad", province: "Punjab" },
  { name: "Khanewal", province: "Punjab" },
  // Sindh
  { name: "Karachi", province: "Sindh" },
  { name: "Hyderabad", province: "Sindh" },
  { name: "Sukkur", province: "Sindh" },
  { name: "Larkana", province: "Sindh" },
  { name: "Nawabshah", province: "Sindh", aka: ["Shaheed Benazirabad"] },
  { name: "Mirpur Khas", province: "Sindh" },
  { name: "Thatta", province: "Sindh" },
  { name: "Hala", province: "Sindh" },
  { name: "Mithi", province: "Sindh" },
  { name: "Jacobabad", province: "Sindh" },
  // Khyber Pakhtunkhwa
  { name: "Peshawar", province: "Khyber Pakhtunkhwa" },
  { name: "Abbottabad", province: "Khyber Pakhtunkhwa" },
  { name: "Mardan", province: "Khyber Pakhtunkhwa" },
  { name: "Swat", province: "Khyber Pakhtunkhwa", aka: ["Mingora"] },
  { name: "Mansehra", province: "Khyber Pakhtunkhwa" },
  { name: "Kohat", province: "Khyber Pakhtunkhwa" },
  {
    name: "Dera Ismail Khan",
    province: "Khyber Pakhtunkhwa",
    aka: ["DI Khan"],
  },
  { name: "Nowshera", province: "Khyber Pakhtunkhwa" },
  { name: "Charsadda", province: "Khyber Pakhtunkhwa" },
  { name: "Chitral", province: "Khyber Pakhtunkhwa" },
  { name: "Bannu", province: "Khyber Pakhtunkhwa" },
  // Balochistan
  { name: "Quetta", province: "Balochistan" },
  { name: "Gwadar", province: "Balochistan" },
  { name: "Turbat", province: "Balochistan" },
  { name: "Khuzdar", province: "Balochistan" },
  { name: "Sibi", province: "Balochistan" },
  { name: "Ziarat", province: "Balochistan" },
  // Gilgit-Baltistan
  { name: "Gilgit", province: "Gilgit-Baltistan" },
  {
    name: "Hunza",
    province: "Gilgit-Baltistan",
    aka: ["Karimabad", "Aliabad"],
  },
  { name: "Skardu", province: "Gilgit-Baltistan" },
  { name: "Ghizer", province: "Gilgit-Baltistan" },
  // Azad Kashmir
  { name: "Muzaffarabad", province: "Azad Kashmir" },
  { name: "Mirpur", province: "Azad Kashmir" },
  { name: "Rawalakot", province: "Azad Kashmir" },
];

/** Best matches first: names starting with what was typed, then other spellings, then anywhere in the name. */
export function searchCities(query: string, limit = 8): PkCity[] {
  const q = query.trim().toLowerCase();
  if (!q) return PK_CITIES.slice(0, limit);
  const starts = PK_CITIES.filter((c) => c.name.toLowerCase().startsWith(q));
  const aka = PK_CITIES.filter(
    (c) =>
      !starts.includes(c) && c.aka?.some((a) => a.toLowerCase().startsWith(q)),
  );
  const contains = PK_CITIES.filter(
    (c) =>
      !starts.includes(c) &&
      !aka.includes(c) &&
      (c.name.toLowerCase().includes(q) ||
        c.province.toLowerCase().startsWith(q)),
  );
  return [...starts, ...aka, ...contains].slice(0, limit);
}
