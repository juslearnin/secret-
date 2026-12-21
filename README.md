
# 🎅 SecretSantaSorted

### Making Secret Santa exchanges simpler, smarter, and more fun.

<p align="center">
  <img width="100%" src="https://github.com/user-attachments/assets/9f6ff1f5-e1cf-45fe-a0db-3ec2e04207de" alt="SecretSantaSorted Project Preview" />
</p>

<p align="center">
  <strong>A modern, secure, and serverless Secret Santa management platform built with Next.js, Python, and AWS.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-Next.js-black?style=for-the-badge&logo=next.js" />
  <img src="https://img.shields.io/badge/Backend-Python-blue?style=for-the-badge&logo=python" />
  <img src="https://img.shields.io/badge/Cloud-AWS-orange?style=for-the-badge&logo=amazonaws" />
  <img src="https://img.shields.io/badge/Database-DynamoDB-blue?style=for-the-badge&logo=amazondynamodb" />
  <img src="https://img.shields.io/badge/Auth-Amazon%20Cognito-orange?style=for-the-badge&logo=amazonaws" />
</p>

<p align="center">
  <a href="https://youtu.be/wEsHpS6_8sQ?si=dxgt1sZjsesvf9Wn"><strong>▶ Watch the Project Demo</strong></a>
</p>

---

# PART 1 — PROJECT OVERVIEW

## 1. Introduction

Secret Santa is one of the most enjoyable ways to celebrate the holiday season with friends, family, classmates, and colleagues. However, organizing an exchange, especially across larger groups, can quickly become complicated.

Coordinating participants, collecting wishlists, setting budgets, managing restrictions, assigning recipients, and keeping every assignment secret often involves spreadsheets, messaging groups, and manual coordination.

**SecretSantaSorted** was built to solve this problem.

SecretSantaSorted is a full-stack Secret Santa management platform that brings the entire exchange process into one place. Organizers can create groups, configure exchange settings, invite participants, manage membership, and conduct Secret Santa draws. Participants can join groups, maintain personal wishlists, specify gifting restrictions, and access their assignments.

The platform combines a modern web interface with a Python-based serverless backend deployed on Amazon Web Services.

Our objective is simple:

**Make organizing Secret Santa effortless, while keeping the magic and secrecy of the exchange intact.**

## 2. The Problem

Traditional Secret Santa exchanges often rely on manual coordination.

Some of the common challenges include:

- **Manual participant management:** Organizers have to maintain participant lists and continuously update them when someone joins or leaves.
- **Complicated assignments:** Randomly assigning recipients becomes difficult when certain participants cannot be matched with one another.
- **Budget confusion:** Participants may have different expectations about how much they should spend.
- **Wishlist management:** Collecting and sharing gift preferences through separate messaging platforms becomes inconvenient.
- **Privacy concerns:** Secret Santa assignments should remain confidential, and participants should not accidentally discover someone else's recipient.
- **Changing group membership:** When participants drop out or organizers need to transfer responsibilities, the exchange can become difficult to manage.
- **Scattered information:** Group details, budgets, restrictions, and assignments often end up spread across multiple platforms.

SecretSantaSorted brings these workflows together into one centralized application.

## 3. Our Solution

SecretSantaSorted provides a centralized platform where organizers and participants can manage the entire Secret Santa process.

Organizers can:

- Create Secret Santa groups.
- Configure group settings and gift budgets.
- Invite participants using group invitation codes.
- Monitor group membership and participant counts.
- Manage participant restrictions.
- Organize the Secret Santa draw.
- Transfer organizer responsibilities.
- Manage and delete groups.

Participants can:

- Create an account and securely sign in.
- Join existing groups.
- Maintain personal wishlists.
- Configure gifting restrictions.
- View their Secret Santa assignment when available.
- Participate in multiple exchanges.

The platform is designed around one important principle:

**The exchange should be easy to organize without compromising the secrecy of the assignments.**

## 4. Key Features

### 4.1 Authentication and User Profiles

The application uses Amazon Cognito for authentication.

Users can register, sign in, and access authenticated application functionality. Authentication tokens are used when communicating with protected backend APIs.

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

### 4.9 Modern User Experience

