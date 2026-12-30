import fetchHandler from "vinext/server/fetch-handler";

export default {
  fetch(request: Request, env: Record<string, unknown>, ctx: ExecutionContext) {
    return fetchHandler.fetch(request, env, ctx);
  },
};
