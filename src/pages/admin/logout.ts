import type { APIRoute } from "astro";
import { destroySession } from "~/lib/auth";

export const POST: APIRoute = ({ cookies, url, redirect }) => {
  destroySession(cookies, url.protocol === "https:");
  return redirect("/admin/login", 303);
};
