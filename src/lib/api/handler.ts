import { getRequestId, handleApiError } from "./responses";

type ApiHandler = (request: Request, requestId: string) => Promise<Response>;

type ApiContextHandler<TContext> = (
  request: Request,
  context: TContext,
  requestId: string,
) => Promise<Response>;

export function withApi(
  handler: ApiHandler,
): (request: Request) => Promise<Response> {
  return async (request: Request) => {
    const requestId = getRequestId(request);

    try {
      return await handler(request, requestId);
    } catch (error) {
      return handleApiError(error, requestId);
    }
  };
}

export function withApiContext<TContext>(
  handler: ApiContextHandler<TContext>,
): (request: Request, context: TContext) => Promise<Response> {
  return async (request: Request, context: TContext) => {
    const requestId = getRequestId(request);

    try {
      return await handler(request, context, requestId);
    } catch (error) {
      return handleApiError(error, requestId);
    }
  };
}
