# DSAI 203 — Part 1: Render Deployment Guide

This guide covers only the minimum deployment preparation for the existing team dashboard.

## Scope and ownership

- **Part 1:** Original Part 1 routes, JavaScript, CSS, HTML, and database queries are preserved. The only existing-code change is the minimal startup adjustment in `app.py` so the Flask app can bind to Render's public interface and `PORT`.
- **Part 2:** All original Part 2 files are preserved byte-for-byte. No Part 2 code, HTML, CSS, or JavaScript is changed.
- **Part 3:** All original Part 3 files are preserved byte-for-byte.
- **Database:** `zewail_dashboard.db` is preserved byte-for-byte and remains bundled with the application. The dashboard reads it; no database-writing feature is added.

New deployment support files:
- `requirements.txt` — Flask and Gunicorn dependencies.
- `.gitignore` — prevents local virtual environments, caches, and local secrets from being committed.
- `PART1_Render_Deployment_Guide.md` — this Part 1 deployment guide.

## A. Test locally first (Windows)

1. Extract the project ZIP into a normal folder, for example `Desktop\DSAI203_PART1_Render_Deployment`.
2. Open that folder in VS Code.
3. Open **Terminal > New Terminal**. Make sure the terminal is inside the folder that contains `app.py`.
4. Create a virtual environment:

   ```powershell
   py -m venv .venv
   ```

5. Activate it:

   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

   If PowerShell blocks activation, run this once in the current terminal, then activate again:

   ```powershell
   Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
   .\.venv\Scripts\Activate.ps1
   ```

6. Install dependencies:

   ```powershell
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

7. Start Flask:

   ```powershell
   python app.py
   ```

8. Open `http://127.0.0.1:5000/` in your browser.
9. Check the health endpoint: `http://127.0.0.1:5000/health`.
10. Test Part 1 APIs:
    - `http://127.0.0.1:5000/api/part1/schools`
    - `http://127.0.0.1:5000/api/part1/terms`
    - `http://127.0.0.1:5000/api/part1/enrollment`
11. Test Part 3 APIs:
    - `http://127.0.0.1:5000/api/part3/schools`
    - `http://127.0.0.1:5000/api/part3/scatter`
    - `http://127.0.0.1:5000/api/part3/faculty`
12. Check Part 2 visually using its existing controls. Its data and code have intentionally not been changed.
13. Stop the local server with `Ctrl+C` before closing the terminal.

## B. Put the project on GitHub

1. Sign in to GitHub and create a **new repository**. A private repository is fine when connecting your own Render account.
2. Give it a name such as `DSAI203-Zewail-Dashboard`.
3. Do not initialize it with a README, license, or `.gitignore` because this project folder already contains its files.
4. In VS Code, open the project folder (the folder containing `app.py`).
5. Open the terminal in that folder and run these commands one by one, replacing the URL with your own repository URL:

   ```powershell
   git init
   git add .
   git commit -m "Prepare DSAI203 dashboard for Render"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/DSAI203-Zewail-Dashboard.git
   git push -u origin main
   ```

6. Refresh the GitHub repository page. Confirm that `app.py`, `requirements.txt`, `routes_Part1.py`, `routes_Part3.py`, `templates`, `static`, and `zewail_dashboard.db` are present.
7. Do not upload `.venv`, `venv`, `__pycache__`, or secret `.env` files. `.gitignore` excludes these local files.

## C. Deploy on Render

1. Sign in at <https://dashboard.render.com/>.
2. If asked, connect your GitHub account to Render and authorize access to this repository.
3. Click **New +** and choose **Web Service** (not Static Site; Flask runs on the server).
4. Select the GitHub repository `DSAI203-Zewail-Dashboard`.
5. Enter the service settings:

   | Setting | Value |
   |---|---|
   | Name | `dsai203-zewail-dashboard` (or another available name) |
   | Language / Runtime | `Python 3` |
   | Branch | `main` |
   | Root Directory | Leave blank if `app.py` is at the repository root |
   | Build Command | `pip install -r requirements.txt` |
   | Start Command | `gunicorn app:app` |

6. Choose a plan. The Free plan can be used for a student demonstration if it is available to your account; free services can spin down after inactivity and take time to wake up.
7. Leave Environment Variables empty; this project does not require a secret or external database URL for this setup.
8. Click **Create Web Service** / **Deploy Web Service**.
9. Wait for the build and deploy logs to show that the service is live.
10. Copy the public `https://...onrender.com` URL shown by Render.

## D. Verify the deployed project

Replace `YOUR-SERVICE` with the actual Render service name:

- Main dashboard: `https://YOUR-SERVICE.onrender.com/`
- Health check: `https://YOUR-SERVICE.onrender.com/health`
- Part 1 schools: `https://YOUR-SERVICE.onrender.com/api/part1/schools`
- Part 1 terms: `https://YOUR-SERVICE.onrender.com/api/part1/terms`
- Part 1 enrollment: `https://YOUR-SERVICE.onrender.com/api/part1/enrollment`
- Part 3 schools: `https://YOUR-SERVICE.onrender.com/api/part3/schools`
- Part 3 scatter: `https://YOUR-SERVICE.onrender.com/api/part3/scatter`
- Part 3 faculty: `https://YOUR-SERVICE.onrender.com/api/part3/faculty`

The API links should return JSON. Then use the main dashboard link and test every Part 1, Part 2, and Part 3 tab and filter in the browser.

## E. Important notes

- No Persistent Disk is needed for this version because the SQLite database is bundled with the app and the dashboard only reads it. If you later add database writes that must survive deploys or restarts, the storage design must be reviewed first.
- Keep `zewail_dashboard.db` in the GitHub repository. If it is missing, the API routes that query it will fail.
- The app is remote when opened through its Render URL. The database file itself is stored with the deployed application; this is a remote-hosted application reading its packaged data, not a separate remote database service.
- Render free web services can spin down after 15 minutes without inbound traffic. The first request after that may take time while the service wakes up.
- amCharts is loaded by the existing front-end code. The browser needs internet access to load its CDN assets.
- If you edit the project after deployment, commit and push the changes to the connected GitHub branch. Render can automatically deploy the new commit.

## F. If deployment fails

1. Open the service in Render and select **Logs**.
2. If the log says `ModuleNotFoundError`, confirm `requirements.txt` exists at the repository root and that the Build Command is correct.
3. If the app cannot find the database, confirm `zewail_dashboard.db` is in the repository root next to `app.py`.
4. If the service cannot bind to a port, confirm the Start Command is `gunicorn app:app` and do not change the startup code back to `127.0.0.1`.
5. If the dashboard opens but a chart is empty, open the relevant API URL above. A JSON/API error points to the server or database; a successful JSON response with a blank chart points to the browser-side chart code. Check the browser Developer Tools Console for the specific error.
