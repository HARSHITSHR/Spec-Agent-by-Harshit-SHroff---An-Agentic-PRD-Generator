# Spec Agent

**A four agent PRD writer that runs fully offline on your own computer.**

Paste messy product inputs (call notes, emails, tickets). Spec Agent questions them, drafts a PRD, red teams it, and breaks it into user stories ready for Jira or ClickUp. Download the PRD as a PDF or Word file. Every requirement is checked word for word against the source it came from, so nothing is invented.

Built by Harshit Shroff as a product management portfolio project.

## How it works

| Step | Agent | What it does |
| --- | --- | --- |
| 1 | Discovery | Asks 4 to 6 questions before anything is written, and pushes back on vague answers like "improve engagement" |
| 2 | Writer | Drafts the PRD. Every requirement must quote the exact sentence it came from |
| 3 | Critic | Scores the draft from 1 to 5 on six areas. Below 4.0, it goes back to the Writer, up to 2 times |
| 4 | Planner | Writes user stories with Given, when, then acceptance criteria and story points |

After the agents finish, the app itself (not the AI) checks every quote against the source text. Anything it cannot find is flagged red as "No source" or "quote not found".

**Why it exists:** junior PMs often write specs with no senior reviewer. The same gaps show up every time: no measurable metric, no out of scope list, requirements nobody can trace back. Most AI PRD tools hide those gaps by writing confident text from a one line prompt. Spec Agent asks first, critiques second, and shows where every requirement came from.

**Why local:** the model runs on your machine through [Ollama](https://ollama.com). It is free to run, needs no API key, and no product data leaves the computer.

## Run it on Windows

### What you need

* Windows 10 or 11, ideally 16 GB of RAM (8 GB works with a smaller model)
* About 6 GB of free disk space for the model

### 1. Install the tools (one time)

1. **Node.js:** download the LTS version from nodejs.org and install it with the default options.
2. **Ollama:** download it from ollama.com/download and install it. It runs quietly in the system tray.
3. **A model:** open PowerShell and run:

   ```
   ollama pull qwen2.5:7b
   ```

   This downloads about 4.7 GB once. On a laptop with 8 GB of RAM, use `ollama pull qwen2.5:3b` instead.

### 2. Start the app

1. Unzip this project, for example to `C:\Projects\spec-agent`.
2. Open PowerShell in that folder (in File Explorer, click the address bar, type `powershell` and press Enter).
3. Run:

   ```
   npm install
   npm start
   ```

   `npm install` takes a few minutes the first time. After that, `npm start` opens the app.

4. Check the line under the title. It should say **Ollama connected** with your model selected. If not, open the Ollama app and press **Refresh**.

### 3. Build an installer

```
npm run dist
```

This creates `dist\Spec Agent Setup 1.0.0.exe`. Double click it to install Spec Agent like any other app, with a desktop and Start menu shortcut.

Windows may show **"Windows protected your PC"** because the app is not code signed (signing costs money). Click **More info**, then **Run anyway**. That is normal for personal projects.

## Push it to GitHub

1. Create a new repository on github.com named `spec-agent` (Public, no README, since this one is included).
2. In PowerShell, inside the project folder:

   ```
   git init
   git add .
   git commit -m "Spec Agent: four agent PRD writer on a local model"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/spec-agent.git
   git push -u origin main
   ```

   If Git is not installed, get it from git-scm.com, or use GitHub Desktop and drag the folder in.

3. Optional: on GitHub, open **Releases**, create a release, and attach the `.exe` from the `dist` folder so people can download the installer.

`node_modules` and `dist` are listed in `.gitignore`, so they are never uploaded.

## Choosing a model

Any chat model installed in Ollama shows up in the app's model menu.

| Model | Download | Good for |
| --- | --- | --- |
| `qwen2.5:7b` | about 4.7 GB | Default. Reliable JSON, good quality on 16 GB laptops |
| `llama3.1:8b` | about 4.9 GB | Good alternative, similar quality |
| `qwen2.5:3b` | about 1.9 GB | Older or 8 GB laptops. Faster, but weaker PRDs |

Bigger models write better PRDs but run slower. Each agent step usually takes 30 seconds to 3 minutes, depending on the laptop.

## Files

| File | What it does |
| --- | --- |
| `main.js` | Opens the window, remembers the chosen model, passes requests to the agents |
| `agents.js` | The four agent prompts and the call to Ollama |
| `exporter.js` | Creates the PDF and Word (.docx) files, with no extra libraries |
| `preload.js` | Gives the page exactly three safe functions and nothing else |
| `renderer/index.html`, `renderer/styles.css`, `renderer/app.js` | The interface: the four steps, demo, source check, exports |
| `build/icon.png` | App icon |

## Troubleshooting

| You see | Do this |
| --- | --- |
| "Ollama is not running" | Open the Ollama app from the Start menu, then press Refresh |
| "The model is not installed" | Run `ollama pull qwen2.5:7b` (or the model named in the message) |
| A step takes very long | Normal on the first run while the model loads. Try a smaller model if it is always slow |
| "Unreadable answer" | Press Try again. If it keeps happening, switch to a larger model |
| `npm` is not recognized | Install Node.js, then close and reopen PowerShell |

## Before an interview

1. Open Ollama and run one quick live run to load the model, so the real demo starts fast.
2. Keep a screen recording of a full live run as a backup.
3. Ask the interviewer for a messy feature idea and run it live. That proves nothing is pre-recorded.