The frontend is designed to provide a modern application experience across different screen sizes, with dedicated interfaces for authentication, group management, and exchange workflows.

---

# PART 2 — PRODUCT EXPERIENCE AND APPLICATION ARCHITECTURE

## 5. Application Screenshots

Here are some screenshots from the SecretSantaSorted application.

<p align="center">
  <img width="100%" src="https://github.com/user-attachments/assets/9f6ff1f5-e1cf-45fe-a0db-3ec2e04207de" alt="SecretSantaSorted Interface 1" />
</p>

<p align="center">
  <img width="100%" src="https://github.com/user-attachments/assets/3b9fb9b3-d808-45fa-b12f-b60501e7bde6" alt="SecretSantaSorted Interface 2" />
</p>

<p align="center">
  <img width="100%" src="https://github.com/user-attachments/assets/e5c80672-6c19-48cf-b9a0-d50942efc714" alt="SecretSantaSorted Interface 3" />
</p>

<p align="center">
  <img width="100%" src="https://github.com/user-attachments/assets/1960fe76-c7e9-4445-b619-d587fabde011" alt="SecretSantaSorted Interface 4" />
</p>

<p align="center">
  <img width="100%" src="https://github.com/user-attachments/assets/ec7edaf7-e79b-47cd-bd96-598837952af2" alt="SecretSantaSorted Interface 5" />
</p>

<p align="center">
  <img width="365" src="https://github.com/user-attachments/assets/46225891-8484-4f57-a2f6-fb6f7e0b8550" alt="SecretSantaSorted Interface 6" />
</p>

## 6. Project Demo

Want to see SecretSantaSorted in action?

<p align="center">
  <a href="https://youtu.be/wEsHpS6_8sQ?si=dxgt1sZjsesvf9Wn">
    <img src="https://img.youtube.com/vi/wEsHpS6_8sQ/maxresdefault.jpg" width="100%" alt="SecretSantaSorted Video Demonstration" />
  </a>
</p>

<p align="center">
  <a href="https://youtu.be/wEsHpS6_8sQ?si=dxgt1sZjsesvf9Wn">
    <strong>▶ Watch the full SecretSantaSorted demonstration on YouTube</strong>
  </a>
</p>

## 7. How the Application Works

SecretSantaSorted follows a straightforward workflow, from account creation to the final assignment reveal.

### Step 1: Create an Account

Users register and authenticate through Amazon Cognito.

Once authenticated, they can access their dashboard and application features.

### Step 2: Create or Join a Group

Users can either create a new Secret Santa exchange or join an existing one using an invitation code.

When a group is created, its organizer can configure the exchange settings.

### Step 3: Configure the Exchange

The organizer manages group settings, including the exchange budget and other relevant preferences.

Participants can join the group and prepare their information before the draw.

### Step 4: Set Up Wishlists and Restrictions

Participants add gift ideas to their wishlists.

Where necessary, participants can also specify gifting restrictions so that unsuitable assignments can be avoided.

### Step 5: Organize the Draw

Once the group is ready, the organizer can initiate the assignment process.

The assignment workflow is designed to account for group membership and applicable restrictions.

### Step 6: Reveal Assignments

Participants can access their own assignments when they become available.

The application is designed to preserve the confidentiality of the exchange rather than exposing the complete recipient mapping to every participant.

## 8. Application Architecture

SecretSantaSorted follows a serverless backend architecture using AWS.

The frontend communicates with backend APIs exposed through Amazon API Gateway. API Gateway forwards incoming requests to AWS Lambda, where application logic is executed.

Amazon DynamoDB stores the application's persistent data, while Amazon Cognito handles user authentication.

### High-Level Architecture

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
        APPLICATION DATA    AUTHENTICATION
