# Zenith Tasks

A modern, keyboard-first task management application built with React 19 and TypeScript.

> **Research Project Notice**: This application was generated using an experimental adversarial AI loop pipeline, where Claude (Anthropic) implements code and Codex (OpenAI) reviews it for bugs and architectural issues. This is a research project exploring AI-assisted software development.

## Features

- **Keyboard-First Design** - Navigate and manage tasks without touching your mouse
- **Multiple Views** - List, Kanban board, and Calendar views
- **Smart Organization** - Projects, tags, priorities, and due dates
- **Command Palette** - Quick access to all actions via `Cmd+K`
- **Drag & Drop** - Intuitive task reordering across views
- **Dark/Light Mode** - System-aware theme with manual override
- **Offline-First** - All data stored locally in IndexedDB
- **Markdown Support** - Rich text in task descriptions

## Tech Stack

- **React 19** with TypeScript
- **Zustand** for state management
- **Tailwind CSS v4** for styling
- **Dexie.js** (IndexedDB) for persistence
- **@dnd-kit** for drag and drop
- **Vite** for blazing fast builds
- **Vitest** for testing

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd+K` | Open command palette |
| `?` | Show keyboard shortcuts |
| `/` | Focus search |
| `n` | New task |
| `Escape` | Close modals/panels |

## Project Status

This project is under active development as part of a research initiative. While the core functionality works, **not all features have been thoroughly tested**.

### Known Limitations

- Some edge cases in drag-and-drop may not be handled
- Calendar view has limited functionality
- Mobile experience needs improvement

## Contributing

We welcome contributions! Since this is a research project, we're especially interested in:

- Bug reports and feature requests via [Issues](https://github.com/your-username/zenith-tasks/issues)
- Pull requests for bug fixes
- Feedback on AI-generated code quality

## How It Was Built

This application was built using an adversarial AI pipeline:

1. **Claude (Anthropic)** generates implementation plans and writes code
2. **Codex (OpenAI)** reviews the code for bugs, security issues, and architectural problems
3. **Claude** incorporates feedback and iterates
4. **Automated verification** runs TypeScript checks, ESLint, and tests

This approach explores whether AI models can catch each other's mistakes and produce higher quality code through adversarial collaboration.

## License

MIT License - see [LICENSE](LICENSE) for details.

---

Built with AI, reviewed by AI, improved by humans.
