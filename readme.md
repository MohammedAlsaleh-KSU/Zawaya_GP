# 🛠️ Developer Setup Guide

This guide covers the complete setup process for the backend, including fixes for common Windows/PowerShell permissions issues.

## 1. Prerequisites

Ensure you have the following installed:

- **Python 3.10+**
- **Git**
- **MySQL Server**

## 2. Environment Setup (The "Golden Path")

### Step A: Clone the Repository

```bash
git clone <repo_url>
cd <project_directory>
```

### Step B: Create Virtual Environment

**Windows: python -m venv venv**

**Mac/Linux: python3 -m venv venv**

### Step C: Activate Environment

**For Windows: You must allow script execution first. Run this command: Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process**
**Windows: Activate:.\venv\Scripts\Activate.ps1**

**Mac/Linux: source venv/bin/activate**

**Verification: You should see (venv) at the start of your command line.**

## 3. Install Dependencies

**Run this command in your terminal (ensure venv is active): pip install -r requirements.txt**