```

The frontend handles the user experience, while the backend is responsible for processing requests, applying application rules, and interacting with AWS services.

## 9. Major Application Components

| Component | Responsibility |
|---|---|
| Next.js Frontend | User interface and application workflows |
| Amazon Cognito | Authentication and token management |
| Amazon API Gateway | Backend API entry point |
| AWS Lambda | Backend application logic |
| Amazon DynamoDB | Persistent application data |
| AWS Amplify | Frontend hosting and deployment |
| AWS IAM | Permissions and access management |

## 10. Design Principles

The project was developed around several engineering principles.

**Separation of concerns:** The frontend, backend, authentication layer, and database are separated into distinct components.

**Serverless execution:** Backend functionality runs through AWS Lambda rather than requiring continuously managed application servers.

**Managed authentication:** Amazon Cognito handles authentication-related functionality.

**Scalable data storage:** DynamoDB provides a managed NoSQL database for application data.

**Privacy:** User-specific information and assignments should only be exposed through appropriate authorized workflows.

**Maintainability:** The backend is organized into separate modules for API handling, authentication, data access, and application services.

---

# PART 3 — TECHNOLOGY STACK AND AWS IMPLEMENTATION

## 11. Technology Stack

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

## 12. AWS Services in Detail

### 12.1 Amazon DynamoDB

Amazon DynamoDB is the primary database used by SecretSantaSorted.

It provides managed NoSQL storage for the application's user information, group configuration, membership records, and assignment data.

We use four primary DynamoDB tables.

| Table | Responsibility |
|---|---|
| Users | Stores user-related profile information |
| Groups | Stores Secret Santa group information and configuration |
| GroupMembers | Maintains group membership records |
| Assignments | Stores information associated with Secret Santa assignments |

Using separate tables allows the application to organize different categories of data independently.

### 12.2 AWS Lambda

AWS Lambda runs the Python backend without requiring us to provision or manage traditional application servers.

The Lambda function processes incoming API requests and executes the application's business logic.

Our production backend uses:

- Runtime: Python 3.12
- Execution model: AWS Lambda
- Database integration: Boto3
- Authentication: Cognito JWT verification

This architecture allows backend functionality to execute on demand.

### 12.3 Amazon API Gateway

Amazon API Gateway acts as the entry point for frontend requests.

It exposes backend endpoints and forwards incoming requests to the Lambda function through a proxy integration.

The frontend communicates with the backend through the deployed API endpoint.

API Gateway also plays an important role in managing cross-origin requests through CORS configuration.

### 12.4 Amazon Cognito

Amazon Cognito provides the authentication layer.

It allows users to register and sign in without requiring us to build password management and authentication infrastructure from scratch.

The application obtains authentication tokens through Cognito and uses them when accessing protected backend endpoints.

The backend validates the supplied access token before processing authenticated requests.

### 12.5 AWS Amplify

AWS Amplify is used for frontend hosting and deployment.

It provides a convenient way to deploy the Next.js application and maintain preview environments for development and testing.

This allows frontend changes to be reviewed independently while the backend is hosted on AWS Lambda.

### 12.6 AWS IAM

AWS IAM controls which AWS resources and operations the backend can access.

The Lambda execution role provides the permissions required for the backend to interact with the application's DynamoDB tables and other necessary AWS resources.

### 12.7 AWS SAM

AWS Serverless Application Model (SAM) is used to define the serverless infrastructure through a template.

The template describes resources and configuration required for the application, making infrastructure easier to understand and maintain.

### 12.8 Boto3

Boto3 is the AWS SDK for Python.

We use it within the Lambda backend to communicate with DynamoDB and perform database operations from Python code.

### 12.9 Docker

Docker was used to package Python dependencies in an environment compatible with AWS Lambda.

We used the AWS SAM Python 3.12 build image to ensure dependencies were packaged for the appropriate Linux runtime environment.

### 12.10 AWS CLI

The AWS CLI was used to interact directly with AWS resources.

It helped us inspect Lambda configuration, manage API Gateway settings, deploy backend code, and verify the status of production resources.

## 13. Backend Architecture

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

## 14. Database Design

The application uses four main DynamoDB tables.

```text
                 SecretSantaSorted
                        |
        +---------------+---------------+
        |               |               |
        v               v               v
      Users            Groups       GroupMembers
                                         |
                                         v
                                    Assignments
