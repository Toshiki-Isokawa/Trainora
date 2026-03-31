# Trainora — Frontend

Next.js frontend for Trainora, a personal training & health tracking application.
Deployed on AWS via SST (Serverless Stack) with CloudFront as the CDN.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, SSR) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS v4 |
| Auth | NextAuth v4 + Amazon Cognito |
| Charts | Recharts |
| Icons | Lucide React |
| File upload | AWS SDK v3 (S3 presigned URLs) |
| Deployment | SST v3 + OpenNext → AWS (CloudFront + Lambda + S3) |

---

## Application Overview

Trainora helps users track their fitness through four main flows:

### Pages & Routes

```
/                         ← Landing / Home (splash → login or dashboard)
/onboarding/registration  ← Step 1: body stats (height, weight, DOB, gender)
/onboarding/activity      ← Step 2: activity level
/onboarding/goal          ← Step 3: goal type (muscle gain / fat loss / both)
/onboarding/summary       ← Step 4: calculated BMR / TDEE / calorie target
/workout/[date]           ← Daily workout logger
/login/post-login         ← Redirect handler after Cognito callback
```

### Key Features

- **Authentication** — Email/password via Amazon Cognito Hosted UI. Handled by NextAuth with the Cognito provider.
- **Onboarding** — 4-step wizard that collects user stats and goal, then calls the backend to calculate BMR/TDEE and store the profile.
- **Home dashboard** — Shows BMR, TDEE, recommended daily calories, today's weight, and a weight history chart.
- **Workout logging** — Select body parts, add exercises per day, edit or delete existing records. Calendar view shows which days have logged workouts.
- **Image upload** — Profile photos are uploaded directly to S3 using a presigned URL obtained from the backend.

### API Routes (BFF layer)

Next.js API routes act as a thin Backend-for-Frontend that forward requests to the AWS API Gateway backend:

```
/api/auth/[...nextauth]   ← NextAuth Cognito provider
/api/user/profile         ← GET  user profile
/api/user/register        ← POST create profile (onboarding)
/api/user/update          ← PUT  update profile
/api/upload-url           ← POST get S3 presigned upload URL
/api/weight/record        ← POST record daily weight
/api/weight/receive       ← GET  weight history
/api/workout/record       ← POST record workout
/api/workout/fetch/date   ← GET  workouts for a specific date
/api/workout/fetch/month  ← GET  workout dates for a month (calendar)
/api/workout/update       ← PUT  update workout
/api/workout/delete       ← DELETE workout
```

---

## Project Structure

```
trainora-frontend/
├── src/app/
│   ├── api/                  ← Next.js API routes (BFF)
│   │   ├── auth/[...nextauth]/
│   │   ├── user/
│   │   ├── weight/
│   │   ├── workout/
│   │   └── upload-url/
│   ├── components/           ← UI components
│   │   ├── auth/             ← AuthLanding
│   │   ├── home/             ← Dashboard cards, weight section
│   │   ├── workout/          ← Calendar, workout card, body part selector
│   │   ├── registration/     ← Onboarding forms
│   │   ├── activity/         ← Activity level selector
│   │   └── goal/             ← Goal selector
│   ├── hooks/                ← Custom React hooks
│   ├── onboarding/           ← Onboarding step pages
│   ├── workout/[date]/       ← Dynamic workout page
│   ├── login/post-login/     ← Post-auth redirect
│   ├── layout.tsx
│   └── page.tsx              ← Root page (home / landing)
├── sst.config.ts             ← SST deployment config
├── next.config.ts
└── package.json
```

---

## Deployment Architecture

```
User
 │
 ▼
CloudFront (d19jsdhoiisxjc.cloudfront.net)
 │
 ├── /_next/static/*  ──────────► S3 Bucket  (static assets, JS/CSS bundles)
 ├── /_next/image*    ──────────► Lambda      (next/image optimisation)
 └── /*               ──────────► Lambda + API Gateway v2  (SSR pages & API routes)
```

SST's `sst.aws.Nextjs` construct uses [OpenNext](https://opennext.js.org/) to adapt Next.js for serverless AWS. The full CloudFront distribution, S3 bucket, Lambda functions, and API Gateway are all provisioned automatically — no manual CloudFront config is needed.

Additional Lambda functions are created by SST for:
- **ISR revalidation** — incremental static regeneration
- **Lambda warmer** — scheduled pings to reduce cold starts

---

## Local Development

### Prerequisites

- Node.js 20+
- AWS credentials configured (`aws configure` or environment variables)
- Backend (`trainora-infra`) deployed — see `../trainora-infra/README.md`

### Setup

```bash
npm install
```

Create a `.env.local` file:

```env
# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<any random string>

# Cognito (from trainora-infra CloudFormation outputs)
AUTH_COGNITO_ID=<CognitoUserPoolId>
AUTH_COGNITO_CLIENT_ID=<CognitoUserPoolClientId>
AUTH_COGNITO_CLIENT_SECRET=   # leave empty (public client, no secret)
AUTH_COGNITO_ISSUER=https://cognito-idp.ap-northeast-1.amazonaws.com/<CognitoUserPoolId>

# Backend API
NEXT_PUBLIC_API_BASE_URL=https://<api-id>.execute-api.ap-northeast-1.amazonaws.com/prod

# S3 bucket name (from trainora-infra CloudFormation outputs)
ASSETS_BUCKET=<AssetsBucketName>
```

```bash
npm run dev
# → http://localhost:3000
```

---

## Deployment

### First deploy

```bash
# Install SST
npm install

# Deploy to dev stage
npx sst deploy --stage dev

# Deploy to production
npx sst deploy --stage production
```

Required environment variables must be set in the shell before deploying (SST reads them and injects them into Lambda at deploy time):

```bash
export AUTH_COGNITO_ID=...
export AUTH_COGNITO_CLIENT_ID=...
export AUTH_COGNITO_ISSUER=...
export AUTH_COGNITO_CLIENT_SECRET=
export NEXTAUTH_SECRET=...
export NEXTAUTH_URL=https://<cloudfront-domain>
export NEXT_PUBLIC_API_BASE_URL=https://<api-id>.execute-api.ap-northeast-1.amazonaws.com/prod
export ASSETS_BUCKET=...

npx sst deploy --stage production
```

### Stage behaviour

| Stage | Removal policy | Resource protection |
|---|---|---|
| `dev` (default) | Resources removed on `sst remove` | Off |
| `production` | Resources retained on `sst remove` | On |

---

## Related

- **Backend infrastructure** — `../trainora-infra/` (AWS CDK: Lambda, DynamoDB, API Gateway, Cognito, S3)
