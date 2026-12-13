export class AdminRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminRequestError";
    this.status = status;
  }
}

export async function readAdminJson(response: Response): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new AdminRequestError(
      response.ok ? "The admin service returned an unexpected response." : "The admin service could not be reached. Try again.",
      response.status,
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AdminRequestError("The admin service returned an unexpected response.", response.status);
  }
  const result = body as Record<string, unknown>;
  if (!response.ok) {
    throw new AdminRequestError(
      typeof result.error === "string" && result.error.trim() ? result.error : "The admin request could not be completed.",
      response.status,
    );
  }
  return result;
}

export async function readAdminSession(response: Response) {
  const { authenticated, configured } = await readAdminJson(response);
  if (typeof authenticated !== "boolean" || typeof configured !== "boolean" || (authenticated && !configured)) {
    throw new AdminRequestError("The admin service returned an unexpected response.", response.status);
  }
  return { authenticated, configured };
}
