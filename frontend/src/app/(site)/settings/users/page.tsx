import { redirect } from "next/navigation";

// People management moved to /people.
export default function Page() {
  redirect("/people");
}
