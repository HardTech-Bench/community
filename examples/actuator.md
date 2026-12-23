# Worked example · A quadruped joint actuator

[Read the source](https://dspace.mit.edu/handle/1721.1/118671) · [Inspect the hardware and CAD](https://hardtech-bench.com/example) · [Original Discussion](https://github.com/HardTech-Bench/community/discussions/1) · [Start your own proposal](https://hardtech-bench.com/propose)

A hardware contributor can start with a single observation. The published prototype weighs 480 g. If an agent makes a lighter actuator by leaving no room for the electronics, the design must fail. That observation gives us both a design constraint and a test.

## 1 · Find the seed

**Benjamin G. Katz (2018). [A Low Cost Modular Actuator for Dynamic Robots](https://dspace.mit.edu/handle/1721.1/118671).** S.M. thesis, Department of Mechanical Engineering, Massachusetts Institute of Technology. The source is a master's thesis. Cite it by author, year, page and table or figure.

| Where to look | Evidence to extract | How it informs the task |
| --- | --- | --- |
| [Fig. 2-1, p. 24](https://dspace.mit.edu/bitstream/handle/1721.1/118671/1057343368-MIT.pdf#page=24) and [Fig. 2-2, p. 26](https://dspace.mit.edu/bitstream/handle/1721.1/118671/1057343368-MIT.pdf#page=26) | Assembled hardware and exploded view | Identify the module boundary and the parts that need assembly access. |
| [Table 2.2, p. 25](https://dspace.mit.edu/bitstream/handle/1721.1/118671/1057343368-MIT.pdf#page=25) | 480 g, Ø96 × 40 mm, 17 N·m maximum, 6.9 N·m continuous, maximum output speed 40 rad/s at 24 V | Record these as published specifications. The voltage accompanies the speed rating. Do not assume all maxima occurred together. |
| [Section 2.2.1 and Fig. 2-3, pp. 26–27](https://dspace.mit.edu/bitstream/handle/1721.1/118671/1057343368-MIT.pdf#page=27) | Torque varies with current and saturation | Specify an operating point and check the physics. |
| [Section 2.5.3, p. 53](https://dspace.mit.edu/bitstream/handle/1721.1/118671/1057343368-MIT.pdf#page=53) | Thermal characterization at a stated ambient temperature | Track the difference between continuous duty and a short burst. |

The [MIT record](https://dspace.mit.edu/entities/publication/b85069e2-f1cd-470e-a92a-9bf0dadfa7ee) lists the terms of use. Link to the source. The thesis, figures and CAD retain their own rights. No publication or redistribution permission is assumed.

## 2 · Fill in the proposal

The following version makes the scoring objective explicit. The original Discussion asked about reducing mass. In the current exercise mass is a hard limit and several metrics determine rank.

**Title**

[Task Proposal] Quadruped joint actuator for a 48 V system

**Domain**

Robotics

**Engineering challenge**

Design a motor, transmission and housing for a compact quadruped joint. Among feasible designs, maximize a score combining high peak torque density, low reflected inertia and winding temperature headroom.

**Human baseline**

Katz (2018), Table 2.2, reports a 480 g physical module with 17 N·m maximum torque. The published operating conditions differ from ours. We need a measured 48 V comparison with the same load, cooling, assembly boundary and duty cycle. Measurement uncertainty for that comparison is unknown.

**Design constraints**

HTB defines a new operating point. Keep the complete module within Ø100 × 40 mm and 680 g, including electronics. Use a 48 V nominal supply. At 40 °C ambient, require at least 11 N·m continuous output. After continuous duty, deliver at least 32 N·m at the hot end of a three-second burst at 8 rad/s with a 40 V bus.

**Verification**

Calculate mass from the submitted solids and catalog data. Check assembly access, electronics clearance and manufacturability. Evaluate thermal and mechanical limits. Reject a lighter design if it interferes with the electronics. Check that a permitted rotation preserves the score. Record which reliability and safety questions still need hardware testing.

**Support needed**

I can interpret the published design and review the test conditions. I need a collaborator with an authorized bench report for a comparable 48 V module and an independent reviewer.

## 3 · What counts as a result?

HTB's [simulation example](https://hardtech-bench.com/example) assigns zero to infeasible designs. Passing designs receive 0.50 plus up to 0.50 from normalized torque density (40%), low reflected inertia (35%) and thermal headroom (25%). The rebuilt 48 V reference scored **0.73569** in simulation, with 617.9 g, 35.223 N·m peak and 11.44 N·m continuous.

Those values come from the HTB verifier. The thesis describes a different device. A claim of physical improvement still needs matched tests on both designs, an agreed metric and an improvement larger than the uncertainty.

## 4 · Your next step

Use [your own Discussion](https://hardtech-bench.com/propose) for new hardware. If you have evidence for this actuator, reply to the [existing Discussion](https://github.com/HardTech-Bench/community/discussions/1) with an authorized public citation. Keep unpublished solutions and evaluation cases private. The [guide](../CONTRIBUTING.md) explains account linking and review.
