// An error that knows which HTTP status it should become (carried over from Project 4).
//   throw new HttpError(404, "No pilot with id 7")
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
