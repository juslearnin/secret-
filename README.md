
# 🎅 SecretSantaSorted

### Making Secret Santa exchanges simpler, smarter, and more fun.

<p align="center">
  <img src="YOUR_HERO_IMAGE_HERE" alt="SecretSantaSorted Banner" width="100%" />
</p>

<p align="center">
  <strong>A modern, secure, and serverless Secret Santa platform built on AWS.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-Next.js-black?style=for-the-badge&logo=next.js" />
  <img src="https://img.shields.io/badge/Backend-Python-blue?style=for-the-badge&logo=python" />
  <img src="https://img.shields.io/badge/Cloud-AWS-orange?style=for-the-badge&logo=amazonaws" />
  <img src="https://img.shields.io/badge/Database-DynamoDB-blue?style=for-the-badge&logo=amazondynamodb" />
  <img src="https://img.shields.io/badge/Authentication-Amazon%20Cognito-orange?style=for-the-badge&logo=amazonaws" />
</p>

---

## 1. Introduction

Secret Santa is one of the most enjoyable ways to celebrate the holiday season with friends, family, classmates, and colleagues. However, organizing a Secret Santa exchange, especially across multiple cities or large groups, can quickly become complicated.

Coordinating participants, collecting wishlists, setting budgets, managing restrictions, assigning recipients, and keeping every assignment secret often involves spreadsheets, messaging groups, and manual coordination.

**SecretSantaSorted** was built to solve this problem.

It is a full-stack Secret Santa management platform that allows users to create groups, invite participants, configure exchange rules, maintain private wishlists, and organize Secret Santa assignments through a centralized application.

The platform combines a modern frontend with a Python-based serverless backend deployed on Amazon Web Services.

Our goal was to make organizing a Secret Santa exchange as straightforward as participating in one.

## 2. The Problem We Are Solving

Traditional Secret Santa exchanges usually depend on manual coordination.

Some common problems include:

- **Manual participant management:** Organizers have to maintain participant lists and continuously update them when someone joins or leaves.
- **Complicated assignments:** Randomly assigning recipients becomes difficult when certain participants cannot be matched with one another.
- **Budget confusion:** Participants may have different expectations about how much they should spend.
- **Wishlist management:** Collecting and sharing gift preferences through separate messaging platforms becomes inconvenient.
- **Privacy concerns:** Secret Santa assignments should remain confidential, and participants should not accidentally discover someone else's recipient.
- **Changing group membership:** When participants drop out or organizers need to transfer responsibilities, the entire exchange can become difficult to manage.
- **Scattered information:** Group details, restrictions, budgets, and assignments often end up spread across multiple platforms.

SecretSantaSorted brings these workflows together into one application.

## 3. Our Solution

SecretSantaSorted provides a centralized platform where organizers and participants can manage the entire Secret Santa process.

Organizers can:

- Create Secret Santa groups.
- Configure group settings and gift budgets.
- Invite participants using group invitation codes.
- Monitor group membership.
- Manage participant restrictions.
- Organize the Secret Santa draw.
- Transfer organizer responsibilities.
- Manage and delete groups.

Participants can:

- Create an account and securely sign in.
- Join existing groups.
- Maintain their personal wishlists.
- Configure gifting restrictions.
- View their Secret Santa assignment when available.
- Participate in multiple exchanges.

The application is designed around one important principle:

**The exchange should be easy to organize without compromising the secrecy of the assignments.**

## 4. Key Features

### 4.1 User Authentication

The application uses Amazon Cognito for authentication.

Users can securely register, sign in, and access authenticated application functionality. Authentication tokens are used when communicating with protected backend APIs.

### 4.2 Group Creation and Management

Users can create groups for different Secret Santa exchanges.

Each group maintains its own configuration and participant information, allowing multiple independent exchanges to run on the platform.

### 4.3 Invitation-Based Membership

Organizers can invite other participants using group invitation codes.

Participants can use these codes to discover and join the appropriate exchange.

### 4.4 Budget Configuration

Groups can define spending expectations so participants have a common understanding of the exchange.

### 4.5 Private Wishlists

