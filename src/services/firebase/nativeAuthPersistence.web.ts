import type { Persistence } from "firebase/auth";

export function getNativeAuthPersistence(): Persistence {
  throw new Error("AsyncStorage authentication persistence is only available on native.");
}
