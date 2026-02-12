// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "trainora",
      region: "ap-northeast-1",
      removal: input?.stage === "production" ? "retain" : "remove",
      protect: ["production"].includes(input?.stage),
      home: "aws",
    };
  },
  async run() {
    new sst.aws.Nextjs("MyWeb", {
      environment: {
        AUTH_COGNITO_ID: process.env.AUTH_COGNITO_ID!,
        AUTH_COGNITO_CLIENT_ID: process.env.AUTH_COGNITO_CLIENT_ID!,
        AUTH_COGNITO_ISSUER: process.env.AUTH_COGNITO_ISSUER!,
        AUTH_COGNITO_CLIENT_SECRET: process.env.AUTH_COGNITO_CLIENT_SECRET!,
        NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET!,
        NEXTAUTH_URL: process.env.NEXTAUTH_URL!,
        NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL!,
        ASSETS_BUCKET: process.env.ASSETS_BUCKET!,
      }
    });
  },
});