Participants can maintain wishlists to communicate their gift preferences without having to coordinate everything through external messaging platforms.

### 4.6 Gifting Restrictions

Some participants may not be suitable matches for one another.

The platform supports restrictions that can be considered during the assignment process.

### 4.7 Secret Santa Assignments

The application supports the Secret Santa assignment workflow, allowing participants to receive their designated recipients without exposing the complete assignment list to everyone.

### 4.8 Group Administration

Organizers can manage group membership and administrative responsibilities, including transferring organizer privileges and deleting groups.

### 4.9 Responsive User Experience

The frontend is designed to provide a modern application experience across different screen sizes, with dedicated interfaces for authentication, group management, and individual games or exchange workflows.

---

# PART 2 — How the application works

## 5. Application Workflow

SecretSantaSorted follows a straightforward workflow from account creation to the final assignment reveal.

### Step 1: Create an Account

Users register and authenticate through Amazon Cognito.

Once authenticated, they can access their dashboard and application features.

<p align="center">
  <img src="YOUR_SIGNUP_SCREENSHOT_HERE" alt="User Registration" width="90%" />
</p>

### Step 2: Create or Join a Group

Users can either create a new Secret Santa exchange or join an existing one using an invitation code.

When a group is created, its organizer can configure the exchange settings.

<p align="center">
  <img src="YOUR_GROUP_DASHBOARD_SCREENSHOT_HERE" alt="Group Dashboard" width="90%" />
</p>

### Step 3: Configure the Exchange

The organizer manages the group settings, including the exchange budget and other relevant preferences.

Participants can join the group and prepare their information before the draw.

### Step 4: Set Up Wishlists and Restrictions

Participants add items or gift ideas to their wishlists.

Where necessary, participants can also specify gifting restrictions so that unsuitable assignments can be avoided.

<p align="center">
  <img src="YOUR_WISHLIST_SCREENSHOT_HERE" alt="Wishlist Interface" width="90%" />
</p>

### Step 5: Organize the Draw

Once the group is ready, the organizer can initiate the assignment process.

The assignment workflow is designed to account for group membership and applicable restrictions.

### Step 6: Reveal Assignments

Participants can access their own assignments when they become available.

The application is designed to preserve the confidentiality of the exchange rather than exposing the complete recipient mapping to every participant.

<p align="center">
  <img src="YOUR_ASSIGNMENT_SCREENSHOT_HERE" alt="Secret Santa Assignment" width="90%" />
</p>

## 6. Application Architecture

SecretSantaSorted follows a serverless backend architecture using AWS.

The frontend communicates with backend APIs exposed through Amazon API Gateway. API Gateway forwards incoming requests to AWS Lambda, where application logic is executed.

Amazon DynamoDB stores the application's persistent data, while Amazon Cognito handles user authentication.

### High-Level Architecture

<p align="center">
  <img src="YOUR_ARCHITECTURE_DIAGRAM_HERE" alt="SecretSantaSorted Architecture" width="100%" />
</p>

The overall request flow is:

```text
                 USER
                   |
                   v
          NEXT.JS FRONTEND
                   |
                   v
             AWS AMPLIFY
                   |
                   v
            API GATEWAY
                   |
                   v
             AWS LAMBDA
             PYTHON 3.12
                   |
          +--------+--------+
          |                 |
          v                 v
      DYNAMODB           COGNITO
          |                 |
          v                 v
    APPLICATION DATA   AUTHENTICATION
```

The frontend handles the user experience, while the backend is responsible for processing requests, applying application rules, and interacting with AWS services.

## 7. Major Application Components

| Component | Responsibility |
|---|---|
| Frontend | User interface and application workflows |
| Authentication | User registration and sign-in |
| API Gateway | Backend API entry point |
| Lambda | Backend application logic |
| DynamoDB | Persistent application data |
| Cognito | Authentication and token management |
| Amplify | Frontend hosting and deployment |

## 8. Design Principles

The project was developed around several important engineering principles.

**Separation of concerns:** The frontend, backend, authentication layer, and database are separated into distinct components.

