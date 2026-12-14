import {
  type DurableObjectBinding,
  type DurableObjectCreatedExport,
  bindings,
  defineConfig,
  exports,
} from "cf/config";

// Type-only stand-in for this Worker's own definition, so that the generated
// `Env` types the Durable Object bindings with their classes (a plain name
// string gives an untyped `DurableObjectNamespace`). At runtime the bindings
// still just reference the Worker by name.
type ThisWorker = {
  name: string;
  compatibilityDate: string;
  entrypoint: {
    ChatRoomDO: typeof import("./src/workers/ChatRoomDO/ChatRoomDO").ChatRoomDO;
    UserDataDO: typeof import("./src/workers/UserDataDO/UserDataDO").UserDataDO;
  };
  exports: {
    ChatRoomDO: DurableObjectCreatedExport;
    UserDataDO: DurableObjectCreatedExport;
  };
};

// Select an environment with Vite's `--mode` flag, e.g.
// `astro build --mode staging`. Anything other than "staging" is production.
// (This replaces wrangler's `env.staging` / `--env staging`.)
export default defineConfig((ctx) => {
  const staging = ctx.mode === "staging";
  const development = ctx.mode === "development";
  const name = staging ? "chat-with-dice-staging" : "chat-with-dice";

  return {
    worker: {
      name,
      compatibilityDate: "2026-04-18",
      compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
      entrypoint: "./src/workers/worker.ts",
      observability: {
        enabled: true,
      },
      assets: {
        // this is how to run worker for selected paths for e.g. auth, logging
        // etc.
        // https://developers.cloudflare.com/workers/static-assets/routing/worker-script/#run-worker-before-each-request
        runWorkerFirst: ["/syntax-test/", "/admin/"],
        // putting `notFoundHandling: "404-page"` here will break the app - it
        // intercepts requests for any dynamic (worker) path and returns a 404
        // instead. https://developers.cloudflare.com/workers/static-assets/#routing-behavior
      },
      env: {
        ...(staging
          ? {
              BETTER_AUTH_URL: bindings.text(
                "https://staging.chatwithdice.lumphammer.net/",
              ),
              BUCKET_PUBLIC_URL: bindings.text(
                "https://r2.staging.chatwithdice.lumphammer.net",
              ),
              GITHUB_CLIENT_ID: bindings.text("Ov23lid5GdopuEUooMvR"),
              GOOGLE_CLIENT_ID: bindings.text(
                "951353988201-r7mnlahgotir23h85l25aao1tt1iurcd.apps.googleusercontent.com",
              ),
              DISCORD_CLIENT_ID: bindings.text("1582003938821931040"),
              // D1 migrations live in ./migrations/coreD1 and are applied
              // with drizzle-kit (see package.json db:* scripts).
              // database name: chat-with-dice-staging
              CORE_D1: bindings.d1({
                id: "454c91ea-ab3d-4966-a8e3-9c4063e28eda",
              }),
              // Astro sessions. Declared here with its ID, otherwise the Astro
              // adapter adds an ID-less binding.
              SESSION: bindings.kv({ id: "ff4471b7c4b74a02aa7cad26ebbdf06c" }),
              PUBLIC_R2: bindings.r2({ name: "chat-with-dice-staging" }),
              PRIVATE_R2: bindings.r2({
                name: "chat-with-dice-private-staging",
              }),
            }
          : {
              BETTER_AUTH_URL: bindings.text(
                "https://chatwithdice.lumphammer.net/",
              ),
              BUCKET_PUBLIC_URL: bindings.text(
                "https://r2.chatwithdice.lumphammer.net",
              ),
              GITHUB_CLIENT_ID: bindings.text("Ov23liodlIl9o0JSyRY6"),
              GOOGLE_CLIENT_ID: bindings.text(
                "951353988201-099m7p5qd7dh088njenpr4eh07cqugi0.apps.googleusercontent.com",
              ),
              DISCORD_CLIENT_ID: bindings.text("1582003938821931040"),
              // D1 migrations live in ./migrations/coreD1 and are applied
              // with drizzle-kit (see package.json db:* scripts).
              // database name: chat-with-dice-prod
              CORE_D1: bindings.d1({
                id: "5731c416-a44c-433a-9e16-080a97f50053",
              }),
              // Astro sessions (namespace title:
              // astro-realtime-chat-app-session).
              SESSION: bindings.kv({ id: "e1346e9f171c4a929c1d72fb30f937e1" }),
              PUBLIC_R2: bindings.r2({ name: "chat-with-dice" }),
              PRIVATE_R2: bindings.r2({ name: "chat-with-dice-private" }),
            }),
        RESEND_FROM_EMAIL: bindings.text(
          "Chat with Dice <chatwithdice@lumphammer.net>",
        ),
        // Secrets. Locally these come from `.dev.vars` or `.env`; deployed,
        // they must already be set on the Worker (`cf deploy` checks).
        BETTER_AUTH_SECRET: bindings.secret(),
        GITHUB_CLIENT_SECRET: bindings.secret(),
        GOOGLE_CLIENT_SECRET: bindings.secret(),
        DISCORD_CLIENT_SECRET: bindings.secret(),
        RESEND_API_KEY: bindings.secret(),
        // In local dev (`astro dev`), take these from `.env` instead so you can
        // use your own OAuth apps etc. Only secret bindings are read from
        // `.env`, so declare them as secrets here.
        ...(development
          ? {
              BETTER_AUTH_HOSTS: bindings.secret(),
              GITHUB_CLIENT_ID: bindings.secret(),
              GOOGLE_CLIENT_ID: bindings.secret(),
              DISCORD_CLIENT_ID: bindings.secret(),
              RESEND_FROM_EMAIL: bindings.secret(),
            }
          : {}),
        CHAT_ROOM_DO: bindings.durableObject({
          worker: name,
          exportName: "ChatRoomDO",
        }) as unknown as DurableObjectBinding<ThisWorker, "ChatRoomDO">,
        USER_DATA_DO: bindings.durableObject({
          worker: name,
          exportName: "UserDataDO",
        }) as unknown as DurableObjectBinding<ThisWorker, "UserDataDO">,
        ASSETS: bindings.assets(),
      },
      // Durable Object classes, declared by end state. This replaces the old
      // tag-based wrangler `migrations` list (v1-v7); Cloudflare reconciles
      // these against the deployed Worker.
      exports: {
        ChatRoom: exports.durableObject({ state: "deleted" }),
        Counter: exports.durableObject({ state: "deleted" }),
        Roller: exports.durableObject({
          state: "renamed",
          renamedTo: "ChatRoomDO",
        }),
        DiceRollerRoom: exports.durableObject({
          state: "renamed",
          renamedTo: "ChatRoomDO",
        }),
        ChatRoomDO: exports.durableObject({ storage: "sqlite" }),
        UserDataDO: exports.durableObject({ storage: "sqlite" }),
      },
    },
  };
});
