export class CollectiblesUnauthenticatedError extends Error {
  override readonly name = "CollectiblesUnauthenticatedError";
  constructor() {
    super("Sign in required.");
  }
}

export class CollectiblesForbiddenError extends Error {
  override readonly name = "CollectiblesForbiddenError";
  constructor() {
    super("Not allowed.");
  }
}

export class CollectiblesValidationError extends Error {
  override readonly name = "CollectiblesValidationError";
  constructor(message = "Invalid input.") {
    super(message);
  }
}

export class CollectiblesOperationError extends Error {
  override readonly name = "CollectiblesOperationError";
  constructor(message = "Collectibles operation failed.") {
    super(message);
  }
}

export class CollectiblesWritesDisabledError extends Error {
  override readonly name = "CollectiblesWritesDisabledError";
  constructor() {
    super("Collectibles curated writes are disabled.");
  }
}

export class CollectiblesEconomyDisabledError extends Error {
  override readonly name = "CollectiblesEconomyDisabledError";
  constructor() {
    super("Collectibles economy writes are disabled.");
  }
}

export class CollectiblesRewardNotEligibleError extends Error {
  override readonly name = "CollectiblesRewardNotEligibleError";
  constructor(message = "Reward is not eligible.") {
    super(message);
  }
}

export class CollectiblesRewardUnavailableError extends Error {
  override readonly name = "CollectiblesRewardUnavailableError";
  constructor(message = "Reward is unavailable.") {
    super(message);
  }
}

export class CollectiblesDuplicateReviewRequiredError extends Error {
  override readonly name = "CollectiblesDuplicateReviewRequiredError";
  constructor() {
    super("Duplicate review required before creating this historical player.");
  }
}
