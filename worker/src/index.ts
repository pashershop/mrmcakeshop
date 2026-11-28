import { handleApiRequest } from './router.ts';
import { Env, ExecutionContext } from './types/env.ts';

export default {
  async fetch(
    request: Request,
    env: Env,
    _ctx: ExecutionContext
  ): Promise<Response> {
    return handleApiRequest(request, env);
  },
};
