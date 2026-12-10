# bakUna!

**A digital platform for accessible vaccination records and immunization
services.**

bakUna! is a web application prototype that helps individuals access
their vaccination information and connect with participating health
centers. It also provides healthcare workers with tools to manage
patient information, appointments, and vaccination records.

## Features

-   Account registration and login
-   Personal vaccination-record viewing
-   Health-center selection
-   Vaccination appointment requests
-   Healthcare-worker patient management
-   Vaccination-record entry for authorized healthcare workers
-   Administrative views for managing users and health centers

*Some features are still under development as part of the hackathon
prototype.*

## User Roles

-   **Public users:** Register, choose a preferred health center, view
    personal vaccination records, and request appointments.
-   **Healthcare workers:** Access authorized patient records for their
    assigned health center, review appointments, and record administered
    vaccinations.
-   **Administrators:** Manage platform users and participating health
    centers.

## Built With

-   Next.js
-   React
-   TypeScript
-   Tailwind CSS
-   Supabase (Authentication and PostgreSQL)
-   Vercel

## Run Locally

### Requirements

-   Node.js (LTS recommended)
-   npm
-   A Supabase project configured for BakuNa!

### 1. Clone the repository

``` bash
git clone https://github.com/landseas/bakuna.git
cd bakuna
```

### 2. Install dependencies

``` bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root and add your Supabase
project details:

``` env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Ask the project team for the correct Supabase configuration. Do not
commit `.env.local` or share secret keys.

### 4. Start the development server

``` bash
npm run dev
```

Open <http://localhost:3000>.

### 5. Check the production build

``` bash
npm run build
```

## Demo

Use the demonstration accounts and instructions provided by the project
team. Access to dashboards and records depends on the account's assigned
role and permissions.

Please use fictional test data when exploring the prototype. Do not
enter real patient information.

## Deployment

The application can be deployed to Vercel. Configure the same Supabase
environment variables in the Vercel project settings, then deploy the
repository. The deployed domain must also be configured in Supabase
Authentication's allowed redirect URLs.

## Repository

[github.com/landseas/bakuna](https://github.com/landseas/bakuna)

------------------------------------------------------------------------

**bakUna! --- Making vaccination information and services easier to
access.**
