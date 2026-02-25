# 🛠️ Setup Guide

## 1. Prerequisites

Ensure you have the following installed:

- **Python 3.10+**
- **Git**
- **MySQL Server**

## 2. Environment Setup

### Step A: Clone the Repository

```bash
git clone <https://github.com/444100872/ZAWAYA>
cd <project_directory>
```

### Step B: Create Virtual Environment

**Windows: python -m venv venv**

**Mac/Linux: python3 -m venv venv**

### Step C: Activate Environment

- **For Windows: You must allow script execution first. Run this command: Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process**

**Windows: Activate: .\venv\Scripts\Activate.ps1 ; pip install -r requirements.txt**

**Mac/Linux: source venv/bin/activate**

**Verification: You should see (venv) at the start of your command line.**

## 3. Install Dependencies

**Run this command in your terminal (ensure venv is active): pip install -r requirements.txt**












💻 What You Should Do To Get Frontend

1️⃣ Update your repo

git checkout main
git pull origin main

Now you should see a frontend/ folder.

⸻

2️⃣ Run Frontend

cd frontend
npm install
npm run dev

Open:

http://localhost:5173


⸻

🔁 Team Workflow (Important)

When Starting New Task

1️⃣ Always start from main:

git checkout main
git pull origin main

2️⃣ Create a new feature branch:

git checkout -b feature/your-task-name

3️⃣ Work and commit:

git add .
git commit -m "Clear description"

4️⃣ Push branch:

git push -u origin feature/your-task-name

5️⃣ Open Pull Request into main

⸻

After Pull Request is Merged

Everyone must run:

git checkout main
git pull origin main

Then delete local branch:

git branch -d feature/your-task-name


⸻

⚠️ Important Rules
	•	Never work directly on main
	•	Always create feature branches
	•	Always pull before starting new work
	•	Run npm install only if package.json changed
	•	Run pip install -r requirements.txt only if requirements.txt changed

