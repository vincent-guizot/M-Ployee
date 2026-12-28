export interface Actor {
  id: number;
  employee: number;
  role: number;
}
declare global {
  namespace Express {
    interface Locals {
      actor: Actor;
      requestId: string;
    }
  }
}
