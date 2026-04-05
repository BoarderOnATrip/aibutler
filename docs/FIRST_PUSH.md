# First Push

The clean public repo scaffold is ready locally at:

```text
/Users/tylersteeves/Documents/Business/aibutler
```

## 1. Create the GitHub repository

Recommended:

- owner: your GitHub account
- repo name: `aibutler`
- visibility: public

If you use the GitHub CLI:

```bash
cd /Users/tylersteeves/Documents/Business/aibutler
gh repo create aibutler --public --source=. --remote=origin --push
```

If the name is taken, strong alternatives are:

- `aibutler-app`
- `aibutler-me`

## 2. Confirm repo settings

- description: `Phone-first AI butler and CRM companion with a trusted local runtime.`
- homepage: `https://aibutler.me`
- topics:
  `ai-assistant`, `ai-agent`, `crm`, `voice-assistant`, `local-first`, `react-native`, `tauri`, `python`, `personal-crm`, `computer-use`

## 3. Pin the narrative

Use the copy in [GITHUB_PROFILE_PACK.md](GITHUB_PROFILE_PACK.md) for:

- repo description
- tagline
- launch post opener
- how to describe `Mira`

## 4. After the first push

Run these once GitHub is live:

```bash
cd /Users/tylersteeves/Documents/Business/aibutler
git remote -v
git status
```

Then decide whether you want me to:

- tighten the release workflow
- add issue templates and PR templates
- wire QR pairing into the desktop shell
- finish mobile voice transport
