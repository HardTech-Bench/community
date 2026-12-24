# Contributing to HardTech-Bench

[Worked example](examples/actuator.md) · [Offline worksheet](examples/proposal.html) · [Propose a task](https://hardtech-bench.com/contribute)

## Start with hardware

If you have a working prototype or a published test, you can contribute before writing any code. Start with **one result, one goal and one way a design could fail**. Tell us what help you need.

| If you can… | Start by… |
| --- | --- |
| Explain a piece of hardware | Cite the build and its test conditions. Explain what must stay fixed. |
| Develop the task | Turn those conditions into an agent brief, reference design, sandbox and repeatable checks. |
| Verify independently | Reproduce the agreed checks on a fixed revision. Disclose conflicts and skip tasks you helped create. |

For example, [Katz’s 2018 MIT thesis, Table 2.2, p. 25](https://dspace.mit.edu/bitstream/handle/1721.1/118671/1057343368-MIT.pdf#page=25) reports a **480 g** actuator. Our task sets a **680 g** limit for a different design. Our simulator estimates **617.9 g** for a rebuilt reference. Keep source, target and prediction separate.

For your own unpublished hardware, [ask the organizers](mailto:organizers@hardtech-benchmark.com) about eligibility and permissions before sending files. The current benchmark uses published sources or permissively licensed open hardware. Record what you may cite, modify and redistribute for each asset.

## Propose one task

1. [Fill in the questionnaire](https://hardtech-bench.com/contribute). Answer eight required prompts. Requests for help are optional. Choose Robotics, Energy, Industrial, Automotive, Compute or Instruments. Discord labels Instruments as **Sci-instrument**.
2. Choose **Sign in with GitHub**. Authorize **HTB Proposals** if prompted. The draft returns in the same browser tab. Signing in alone does not publish anything.
3. Check the preview and GitHub username. Click **Submit proposal** once. The site adds the `[Task Proposal]` prefix and creates a public Discussion under your name. Follow the numbered link to review it.

If the submission status is unclear, [check Discussions](https://github.com/HardTech-Bench/community/discussions) before retrying. The [manual GitHub form](https://hardtech-bench.com/propose) is an alternative if you prefer to post directly on GitHub. Use only one submission method.

To draft offline, [download the worksheet](https://github.com/HardTech-Bench/community/raw/refs/heads/main/examples/proposal.html) and open it in a browser. Try **Load the actuator example**. Save a Markdown draft or copy each field into GitHub. This step is optional.

Your submission is public. Discord automatically shares the title, domain, GitHub username and link in `#htb-task-proposals`. Submit once and keep feedback and review requests in the original GitHub Discussion.

[See an example](https://github.com/HardTech-Bench/community/discussions/1). Use [General](https://github.com/HardTech-Bench/community/discussions/categories/general) for questions.

| Field | What to include |
| --- | --- |
| Title | Keep `[Task Proposal]` and add the hardware and objective |
| Domain | Select the closest of the six options |
| Engineering challenge | What can change, and what metric ranks feasible designs? |
| Human baseline | Build revision, public source, license, result, units and operating point. Separate measurements, specifications and simulations. |
| Design constraints | Operating conditions, units, design freedoms and limits |
| Verification | Proposed checks, uncertainty, safety, manufacturability and assembly |
| Support needed (optional) | What you can provide and which measurements, tools or collaborators would help |

We welcome open hardware and openly licensed resources. Identify the license for each asset and distinguish third-party sources from your own work. Do not post proprietary files, confidential data, restricted technical information, unpublished test cases or solutions. For a private concern, [contact the organizers](mailto:organizers@hardtech-benchmark.com) before sharing files.

Include a source line with author, title, year, URL or DOI, exact page and table or test ID, hardware revision and usage rights. If a value is missing, say so. For measurements, include the instrument, repeats and uncertainty if available.

## Develop and review

1. Discuss the public summary. Request Committee review when the proposal is ready.
2. Run `/link` in **your own** Discord proposal thread. Select **Connect GitHub** in the private reply. Authorize **HTB Identity** with the GitHub account that submitted the proposal. Check both usernames and select **Link accounts**. Never share the private link. It expires in 10 minutes. Already linked members can skip this step. The shared example is read-only.
3. Agree on scope, the primary metric, rights, credit and who will implement the checks. After Committee approval, run `/link` again in the same thread. Select **View invitation**, accept on GitHub, then choose **Open workspace**. Keep both links private.
4. Start a branch in your workspace. Use its README to create the task and fill in `BRIEF.md`. Link the proposal instead of retyping it. Open a private pull request against `main`. Follow its contribution guide. Ask privately for early feedback on drafts. Mark your PR ready for review when the reference, failure cases and model trial are documented. Report model assistance, relevant interests and the limits of the evidence.
5. Reviewers examine the engineering assumptions and independently reproduce the checks. See the [verification statuses and report format](REVIEW.md#independent-verification). The Committee records the decision and organizers integrate accepted changes.

Approval to develop a proposal does not imply inclusion in a benchmark release. Record who contributed the design, software, validation and writing. Discuss credit and authorship with the organizers before publication.

## Community standards

Critique the work constructively, respect collaborators and acknowledge sources. Disclose conflicts and step away from decisions on your own submissions. Report concerns privately to the organizers.