**Serverless execution:** Backend functionality runs through AWS Lambda rather than requiring continuously managed application servers.

**Managed authentication:** Amazon Cognito handles authentication-related functionality.

**Scalable data storage:** DynamoDB provides a managed NoSQL database for application data.

**Privacy:** User-specific information and assignments should only be exposed through the appropriate application workflows.

**Maintainability:** The backend is organized into separate modules for API handling, authentication, data access, and application services.

---

# PART 3 — Technology stack and AWS implementation

## 9. Technology Stack

SecretSantaSorted combines modern web development technologies with AWS-managed cloud services.

### Frontend

| Technology | Purpose |
|---|---|
| Next.js | Frontend framework |
| React | Component-based user interface |
| TypeScript | Type safety |
| CSS | Styling and responsive layouts |
| AWS Amplify Hosting | Frontend deployment |

### Backend

| Technology | Purpose |
|---|---|
| Python 3.12 | Backend programming language |
| AWS Lambda | Serverless execution |
| Amazon API Gateway | API exposure and request routing |
| Boto3 | AWS SDK for Python |
| PyJWT | JWT handling and verification |

### Database and Authentication

| Technology | Purpose |
|---|---|
| Amazon DynamoDB | NoSQL database |
| Amazon Cognito | User authentication |
| AWS IAM | Permissions and access management |

### Development and Deployment Tools

| Tool | Purpose |
|---|---|
| AWS CLI | AWS resource management and deployment |
| AWS SAM | Serverless infrastructure definition |
| Docker | Lambda-compatible dependency packaging |
| Git | Version control |
| GitHub | Source code collaboration |

## 10. AWS Services in Detail

### 10.1 Amazon DynamoDB

Amazon DynamoDB is the primary database used by SecretSantaSorted.

It provides managed NoSQL storage for the application's user information, group configuration, membership records, and assignment data.

We use four primary DynamoDB tables.

#### Users

Stores user-related information and application profile data.

#### Groups

Stores Secret Santa group information and configuration.

#### GroupMembers

Maintains the relationship between users and the groups they participate in.

#### Assignments

Stores information associated with Secret Santa assignments.

<p align="center">
  <img src="YOUR_DYNAMODB_SCREENSHOT_HERE" alt="DynamoDB Tables" width="100%" />
</p>

Using separate tables allows the application to organize different categories of data independently.

### 10.2 AWS Lambda

AWS Lambda runs the Python backend without requiring us to provision or manage traditional application servers.

The Lambda function processes incoming API requests and executes the application's business logic.

Our production backend uses:

- Runtime: Python 3.12
- Execution model: AWS Lambda
- Database integration: Boto3
- Authentication: Cognito JWT verification

This architecture allows backend functionality to execute on demand.

### 10.3 Amazon API Gateway

Amazon API Gateway acts as the entry point for frontend requests.

It exposes backend endpoints and forwards incoming requests to the Lambda function through a proxy integration.

The frontend communicates with the backend through the deployed API endpoint.

API Gateway also plays an important role in managing cross-origin requests through CORS configuration.

### 10.4 Amazon Cognito

Amazon Cognito provides the authentication layer.

It allows users to register and sign in without requiring us to implement password management and authentication infrastructure from scratch.

The application obtains authentication tokens through Cognito and uses them when accessing protected backend endpoints.

The backend validates the supplied access token before processing authenticated requests.

### 10.5 AWS Amplify

AWS Amplify is used for frontend hosting and deployment.

It provides a convenient way to deploy the Next.js application and maintain preview environments for development and testing.

This allows frontend changes to be reviewed independently while the backend is hosted on AWS Lambda.

### 10.6 AWS IAM

AWS IAM controls which AWS resources and operations the backend can access.

The Lambda execution role provides the permissions required for the backend to interact with the application's DynamoDB tables and other necessary AWS resources.

### 10.7 AWS SAM

AWS Serverless Application Model (SAM) is used to define the serverless infrastructure through a template.

The template describes resources and configuration required for the application, making infrastructure easier to understand and maintain.

### 10.8 Boto3

Boto3 is the AWS SDK for Python.

