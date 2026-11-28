"use client";

import { useState } from "react";
import { SizeInput } from "@/components/dashboard/SizeInput";

/* Styleguide demo of the artwork size input (flat piece and 3D object). */
export function SizeDemo() {
  const [flat, setFlat] = useState("24 × 30 in");
  const [object, setObject] = useState("");
  return (
    <div className="grid max-w-3xl gap-10 md:grid-cols-2">
      <div>
        <p className="mb-3 text-sm text-ink/55">Painting (flat)</p>
        <SizeInput value={flat} onChange={setFlat} withDepth={false} />
      </div>
      <div>
        <p className="mb-3 text-sm text-ink/55">
          Sculpture or craft (with depth)
        </p>
        <SizeInput value={object} onChange={setObject} withDepth />
      </div>
    </div>
  );
}
