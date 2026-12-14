// Kelas error HTTP kustom agar status code bisa diatur dari controller/middleware
export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "HttpError";
  }
}