```

The tables represent separate logical entities in the application.

The backend uses Boto3 to perform the required database operations.

---

# PART 4 — API, AUTHENTICATION, SECURITY AND DEVELOPMENT

## 15. API Overview

The backend exposes REST-style endpoints through Amazon API Gateway.

The API supports different operations for authentication, group management, membership, wishlists, restrictions, and assignments.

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

## 16. Authentication and Authorization

Security is an important part of SecretSantaSorted because the application handles private participant information and Secret Santa assignments.

Amazon Cognito is used to manage user authentication.

The authentication workflow follows this general structure:

1. A user registers or signs in through Cognito.
2. Cognito authenticates the user.
3. The frontend obtains the appropriate authentication token.
4. The frontend includes the token in authenticated API requests.
5. The backend verifies the token.
6. The backend processes the request after the required authentication checks.

Example authenticated request:

```http
GET /groups
Authorization: Bearer <COGNITO_ACCESS_TOKEN>
Content-Type: application/json
```

The backend uses JWT verification to validate authenticated requests.

## 17. Security Considerations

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

## 18. Local Development Setup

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
git clone https://github.com/juslearnin/secret-.git
```

Navigate into the project:

```bash
cd secret-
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

These are examples of configuration keys. Use the correct values from your own AWS environment.

Do not commit credentials or private configuration files.

### Step 5: Run the Application

Start the frontend:

```bash
cd frontend
npm run dev
```

The backend runs through the configured AWS Lambda environment when requests are sent to the deployed API.

---

# PART 5 — DEPLOYMENT, COLLABORATION AND FUTURE IMPROVEMENTS

## 19. Deployment Architecture

The application uses AWS-managed services to host the frontend and backend independently.

The frontend is deployed through AWS Amplify, while backend functionality runs through AWS Lambda and Amazon API Gateway.

DynamoDB stores application data, and Cognito manages authentication.

### Deployment Flow

```text
              GitHub Repository
                      |
             +--------+--------+
             |                 |
             v                 v
        FRONTEND CODE      BACKEND CODE
             |                 |
             v                 v
       AWS AMPLIFY       DOCKER BUILD
             |                 |
             v                 v
       DEPLOYED UI       LAMBDA PACKAGE
                               |
                               v
                         AWS LAMBDA
                               |
                               v
                         API GATEWAY
                               |
                    +----------+----------+
                    |                     |
                    v                     v
                DYNAMODB               COGNITO
```

## 20. Backend Deployment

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

## 21. Frontend Deployment

The frontend is hosted through AWS Amplify.

The deployment workflow allows changes pushed to the configured Git branch to be built and published.

Amplify also supports preview environments, which are useful for reviewing frontend changes before they are integrated into the main application.

## 22. Version Control and Team Collaboration

Git and GitHub were used for collaborative development.

The project follows a branch-based workflow so that team members can work on separate features without continuously modifying the same branch.

A typical workflow looks like this:

```text
                     main
                       |
           +-----------+-----------+
           |           |           |
           v           v           v
        frontend    backend     feature
           |           |           |
           +-----------+-----------+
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

## 23. Challenges and Engineering Learnings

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

## 24. Future Improvements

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

## 25. Project Structure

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

## 26. Team

SecretSantaSorted was developed collaboratively by a team of contributors.

Each member contributed to different aspects of the application, including frontend development, backend implementation, AWS infrastructure, authentication, integration, and deployment.

| Team Member | Contribution |
|---|---|
| Team Leader | Backend architecture and core application logic |
| Second Member | Frontend development, integration, and AWS deployment |
| Third Member | Infrastructure, integration, and testing |

## 27. Acknowledgements

We would like to thank the organizers of the AWS Winter Hacks challenge for providing the opportunity to build and deploy a real-world application using AWS technologies.

The project helped us gain practical experience with serverless architecture, cloud infrastructure, authentication, NoSQL databases, API development, and collaborative software engineering.

## 28. Final Note

SecretSantaSorted started with a simple idea: make organizing Secret Santa exchanges easier.

Through this project, we explored how modern frontend technologies and AWS-managed services can be combined to build a complete application without maintaining traditional backend servers.

From authentication and database design to API development and deployment, the project gave us hands-on experience building a cloud-backed application from the ground up.

**Less coordination. More celebration. Let SecretSantaSorted handle the exchange.** 🎅

---

<p align="center">
  Made with ❤️ and AWS
</p>