We use it within the Lambda backend to communicate with DynamoDB and perform database operations from Python code.

### 10.9 Docker

Docker was used to package Python dependencies in an environment compatible with AWS Lambda.

We used the AWS SAM Python 3.12 build image to ensure dependencies were packaged for the appropriate Linux runtime environment.

### 10.10 AWS CLI

The AWS CLI was used to interact directly with AWS resources.

It helped us inspect Lambda configuration, manage API Gateway settings, deploy backend code, and verify the status of production resources.

## 11. Backend Architecture

The backend is written in Python and organized into separate modules.

Its responsibilities include:

- Receiving and interpreting API requests.
- Validating authentication tokens.
- Processing group operations.
- Managing participant membership.
- Handling wishlist and restriction operations.
- Managing organizer responsibilities.
- Processing assignment-related workflows.
- Reading and writing application data in DynamoDB.
- Returning structured JSON responses.

The API handler acts as the entry point for incoming requests, while the service and data-access layers separate application logic from database operations.

### Backend Request Lifecycle

```text
Frontend Request
       |
       v
API Gateway
       |
       v
Lambda Handler
       |
       v
Request Validation
       |
       v
Authentication Check
       |
       v
Application Service
       |
       v
DynamoDB Operations
       |
       v
JSON Response
       |
       v
Frontend
```

## 12. Database Design

The application uses four main DynamoDB tables.

```text
                    SecretSantaSorted
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
        Users            Groups         GroupMembers
          |
          |
          +--------------------------+
                                     |
                                     v
                                Assignments
```

The tables represent separate logical entities in the application.

| Table | Stores |
|---|---|
| Users | User profiles |
| Groups | Group details and configuration |
| GroupMembers | Group participation and membership |
| Assignments | Secret Santa assignment information |

The backend uses Boto3 to perform the required database operations.

---

# PART 4 — API, authentication, security and development setup

## 13. API Overview

The backend exposes REST-style endpoints through Amazon API Gateway.

The API supports different operations for authentication, group management, membership, wishlists, restrictions, and assignments.

The following is a high-level overview of the API functionality.

| API Area | Purpose |
|---|---|
| Authentication | User profile initialization and related operations |
| Groups | Create and list groups |
| Group Lookup | Find groups using invitation information |
| Group Details | Retrieve information about a specific group |
| Membership | Join and leave groups |
| Group Settings | Update group configuration |
| Wishlists | Manage participant wishlists |
| Restrictions | Manage gifting restrictions |
| Draw | Manage the assignment process |
| Assignments | Access assignment information |
| Organizer Transfer | Transfer organizer responsibilities |
| Group Deletion | Delete a group |

### Example API Operations

```http
POST /auth/profile

POST /groups

GET /groups

GET /groups/lookup

GET /groups/{id}

POST /groups/{id}/transfer

DELETE /groups/{id}
```

The API also supports group-specific operations for membership, settings, wishlists, restrictions, draws, assignments, and participant management.

## 14. Authentication and Authorization

Security is an important part of SecretSantaSorted because the application handles private participant information and Secret Santa assignments.

Amazon Cognito is used to manage user authentication.

The authentication workflow follows this general structure:

1. A user registers or signs in through Cognito.
2. Cognito authenticates the user.
3. The frontend obtains the appropriate authentication token.
4. The frontend includes the token in authenticated API requests.
5. The backend verifies the token.
6. The backend processes the request only after the required authentication checks.

Example authenticated request:

```http
GET /groups
Authorization: Bearer <COGNITO_ACCESS_TOKEN>
Content-Type: application/json
```

The backend uses JWT verification to validate authenticated requests.

## 15. Security Considerations

The project considers several security requirements.

### Authentication

Authenticated operations require a valid access token.

### Authorization

Access to group-related information and administrative operations should be restricted according to the user's membership and role.

### Data Privacy

Wishlists and Secret Santa assignments are private application data and should only be accessible through the appropriate authorized workflows.

### IAM Permissions

AWS Lambda uses an IAM execution role to access the required AWS resources.

### CORS

