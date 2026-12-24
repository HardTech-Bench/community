# Review checklist

## Proposal

- Is the task based on real hardware? Which claims have measured evidence?
- What can the agent change, and what conditions must stay fixed?
- Which performance and safety limits determine feasibility?
- Are the sources, permissions and potential conflicts documented?

Agree on the primary metric, tolerances, evidence gaps, who will build the checks and who can independently review them. [See the actuator example](examples/actuator.md).

## Independent verification

One post in [#htb-verifications](https://discord.com/channels/1584796992801083465/1585181080950935585) covers one check at a fixed PR revision. Choose an **Open** check, run `/link` and apply with `/volunteer`. Disclose conflicts privately. The Committee assigns an independent verifier. **In Progress** starts when the invitation is issued. The assigned verifier can run `/link` again in that post to retrieve the invitation privately.

Commit `REPORT.md` on the verification workspace’s main branch. Include `Revision: FULL_SOURCE_SHA` using the source revision from README.md, and exactly one result line from the table. Submit the matching outcome with `/verdict` in the check post. Keep reports and logs private.

| GitHub report line | Discord status | Committee follow-up |
| --- | --- | --- |
| `Result: reproduced` | Verified | Confirm the result meets the agreed tolerance. |
| `Result: discrepancy` | Needs Revision | Investigate the repeatable difference and plan a retest. |
| `Result: inconclusive` | Needs Revision | Identify missing evidence or unclear conditions before drawing a conclusion. |

Verified applies only to that check. The Committee reviews all required reports before marking a proposal Accepted. A new revision requires a new check.

### Evidence checklist

- Run the reference through the same verifier as the agent. Identify the revision, measurement boundary and evidence for any physical comparison.
- Report measured and simulated results separately, with units and uncertainty.
- Test a known pass, two physical failures with expected reasons and an equivalent design that should score identically.
- Check geometry, material provenance, assembly access and manufacturing assumptions.
- Identify gaps between simulation and hardware. Passing simulation alone does not establish physical safety.
- Record review findings, revisions and the decision in the private workspace.
