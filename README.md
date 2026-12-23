# HardTech-Bench

**Can AI agents improve on hardware that engineers have built and tested? How can we verify that the resulting designs are reliable and safe?**

We turn real engineering problems into reproducible tasks. Each task connects a physical human baseline, a design brief, an agent sandbox and an independent evaluation.

**[Propose a task](https://github.com/HardTech-Bench/community/discussions/new?category=ideas)** · [Website](https://hardtech-bench.com/) · [Worked example](https://hardtech-bench.com/example) · [Governance](https://hardtech-bench.com/governance)

## Contribute

- **Propose a task.** Sign in to GitHub, keep the `[Task Proposal]` prefix and choose one domain. Submit once. Your public proposal appears in [Ideas](https://github.com/HardTech-Bench/community/discussions/categories/ideas), and Discord shares a link in `#htb-task-proposals`. See the [actuator proposal](https://github.com/HardTech-Bench/community/discussions/1) for an example.
- **Help verify a task.** Suggest a test, reproduce a result or identify a missing physical constraint. See the [review checklist](REVIEW.md).
- **Discuss an idea.** Ask for early feedback in [General](https://github.com/HardTech-Bench/community/discussions/categories/general). [Contact the organizers](mailto:organizers@hardtech-benchmark.com) for access or a private question.

The [contributor guide](CONTRIBUTING.md) explains what to share at each stage. This repository holds community documentation. Unreleased tasks, solutions and evaluation runs stay in private workspaces.

## Start with the actuator

In the [quadruped joint example](https://hardtech-bench.com/example), the physical prototype runs at 24 V. A separate 48 V design has been evaluated in simulation. To compare hardware fairly we need measurements at matched voltage, speed, cooling and duty cycle. A reference to a published test is a useful first contribution.
