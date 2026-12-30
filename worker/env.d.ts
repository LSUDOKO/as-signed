interface Env {
  ASSETS: Fetcher;
  AI: Ai;
  METER: DurableObjectNamespace<import("./limits").Meter>;
  CALL: DurableObjectNamespace<import("./limits").Call>;
  WATCH: DurableObjectNamespace<import("./watch").Watch>;
  SIGN_SPEAK_API_KEY: string;
  SARVAM_API_KEY: string;
}
