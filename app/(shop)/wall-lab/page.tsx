import { redirect } from "next/navigation";

/*
  The wall room started here as a private prototype. It is now the real
  Explore page and every category page (D71), so old links land on Explore.
*/
export default function WallLabPage() {
  redirect("/explore");
}
