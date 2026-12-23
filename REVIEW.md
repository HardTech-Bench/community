# Review checklist

## Proposal

- Is the task based on real hardware? Which claims have measured evidence?
- What can the agent change, and what conditions must stay fixed?
- Which performance and safety limits determine feasibility?
- Are the sources, permissions and potential conflicts documented?

Agree on the primary metric, tolerances, evidence gaps, who will build the checks and who can independently review them. [See the actuator example](examples/actuator.md).

## Independent verification

- Run the reference through the same verifier as the agent. Identify the revision, measurement boundary and evidence for any physical comparison.
- Report measured and simulated results separately, with units and uncertainty.
- Test a known pass, two physical failures with expected reasons and an equivalent design that should score identically.
- Check geometry, material provenance, assembly access and manufacturing assumptions.
- Identify gaps between simulation and hardware. Passing simulation alone does not establish physical safety.
- Record review findings, revisions and the decision in the private workspace.
