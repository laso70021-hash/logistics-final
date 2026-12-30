import fetchHandler from "vinext/server/fetch-handler";

export default {
  fetch(request: Request, env: { PREVIEW_ACCESS_PASSWORD?: string }, ctx: ExecutionContext) {
    const password = env.PREVIEW_ACCESS_PASSWORD;
    if (password) {
      let credentials = "";
      const authorization = request.headers.get("authorization") || "";
      if (authorization.startsWith("Basic ")) {
        try {
          credentials = atob(authorization.slice(6));
        } catch {
          credentials = "";
        }
      }
      const separator = credentials.indexOf(":");
      if (separator < 0 || credentials.slice(0, separator) !== "review" || credentials.slice(separator + 1) !== password) {
        return new Response("This review deployment is private.", {
          status: 401,
          headers: {
            "WWW-Authenticate": 'Basic realm="Swahivo private review", charset="UTF-8"',
            "Cache-Control": "no-store",
            "Content-Type": "text/plain; charset=utf-8",
          },
        });
      }
    }
    return fetchHandler.fetch(request, env, ctx);
  },
};
