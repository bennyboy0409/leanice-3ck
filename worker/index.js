import { pollResponse } from "./poll.js";

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/turnier")) return pollResponse(request, env);
    return env.ASSETS.fetch(request);
  },
};
