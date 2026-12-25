export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.expose = true;
    if (fields) this.fields = fields;
  }
}
export const unauthenticated = () => new ApiError(401, "UNAUTHENTICATED", "Please log in.");
export const forbidden = () => new ApiError(403, "FORBIDDEN", "This action is not allowed for your account.");
export const invalid = (message, fields) => new ApiError(422, "VALIDATION_ERROR", message, fields);
