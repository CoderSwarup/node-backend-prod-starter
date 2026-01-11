# Contributing Guidelines

Thank you for considering contributing to this project! We welcome contributions from the community to help make this project better.

## Getting Started

1.  **Fork the repository** on GitHub.
2.  **Clone your fork** locally:
    ```bash
    git clone https://github.com/CoderSwarup/node-backend-prod-starter.git
    cd node-backend-prod-starter
    ```
3.  **Install dependencies**:
    ```bash
    pnpm install
    ```

## Development Workflow

1.  **Create a new branch** for your feature or bug fix:

    ```bash
    git checkout -b feat/your-feature-name
    ```

    - Use `feat/` for new features.
    - Use `fix/` for bug fixes.
    - Use `chore/` for maintenance tasks.

2.  **Make your changes**. Ensure your code follows the project's coding standards.

3.  **Run checks** before committing:

    ```bash
    pnpm run type:check   # Check TypeScript types
    pnpm run format:fix   # Format code
    pnpm run test         # Run tests
    ```

4.  **Commit your changes**. We use [Conventional Commits](https://www.conventionalcommits.org/):

    ```bash
    git commit -m "feat: add user authentication module"
    ```

5.  **Push to your fork**:

    ```bash
    git push origin feat/your-feature-name
    ```

6.  **Submit a Pull Request (PR)** to the `main` branch of the original repository.

## Coding Standards

- **Language**: TypeScript
- **Style**: Prettier & ESLint are enforced.
- **Testing**: Write unit tests for new features.

## Reporting Issues

If you find a bug or have a feature request, please open an issue in the issue tracker. Provide as much detail as possible to help us understand and resolve the issue.
