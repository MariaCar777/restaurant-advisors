// Netlify Function for the website (demo team). All the logic is in lib/advisors.mjs.
import team from "./_team.mjs";
import { createHandler } from "../../lib/advisors.mjs";

export const handler = createHandler(team);
export default handler;
export const config = { path: "/api/chat" };
