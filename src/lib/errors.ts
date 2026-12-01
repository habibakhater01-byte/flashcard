export class ApplicationError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.details = details;
  }
}

export class BadRequestError extends ApplicationError {
  constructor(message = "Bad request", details?: unknown) {
    super(400, message, details);
  }
}
export class UnauthorizedError extends ApplicationError {
  constructor(message = "Authentication required", details?: unknown) {
    super(401, message, details);
  }
}
export class ForbiddenError extends ApplicationError {
  constructor(message = "Forbidden", details?: unknown) {
    super(403, message, details);
  }
}
export class NotFoundError extends ApplicationError {
  constructor(message = "Not found", details?: unknown) {
    super(404, message, details);
  }
}
export class ConflictError extends ApplicationError {
  constructor(message = "Conflict", details?: unknown) {
    super(409, message, details);
  }
}
export class UnprocessableError extends ApplicationError {
  constructor(message = "Unprocessable entity", details?: unknown) {
    super(422, message, details);
  }
}