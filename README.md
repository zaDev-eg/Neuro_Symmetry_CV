# Neuro-Symmetry CV

An educational computer-vision project for analyzing facial symmetry.
The project combines a browser-based frontend, a FastAPI backend, and a
Jupyter Notebook workflow for data preparation, feature extraction,
model training, evaluation, and exporting browser-ready models.

> **Important:** This is an educational prototype, not a clinically
> validated medical tool. Its outputs must not be used for diagnosis or
> treatment decisions.

## Table of Contents

-   [Project Overview](#project-overview)
-   [Main Components](#main-components)
-   [Technology Stack](#technology-stack)
-   [Requirements](#requirements)
-   [Clone the Repository](#clone-the-repository)
-   [Environment Setup](#environment-setup)
    -   [macOS and Linux](#macos-and-linux)
    -   [Windows PowerShell](#windows-powershell)
-   [Install Dependencies](#install-dependencies)
-   [Configure Environment Variables](#configure-environment-variables)
-   [Run the Project](#run-the-project)
    -   [1. Start the Backend](#1-start-the-backend)
    -   [2. Start the Frontend](#2-start-the-frontend)
-   [Useful URLs](#useful-urls)
-   [API Documentation](#api-documentation)
-   [Machine-Learning Notebook and
    Dataset](#machine-learning-notebook-and-dataset)
-   [Database and Optional Services](#database-and-optional-services)
-   [Troubleshooting](#troubleshooting)
-   [Project Structure](#project-structure)
-   [Development Notes](#development-notes)

## Project Overview

Neuro-Symmetry CV is designed as an educational facial-symmetry analysis
platform. It provides:

-   A web-based interface served locally by a lightweight Python HTTP
    server.
-   A FastAPI backend for application functionality and patient/session
    records.
-   A single-clinician account configuration, initialized from
    environment variables.
-   A machine-learning workflow in a Jupyter Notebook.
-   Browser-ready model assets stored in the `models/` directory.

The backend uses SQLite by default. PostgreSQL and Redis are optional
integrations.

## Main Components

  -----------------------------------------------------------------------
  Component               Location                Purpose
  ----------------------- ----------------------- -----------------------
  Backend API             `app/`                  FastAPI application,
                                                  authentication,
                                                  database access, and
                                                  API routes

  Frontend                `frontend/`             Browser interface and
                                                  local static-file
                                                  server

  ML notebook             `notebooks/`            Data preparation,
                                                  feature extraction,
                                                  training, evaluation,
                                                  and export

  Runtime models          `models/`               Model assets used by
                                                  the application

  Data                    `data/`                 Project data and
                                                  dataset-related files

  Dataset downloader      `download_yfp.py`       Dataset download helper

  Dependencies            `requirements.txt`      Python packages
                                                  required by the project
  -----------------------------------------------------------------------

## Technology Stack

-   **Language:** Python 3.12
-   **Backend:** FastAPI, Uvicorn
-   **Data and validation:** SQLModel, SQLAlchemy, Pydantic Settings
-   **Database:** SQLite by default; PostgreSQL supported
-   **Async database drivers:** aiosqlite, asyncpg
-   **Authentication/security:** PyJWT, Passlib, ItsDangerous
-   **Optional cache/service:** Redis
-   **Frontend server:** Python standard-library `http.server`
    implementation
-   **Computer vision / ML:** OpenCV, MediaPipe, NumPy, Pandas,
    Matplotlib, scikit-learn, Joblib
-   **Notebook and dataset tools:** Jupyter, Kaggle, KaggleHub

## Requirements

Install the following before starting:

-   Git
-   Python **3.12**
-   A terminal (Terminal on macOS/Linux or PowerShell on Windows)
-   A modern web browser

PostgreSQL and Redis are optional for the default local setup.

Check installed versions:

``` bash
git --version
python3.12 --version
```

On Windows, use:

``` powershell
git --version
py -3.12 --version
```

## Clone the Repository

Run these commands in the directory where you want the project folder to
be created:

``` bash
git clone https://github.com/zaDev-eg/Neuro_Symmetry_CV.git
cd Neuro_Symmetry_CV
```

If you already cloned the repository, enter its directory:

``` bash
cd path/to/Neuro_Symmetry_CV
```

## Environment Setup

Create a virtual environment named `.venv` in the project root. Python
3.12 is recommended.

### macOS and Linux

Create the environment:

``` bash
python3.12 -m venv .venv
```

Activate it:

``` bash
source .venv/bin/activate
```

Verify the selected interpreter:

``` bash
python --version
which python
```

Deactivate it when you finish:

``` bash
deactivate
```

### Windows PowerShell

Create the environment:

``` powershell
py -3.12 -m venv .venv
```

Activate it:

``` powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation because script execution is disabled,
use this command for the current PowerShell process only, then activate
again:

``` powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Verify the selected interpreter:

``` powershell
python --version
where.exe python
```

Deactivate it:

``` powershell
deactivate
```

### Windows Command Prompt (CMD)

Create the environment:

``` cmd
py -3.12 -m venv .venv
```

Activate it:

``` cmd
.venv\Scripts\activate.bat
```

Deactivate it:

``` cmd
deactivate
```

## Install Dependencies

Make sure the virtual environment is activated and that your terminal is
in the repository root.

Upgrade pip:

``` bash
python -m pip install --upgrade pip
```

Install all project dependencies:

``` bash
python -m pip install -r requirements.txt
```

Check installed packages:

``` bash
python -m pip check
```

If installation fails, confirm that Python 3.12 is active and that the
virtual environment is activated. Some computer-vision packages may
depend on platform-specific wheels.

## Configure Environment Variables

The backend requires a local environment file.

### 1. Create `.env`

**macOS / Linux:**

``` bash
cp app/.env.example app/.env
```

**Windows PowerShell:**

``` powershell
Copy-Item app/.env.example app/.env
```

**Windows CMD:**

``` cmd
copy app\.env.example app\.env
```

### 2. Edit `app/.env`

Open the file in your preferred editor and set the required values:

``` env
DOCTOR_NAME=Doctor Name
DOCTOR_EMAIL=doctor@example.com
DOCTOR_PASSWORD=ReplaceWithAStrongPassword
JWT_SECRET_KEY=ReplaceWithALongRandomSecret
CORS_ORIGINS=http://localhost:5500,http://127.0.0.1:5500
POSTGRES_PASSWORD=
REDIS_URL=redis://localhost:6379/0
```

Replace the example clinician name, email, password, and JWT secret with
your own local values. Do not commit real credentials or secret keys to
GitHub.

Generate a random JWT secret using:

``` bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Copy the generated value into `JWT_SECRET_KEY` in `app/.env`.

**Configuration notes:**

-   `DOCTOR_EMAIL` and `DOCTOR_PASSWORD` are required by the backend
    settings.
-   `DOCTOR_NAME` sets the clinician display name.
-   Keep `POSTGRES_PASSWORD` blank for the default SQLite setup, unless
    you have configured PostgreSQL and updated the corresponding
    database settings.
-   Redis is optional; the application includes a fallback when Redis is
    unavailable.
-   Keep `app/.env` private. Never publish passwords, tokens, or secret
    keys.

## Run the Project

Run the backend and frontend in **two separate terminal windows**. Keep
both processes running while using the application.

Before running either command, make sure each terminal is located at the
repository root and has the virtual environment activated.

### 1. Start the Backend

In Terminal 1:

``` bash
# macOS / Linux
source .venv/bin/activate

# Windows PowerShell
.\.venv\Scripts\Activate.ps1

# Start the API (same command on all operating systems)
python -m uvicorn app.src.main:app --host 127.0.0.1 --port 8001
```

On startup, the application initializes its database tables and ensures
that the configured clinician account is available.

The backend listens at:

``` text
http://127.0.0.1:8001
```

### 2. Start the Frontend

Open **Terminal 2**. Navigate to the repository root, then activate the
same virtual environment.

macOS / Linux:

``` bash
cd path/to/Neuro_Symmetry_CV
source .venv/bin/activate
python frontend/server.py
```

Windows PowerShell:

``` powershell
cd path\to\Neuro_Symmetry_CV
.\.venv\Scripts\Activate.ps1
python frontend\server.py
```

Windows CMD:

``` cmd
cd path\to\Neuro_Symmetry_CV
.venv\Scripts\activate.bat
python frontend\server.py
```

The frontend server listens at:

``` text
http://localhost:5500
```

Open that address in your browser to access the login page.

## Useful URLs

  Service                          URL
  -------------------------------- -----------------------------------------
  Frontend login                   http://localhost:5500
  Frontend presentation            http://localhost:5500/presentation.html
  Backend root / health response   http://127.0.0.1:8001
  FastAPI Swagger UI               http://127.0.0.1:8001/docs
  FastAPI ReDoc                    http://127.0.0.1:8001/redoc

## API Documentation

When the backend is running, use the interactive Swagger documentation:

``` text
http://127.0.0.1:8001/docs
```

The API routers are mounted under:

-   `/api/v1/users`
-   `/api/v1/clinic`

The frontend login page sends authentication requests to the backend API
at `http://127.0.0.1:8001/api/v1` by default.

## Machine-Learning Notebook and Dataset

The notebook workflow is located at:

``` text
notebooks/facial_asymmetry_full.ipynb
```

It covers the machine-learning workflow, including data preparation,
feature extraction, training, evaluation, and exporting model assets for
browser use.

The project includes runtime model assets in `models/`, so running the
web application does not normally require retraining the models.

To reproduce the notebook workflow:

1.  Install the project requirements.
2.  Obtain and prepare the required YFP dataset.
3.  Configure any required Kaggle credentials if the dataset download
    workflow requires them.
4.  Open the notebook using Jupyter:

``` bash
jupyter notebook
```

5.  Open `notebooks/facial_asymmetry_full.ipynb` and follow its cells in
    order.

The dataset is separate from the application runtime. Dataset
availability, download permissions, and storage requirements may vary.

## Database and Optional Services

### SQLite (default)

The project is configured to use SQLite by default. For a basic local
run, you do not need to install or start PostgreSQL.

### PostgreSQL (optional)

The project includes PostgreSQL support through `asyncpg`. If you choose
PostgreSQL, install and run PostgreSQL, create the required database,
and configure the project's database settings and credentials before
starting the backend.

Do not assume that setting `POSTGRES_PASSWORD` alone is sufficient: the
database host, database name, username, and connection configuration
must also match your PostgreSQL setup.

### Redis (optional)

The project has Redis integration and an in-memory fallback. For the
basic local setup, Redis does not need to be running. If you configure
Redis, make sure the `REDIS_URL` in `app/.env` points to the Redis
instance you intend to use.

## Troubleshooting

### 1. `DOCTOR_EMAIL` or `DOCTOR_PASSWORD` is missing

Example error:

``` text
ValidationError: 2 validation errors for DoctorSettings
DOCTOR_EMAIL
DOCTOR_PASSWORD
```

**Solution:**

-   Confirm that `app/.env` exists.
-   Confirm that `DOCTOR_EMAIL` and `DOCTOR_PASSWORD` are defined in it.
-   Make sure you created `app/.env` from `app/.env.example`.
-   Restart the backend after editing the file.

### 2. `No module named ...`

The dependencies may not be installed in the active virtual environment.

``` bash
# Activate the environment first, then run:
python -m pip install -r requirements.txt
python -m pip check
```

Also verify that the correct interpreter is active:

``` bash
python --version
```

### 3. `Address already in use`

Another process may already be using port `8001` or `5500`. Stop the
other process or configure a different port consistently.

### 4. Frontend opens but cannot connect to the backend

-   Confirm that the backend is running on port `8001`.
-   Confirm that the frontend is running on port `5500`.
-   Check the browser's developer console for API/network errors.
-   Confirm that `CORS_ORIGINS` includes the frontend origin:

``` env
CORS_ORIGINS=http://localhost:5500,http://127.0.0.1:5500
```

### 5. Login does not work

-   Confirm that `DOCTOR_EMAIL` and `DOCTOR_PASSWORD` in `app/.env` are
    the credentials you are entering.
-   Check the backend terminal for authentication or database errors.
-   Restart the backend after changing environment variables.

### 6. Computer-vision package installation errors

-   Confirm Python 3.12 is active.
-   Upgrade pip.
-   Install dependencies from the activated virtual environment.
-   Read the full installation error because OpenCV and MediaPipe may
    have platform-specific compatibility requirements.

## Project Structure

``` text
Neuro_Symmetry_CV/
│
├── app/
│   ├── src/
│   │   └── main.py
│   ├── database/
│   ├── utils/
│   └── .env.example
│
├── frontend/
│   ├── server.py
│   ├── login.html
│   └── ...
│
├── models/
├── notebooks/
│   └── facial_asymmetry_full.ipynb
│
├── data/
├── outputs/
├── download_yfp.py
├── requirements.txt
├── start.bat
└── README.md
```

Some subdirectories and generated files may differ as the project
evolves.

## Development Notes

-   Use Python 3.12 for the most reproducible setup.
-   Run the backend and frontend in separate terminals.
-   Do not commit `.env`, virtual environments, local databases, or
    private credentials.
-   The Windows `start.bat` helper is intended for Windows and is not a
    macOS/Linux startup script.
-   For normal application usage, start the backend and frontend; the
    notebook is only needed when working on the ML pipeline or
    rebuilding model assets.
-   This project is intended for educational and development purposes
    only and is not a clinically validated medical system.
