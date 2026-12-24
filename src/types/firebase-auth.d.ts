import "firebase/auth";
import type { Persistence } from "firebase/auth";

// Firebase exposes this helper on its React Native entry point, but omits it from the shared declarations.
declare module "firebase/auth" {
  export function getReactNativePersistence(storage: {
    setItem(key: string, value: string): Promise<void>;
    getItem(key: string): Promise<string | null>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}
