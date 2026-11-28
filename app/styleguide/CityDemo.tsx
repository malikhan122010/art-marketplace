"use client";

import { useState } from "react";
import { CityPicker } from "@/components/dashboard/CityPicker";

/* Styleguide demo of the city picker used in the artist application. */
export function CityDemo() {
  const [city, setCity] = useState("");
  return (
    <div className="max-w-sm">
      <CityPicker label="City" value={city} onChange={setCity} />
      <p className="mt-3 text-sm text-ink/55">
        Chosen: {city || "nothing yet"}
      </p>
    </div>
  );
}