The API is configured to allow requests from approved frontend origins.

### Environment Variables

Configuration such as table names and Cognito identifiers is provided through Lambda environment variables rather than being hardcoded throughout the backend.

### Secret Management

Sensitive credentials and tokens should not be committed to the Git repository.

## 16. Local Development Setup

Follow these steps to set up the project locally.

### Prerequisites

Install the following tools:

- Node.js
- npm
- Python 3.12
- Git
- Docker
- AWS CLI

You should also have access to the required AWS resources and Cognito configuration to run the complete application.

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Navigate into the project:

```bash
cd secret-santa-sorted
```

### Step 2: Set Up the Frontend

Navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the frontend environment variables according to the project's environment configuration.

Start the development server:

```bash
npm run dev
```

The application will normally be available at:

```text
http://localhost:3000
```

### Step 3: Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Activate it on Linux or macOS:

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### Step 4: Configure AWS

Configure AWS CLI:

```bash
aws configure
```

Provide the credentials and default region associated with your AWS environment.

The project uses the following backend environment variables:

```env
ASSIGNMENTS_TABLE=Assignments
GROUP_MEMBERS_TABLE=GroupMembers
GROUPS_TABLE=Groups
USERS_TABLE=Users

COGNITO_APP_CLIENT_ID=YOUR_COGNITO_APP_CLIENT_ID
COGNITO_USER_POOL_ID=YOUR_COGNITO_USER_POOL_ID

CORS_ORIGIN=YOUR_FRONTEND_ORIGIN
```

**Important:** These values are examples of configuration keys. Use the correct values from your own AWS environment.

Do not commit credentials or private configuration files.

### Step 5: Run the Application

Start the frontend:

```bash
cd frontend
npm run dev
```

The backend runs through the configured AWS Lambda environment when requests are sent to the deployed API.

---

# PART 5 — Deployment, collaboration and future improvements

## 17. Deployment Architecture

The application uses AWS-managed services to host the frontend and backend independently.

The frontend is deployed through AWS Amplify, while backend functionality runs through AWS Lambda and Amazon API Gateway.

DynamoDB stores application data, and Cognito manages authentication.

<p align="center">
  <img src="YOUR_DEPLOYMENT_ARCHITECTURE_HERE" alt="AWS Deployment Architecture" width="100%" />
</p>

## 18. Backend Deployment

The backend is deployed to AWS Lambda using a Python 3.12 runtime.

The general deployment process involves:

1. Preparing the backend source code.
2. Installing the required Python dependencies.
3. Packaging dependencies for the Lambda-compatible environment.
4. Creating a deployment ZIP.
5. Uploading the package to AWS Lambda.
6. Waiting for the function update to complete.
7. Verifying the Lambda configuration and deployment status.
8. Testing the API through API Gateway.

For dependency packaging, Docker can be used with the AWS SAM Python 3.12 build image.

Example dependency packaging command:

```powershell
docker run --rm --platform linux/amd64 `
  -v "${PWD}:/var/task" `
  public.ecr.aws/sam/build-python3.12:latest `
  pip install -r backend/requirements.txt -t build/
```

The backend source code must also be included in the deployment package.

After packaging, the ZIP can be uploaded using AWS CLI:

```powershell
aws lambda update-function-code `
  --function-name YOUR_LAMBDA_FUNCTION_NAME `
  --zip-file fileb://deployment.zip `
  --region YOUR_AWS_REGION
```

After the update, wait for the Lambda function to become available and verify its deployment status.

## 19. Frontend Deployment

The frontend is hosted through AWS Amplify.

The deployment workflow allows changes pushed to the configured Git branch to be built and published.

Amplify also supports preview environments, which are useful for reviewing frontend changes before they are integrated into the main application.

## 20. Version Control and Team Collaboration

Git and GitHub were used for collaborative development.

The project follows a branch-based workflow so that team members can work on separate features without continuously modifying the same branch.

A typical workflow looks like this:

```text
                  main
                    |
          +---------+---------+
          |         |         |
          v         v         v
       frontend  backend   feature
          |         |         |
          +---------+---------+
                    |
                    v
              Pull Request
                    |
                    v
               Code Review
                    |
                    v
              Merge to Main
