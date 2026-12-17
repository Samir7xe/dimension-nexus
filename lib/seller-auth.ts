import "server-only";

export type SellerAuthProvider = "google" | "facebook";

export type SellerSession = {
  userId: string;
  email: string;
  name: string;
  provider: SellerAuthProvider;
  providerId: string;
  googleId?: string;
  facebookId?: string;
  issuedAt: number;
  expiresAt: number;
};

export async function createSellerSession(): Promise<never> {
  throw new Error("Seller authentication is no longer available.");
}

export async function getSellerSession(): Promise<null> {
  return null;
}

export async function clearSellerSession(): Promise<void> {
  // Seller sessions are no longer supported.
}
