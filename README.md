# CDP DEFRA ID Stub

A service to stub out the real DEFRA ID service.

- [Purpose](#purpose)
- [Local Development](#local-development)
  - [Requirements](#requirements)
    - [Node](#node)
    - [Docker Compose](#docker-compose)
  - [Setup](#setup)
    - [Local DynamoDB setup (Floci)](#local-dynamodb-setup-floci)
  - [Test](#test)
  - [Running](#running)
    - [Directly](#directly)
    - [Docker Compose](#docker-compose)
- [Integrate](#integrate)
- [Limitations](#limitations)
  - [Cross environment traffic](#cross-environment-traffic)
- [Registration](#registration)
- [API](#api)
- [DEFRA ID](#defra-id)
  - [DEFRA ID Onboarding](#defra-id-onboarding)
  - [DEFRA ID Stub](#defra-id-stub)
  - [DEFRA ID Demo](#defra-id-demo)
- [Licence](#licence)
  - [About the licence](#about-the-licence)

---

## Purpose

Allows simulating an integration with DEFRA ID authentication.

Intended use in development and automated testing.
Available as docker image and in lower CDP environments.

It is encouraged to integrate with the real DEFRA ID for staging integration.

Note: DEFRA ID is not made by CDP.

---

## Local Development

### Requirements

#### Node

Please install [Node.js](http://nodejs.org/) `>= v24` and [npm](https://nodejs.org/) `>= v11`. You will find it
easier to use the Node Version Manager [nvm](https://github.com/creationix/nvm)

To use the correct version of Node.js for this application, via nvm:

```bash
cd cdp-defra-id-stub
nvm use
```

### Docker Compose

Installing Docker and Docker Compose locally is not required but may be desired for local development.

- https://docs.docker.com/compose/install/

### Setup

Install application dependencies:

```bash
npm install
```

#### Local DynamoDB setup (Floci)

Registrations use a dedicated store backend. By default:

- `REGISTRATIONS_STORE_ENGINE=dynamodb` (dev/prod)
- `REGISTRATIONS_STORE_ENGINE=memory` (tests)
- `REGISTRATIONS_STORE_TTL=259200000` (3 days, matches old Redis registrations TTL)

For local development, DynamoDB is emulated by [Floci](https://floci.io) — a drop-in LocalStack replacement on port `4566`.

**1. Start Floci** (or full compose):

```bash
docker compose up -d floci
```

Or run Floci standalone:

```bash
docker run -d -p 4566:4566 \
  -e FLOCI_DEFAULT_REGION=eu-west-2 \
  hectorvent/floci:latest-aws
```

**2. Configure environment** (see `.env.example`):

```bash
cp .env.example .env
```

Key values for local DynamoDB:

```bash
REGISTRATIONS_STORE_ENGINE=dynamodb
REGISTRATIONS_STORE_TTL=259200000
AWS_DYNAMODB_REGISTRATIONS_TABLE_NAME=cdp-defra-id-stub-registrations
DYNAMODB_ENDPOINT=http://127.0.0.1:4566
AWS_REGION=eu-west-2
AWS_ACCESS_KEY_ID=test
AWS_SECRET_ACCESS_KEY=test
```

DynamoDB TTL cleanup is eventually consistent; for immediate removal you can still use the expire endpoints documented below.

**3. Create the registrations table**

When using `docker compose up`, the table is created automatically from `./compose/floci/start.d/`.

Otherwise create it manually (requires the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide)):

```bash
npm run local:dynamodb:create-table
```

Or with `aws` directly:

```bash
aws --endpoint-url=http://127.0.0.1:4566 dynamodb create-table \
  --table-name cdp-defra-id-stub-registrations \
  --attribute-definitions AttributeName=pk,AttributeType=S AttributeName=sk,AttributeType=S \
  --key-schema AttributeName=pk,KeyType=HASH AttributeName=sk,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST
```

---

### Test

Test continuously:

```bash
npm run test:watch
```

---

## Running

### Directly

To run the application in `development` mode run:

```bash
npm run dev
```

### Docker Compose

A local environment is provided with:

- Floci (DynamoDB and other AWS services on port `4566`)
- Redis
- CDP DEFRA ID stub

```bash
docker compose up --build -d
```

Mock AWS resources are created when Floci starts — edit scripts in `./compose/floci/start.d/` if needed.

## Integrate

To integrate locally, see [running](#running) above).

### OIDC URL

To integrate in an environment, configure your app's **OIDC Configuration URL** to be one of:

- Local: `http://localhost:3200/cdp-defra-id-stub/.well-known/openid-configuration`
- Dev: `https://cdp-defra-id-stub.dev.cdp-int.defra.cloud/cdp-defra-id-stub/.well-known/openid-configuration`
- Test: `https://cdp-defra-id-stub.test.cdp-int.defra.cloud/cdp-defra-id-stub/.well-known/openid-configuration`
- Perf test: `https://cdp-defra-id-stub.perf-test.cdp-int.defra.cloud/cdp-defra-id-stub/.well-known/openid-configuration`

### Client secret

(This will change soon)

Set the **DEFRA ID Client Secret** to `test_value`

### Scope

The stub responds to provider scopes of `defra-id` and `refresh_token`.

### Sign-in parameters

The `/authorize` endpoint takes two optional query parameters that Defra ID also supports:

- `prompt=login` shows the sign-in page again, even when a user is already signed in to the stub, so another account can be picked
- `forceReselection=true` shows the organisation picker again, even when the user has a single organisation

## Limitations

### Cross environment traffic

Currently you can not integrate with the stub running in an environment from your local machine. The service will not allow a redirect post authentication to `localhost`.

You should use the stub intended for the environment you are in.

- If developing locally, use the docker compose stub image to run the stub locally.
- If running in a CDP enviroment, use the stub for that environment only.

Mixing traffic across environments including local is not recommended in general.

However if necessary, there are work-arounds, and also the DEFRA ID Stub supplied by DEFRA ID do allow integration from a local machine.

---

## Registration

You can register for a temporary ID and login at:

- Dev: `https://cdp-defra-id-stub.dev.cdp-int.defra.cloud`
- Test: `https://cdp-defra-id-stub.test.cdp-int.defra.cloud`
- Perf test: `https://cdp-defra-id-stub.perf-test.cdp-int.defra.cloud`

## API

You create, find and expire a temporary ID via the API

### Register

With an example **payload.json**:

```json
{
  "userId": "86a7607c-a1e7-41e5-a0b6-a41680d05a2a",
  "email": "some@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "loa": "1",
  "aal": "1",
  "enrolmentCount": 1,
  "enrolmentRequestCount": 1,
  "relationships": [
    {
      "organisationName": "Some Org",
      "relationshipRole": "Employee",
      "roleName": "Some role",
      "roleStatus": "1"
    }
  ]
}
```

```bash
curl -H "Content-Type: application/json" -X POST -d @payload.json https://cdp-defra-id-stub.dev.cdp-int.defra.cloud/cdp-defra-id-stub/API/register
```

### Find

```bash
curl https://cdp-defra-id-stub.dev.cdp-int.defra.cloud/cdp-defra-id-stub/API/register/86a7607c-a1e7-41e5-a0b6-a41680d05a2a
```

### Expire

```bash
curl -H "Content-Type: application/json" -X POST https://cdp-defra-id-stub.dev.cdp-int.defra.cloud/cdp-defra-id-stub/API/register/86a7607c-a1e7-41e5-a0b6-a41680d05a2a6/expire
```

---

## DEFRA ID

For more information on DEFRA ID

### DEFRA ID Onboarding

- https://dev.azure.com/defragovuk/DEFRA-Common-Platform-Improvements/_wiki/wikis/DEFRA-Common-Platform-Improvements.wiki/3115/Technical-onboarding-guide-for-core-service#

### DEFRA ID Stub

The DEFRA ID team also offers a DEFRA ID stub you can integrate with.
It may be more up to date.
And may offer more features.

- https://dev.azure.com/defragovuk/DEFRA-Common-Platform-Improvements/_wiki/wikis/DEFRA-Common-Platform-Improvements.wiki/17894/IDM-stub

### DEFRA ID Demo

A CDP demo app integrating with DEFRA ID.
Works with both CDP stub and the DEFRA ID's own stub.

- https://cdp-defra-id-demo.test.cdp-int.defra.cloud/cdp-defra-id-demo
- https://github.com/DEFRA/cdp-defra-id-demo

---

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government license v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
