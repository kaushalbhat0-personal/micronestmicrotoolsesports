export class TcgUnauthenticatedError extends Error {
  override readonly name = "TcgUnauthenticatedError";
  constructor() {
    super("Not authenticated");
  }
}

export class TcgSuspendedError extends Error {
  override readonly name = "TcgSuspendedError";
  constructor() {
    super("Account suspended");
  }
}

export class TcgProfileRequiredError extends Error {
  override readonly name = "TcgProfileRequiredError";
  constructor() {
    super("Player profile required");
  }
}

export class TcgParticipationRequiredError extends Error {
  override readonly name = "TcgParticipationRequiredError";
  constructor() {
    super("TCG participation required");
  }
}

export class TcgEditionUnavailableError extends Error {
  override readonly name = "TcgEditionUnavailableError";
  constructor() {
    super("Edition unavailable");
  }
}

export class TcgWritesDisabledError extends Error {
  override readonly name = "TcgWritesDisabledError";
  constructor() {
    super("TCG identity writes are disabled");
  }
}

export class TcgOperationError extends Error {
  override readonly name = "TcgOperationError";
  constructor(message = "TCG operation failed") {
    super(message);
  }
}

export class TcgValidationError extends Error {
  override readonly name = "TcgValidationError";
  constructor(message = "Invalid TCG input") {
    super(message);
  }
}
