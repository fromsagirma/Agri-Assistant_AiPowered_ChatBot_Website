# Pushing Agro-AI to GitHub

Use these steps from the **project root** (`Agro-AI`).

## 1. Initialize Git (if not already)

```bash
cd c:\Users\User\Documents\Agro-AI
git init
```

## 2. Add remote (replace with your repo URL)

```bash
git remote add origin https://github.com/YOUR_USERNAME/Agro-AI.git
```

Or with SSH:

```bash
git remote add origin git@github.com:YOUR_USERNAME/Agro-AI.git
```

## 3. Stage and commit with a professional message

```bash
git add .
git status
git commit -m "feat: initial commit - Agro Assistant full stack (React, Express, RAG, Gemini)"
```

## 4. Push to GitHub

**First push (main branch):**

```bash
git branch -M main
git push -u origin main
```

**Later pushes:**

```bash
git add .
git commit -m "type: short description"
git push
```

---

## Commit message convention (optional)

- `feat:` new feature  
- `fix:` bug fix  
- `docs:` documentation  
- `style:` formatting, no code change  
- `refactor:` code change, no new feature  
- `chore:` build, deps, tooling  

Example: `feat: add blue-black gradient and faster RAG context`
