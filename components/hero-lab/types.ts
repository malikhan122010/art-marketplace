/* Data the hero concepts receive (plain values, safe to pass to the browser). */
export interface LabArtwork {
  slug: string;
  title: string;
  artist: string;
  city: string;
  price: number;
  mat: "ivory" | "stone" | "charcoal";
  palette: string[];
  image: { src: string; width: number; height: number; alt: string };
}

export interface LabWorld {
  slug: string;
  name: string;
  blurb: string;
  studio: string;
  count: number;
  cover: LabArtwork;
}

export interface LabData {
  wall: LabArtwork[];
  spotlight: LabArtwork[];
  worlds: LabWorld[];
  artistCount: number;
  artworkCount: number;
}