```

### Suggested Development Workflow

1. Pull the latest changes from the main branch.
2. Create a separate feature branch.
3. Implement the assigned feature.
4. Test changes locally.
5. Commit the changes with a descriptive message.
6. Push the branch to GitHub.
7. Open a pull request.
8. Review and merge the changes.

Example commands:

```bash
git checkout main

git pull origin main

git checkout -b feature/your-feature-name

git add .

git commit -m "feat: implement your feature"

git push origin feature/your-feature-name
```

## 21. Challenges and Engineering Learnings

Building SecretSantaSorted involved more than simply creating a frontend and connecting it to a database.

We had to coordinate several independent AWS services and ensure that they worked together correctly.

Some of the important challenges included:

### Integrating AWS Services

Connecting API Gateway, Lambda, DynamoDB, and Cognito required careful configuration across the services.

### Authentication and Protected APIs

Ensuring that authenticated frontend requests were correctly validated by the backend required understanding Cognito tokens and JWT verification.

### Lambda Dependency Packaging

Python dependencies need to be compatible with the Lambda runtime environment. We used Docker and the AWS SAM Python 3.12 build image to package dependencies in a compatible environment.

### CORS Configuration

The frontend and backend are deployed separately, so cross-origin requests needed to be configured correctly.

We had to ensure that the correct frontend origins, headers, and HTTP methods were allowed.

### Deployment and Debugging

We learned to inspect Lambda configuration, verify deployment status, troubleshoot API integration issues, and distinguish between frontend errors, API Gateway behavior, and backend handler responses.

### Collaborative Development

Working across frontend, backend, and infrastructure required coordination through Git branches, pull requests, and integration testing.

These challenges gave us practical experience with cloud architecture, serverless development, deployment workflows, and debugging distributed application components.

## 22. Future Improvements

SecretSantaSorted provides a foundation that can be extended with additional functionality.

Some possible future improvements include:

- More advanced assignment constraints and matching logic.
- Automated notifications for participants.
- Email reminders before exchange deadlines.
- Improved group analytics and administration.
- More detailed audit logs for organizer actions.
- Additional customization options for Secret Santa exchanges.
- Enhanced accessibility and mobile experience.
- More comprehensive automated testing.
- Better observability through centralized logging and monitoring.

## 23. Project Structure

The project separates the frontend and backend into independent application components.

A simplified representation:

```text
secret-santa-sorted/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── public/
│   ├── styles/
│   ├── types/
│   ├── package.json
│   └── ...
│
├── backend/
│   ├── api/
│   │   └── handler.py
│   ├── auth/
│   ├── repositories/
│   ├── services/
│   ├── requirements.txt
│   └── ...
│
├── README.md
└── ...
```

The exact directory structure may evolve as the application grows.

## 24. Team

SecretSantaSorted was developed collaboratively by a team of contributors.

Each member contributed to different aspects of the application, including frontend development, backend implementation, AWS infrastructure, authentication, integration, and deployment.

| Team Member | Contribution |
|---|---|
| Team Leader | Backend architecture and core application logic |
| Second Member | Frontend development, integration, and AWS deployment |
| Third Member | Infrastructure, integration, and testing |

## 25. Acknowledgements

We would like to thank the organizers of the AWS Winter Hacks challenge for providing the opportunity to build and deploy a real-world application using AWS technologies.

The project helped us gain practical experience with serverless architecture, cloud infrastructure, authentication, NoSQL databases, API development, and collaborative software engineering.

## 26. Final Note

SecretSantaSorted started with a simple idea: make organizing Secret Santa exchanges easier.

Through this project, we explored how modern frontend technologies and AWS-managed services can be combined to build a complete application without maintaining traditional backend servers.

From authentication and database design to API development and deployment, the project gave us hands-on experience building a cloud-backed application from the ground up.

**Less coordination. More celebration. Let SecretSantaSorted handle the exchange.** 🎅

---

<p align="center">
  Made with ❤️ and AWS
</p>
