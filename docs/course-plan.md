# Metal2Humanoid · MIT IAP 2027 course plan

**Jan 4–29, 2027 · In-person**

Hands-on course covering actuator design, humanoid robots, simulation, and policy training. Each student builds and tests an actuator. Students then work in teams to assemble a shared humanoid, develop robot skills, and present their results on Demo Day.

The course is for current MIT undergraduate and graduate students with basic programming experience. The notebooks use Python. Beginners in hardware, controls, and machine learning are welcome.

## When and where we meet

| Dates | Meeting times |
| --- | --- |
| January 4–8 | Monday through Friday, 1–4 pm, with Lab 1 on Friday. Orientation on Monday, January 4 is mandatory. Attendance is expected at the Wednesday and Thursday open hours. |
| January 12–28 | Tuesday and Thursday lectures, 1–2:30 pm. Friday labs on January 15 and 22. |
| January 29 | Friday, Lab 4 and Demo Day. |

**Eight lectures, four Friday labs & Demo Day.** Lectures meet in Room 1-150. Orientation, open hours, and the Friday labs are at Metropolis. Times for the Friday labs on January 15, 22, and 29 are still to be announced.

## What each team takes from one week into the next

| Week | Result |
| --- | --- |
| 1 · Actuator design | An individual actuator and a record of its specification checks and measured design changes. |
| 2 · Humanoid assembly | A physically integrated Metal2Humanoid is the goal. Teams can carry forward a documented subsystem test if integration takes longer. |
| 3 · Robot skills | A skill tested in simulation or on available hardware and a first recorded demo with its supporting notebook or log. |
| 4 · Demo Day | An annotated recording of the team’s result, linked to the evidence behind it. |

---

## Week 1 · Actuator design hackathon

**What changes when you change the actuator design?** Each student starts with the same course actuator specification and chooses one or more improvements to investigate. Every finished actuator that meets the shared specification will be used in the humanoid build, regardless of its contest result. Students record the common test results alongside the measurements for their own design choices.

| Date | Activity |
| --- | --- |
| Mon, Jan 4 | **1–4 pm, Metropolis.** Mandatory orientation. Explore the hardware, trace the path from joint command to encoder reading, and form teams. |
| Tue, Jan 5 | **1–2:30 pm, Room 1-150.** Lecture 1, introduction and motivation. **2:30–4 pm, Metropolis.** Walk over together. The Metal2Actuator hackathon begins. Students choose a design change and predict its effect. |
| Wed, Jan 6 | **1–4 pm, Metropolis.** Open hours. Build and inspect variants, then test them against the shared specification. |
| Thu, Jan 7 | **1–2:30 pm, Room 1-150.** Lecture 2, motors and actuators. **2:30–4 pm, Metropolis.** Open hours. Check how the units mount and respond on the prepared mechanism. |
| Fri, Jan 8 | **1–4 pm, Metropolis.** Final day of hackathon. Actuators tested to meet spec go into the humanoid build. Lab 1 covers system identification and putting everything together. Record each unit’s test results. Use one measured response to predict another. |

### From a bench trace to the next builder

For example, a student changing the actuator’s response can give a reference unit and the variant the same command under the same load. How long does each take to reach half its final angle? The Friday handoff identifies the unit, its zero and positive direction, specification results, and evidence for each attempted improvement. A labeled command and response trace lets another builder interpret the result.

### Which hardware?

The course team is choosing between a Berkeley Humanoid Lite–based chassis and starting directly on Metal2Humanoid. Both routes use the course actuator, which has its own design, specification, and assembly instructions. Berkeley’s published model also provides a reference for simulation. Staff verify the course actuator’s mounting, sensing, and control interfaces on the chosen chassis before the hardware hackathon.

---

## Week 2 · Humanoid assembly

**Where will the foot land?** The teams work on the left leg, right leg, left arm, right arm, torso, and integration. They use the Week 1 test records to relate individual joint motion to the motion of an assembled limb.

| Date | Activity |
| --- | --- |
| Tue, Jan 12 | **1–2:30 pm, Room 1-150.** Lecture 3, simulation and motion. Replay measured joint motion in a model and check its units, zero, and direction. |
| Thu, Jan 14 | **1–2:30 pm, Room 1-150.** Lecture 4, kinematics. Predict the position of a limb tip from joint angles and explore the inverse problem. |
| Fri, Jan 15 | **Metropolis, time to be announced.** Lab 2, custom humanoid integration. Bring the physical subsystems together and compare measured limb motion with a prediction. |

Monday, January 11 and Wednesday, January 13 are breaks. If the class started on Metal2Humanoid in Week 1, the teams continue that build. If it started on a Berkeley-based chassis, the teams apply the interface checks to the custom humanoid. If the full assembly needs more time, each team records what its subsystem did, the evidence, and the remaining interface issue. A completed walking test is a separate result.

## Week 3 · Robot learning and skills

**How do we know a policy improved?** Compare a supplied policy with a modified one from the same starting conditions. Count successes over the same set of trials. A team can learn as much from the first turn a robot misses as from a string of successful runs.

| Date | Activity |
| --- | --- |
| Tue, Jan 19 | **1–2:30 pm, Room 1-150.** Lecture 5, robot learning. Run a supplied policy and examine how a change in training affects its performance. |
| Thu, Jan 21 | **1–2:30 pm, Room 1-150.** Lecture 6, Sim2Sim2Real: Moving a skill from simulation to hardware. Compare behavior in simulation with the available hardware evidence. |
| Fri, Jan 22 | **Metropolis, time to be announced.** Lab 3. Train and test robot skills in teams. Capture a first Demo Day backup, identify the hardware or simulation used, and attach a supporting notebook or log. |

Monday, January 18 (Martin Luther King Jr. Day) and Wednesday, January 20 are breaks. Simulation and recorded traces let the teams continue software work while physical integration proceeds.

---

## Week 4 · Demo Day

**What can the audience verify?** A team showing a turning skill might pause the recording where motion stops. The accompanying log lets a viewer check whether the robot reached the requested heading or its controller timed out.

| Date | Activity |
| --- | --- |
| Tue, Jan 26 | **1–2:30 pm, Room 1-150.** Lecture 7, applied humanoid robotics and guest talks. Part of the slot can be used for rehearsal if needed. |
| Thu, Jan 28 | **1–2:30 pm, Room 1-150.** Lecture 8, final class and guest lectures. |
| Fri, Jan 29 | **Metropolis, time to be announced.** Lab 4, Demo Day and mixer. Show off the hardware you built and what the robot can do! |

Monday, January 25 is a break. Wednesday, January 27 is a break reserved for possible Demo Day preparation. Each team hands over **an annotated recording plus its supporting notebook or log**. Include a timestamp where a viewer can check the claim and identify the platform used. A recorded or simulated run can carry the demonstration when live hardware is unavailable.

## Weekly notebooks

The four student notebooks progress from a single motor to a sequence of skills. The teaching team releases each answer key after the cohort completes that assignment.

1. [Motor model and position control](https://github.com/hbrnetwork/metal2humanoid/blob/main/projects/iap/hw1_motor_position_control.ipynb). Explore a motor’s torque–speed curve, current limit, and joint response. The sample parameters illustrate the model. Use the course specification for the physical unit.
2. [Limb kinematics](https://github.com/hbrnetwork/metal2humanoid/blob/main/projects/iap/hw2_limb_kinematics.ipynb). Compute forward and inverse kinematics on a simulated reference limb.
3. [Locomotion policies](https://github.com/hbrnetwork/metal2humanoid/blob/main/projects/iap/hw3_locomotion_policy.ipynb). Evaluate a pretrained policy and explore how changes in training affect a skill.
4. [Skill sequencing](https://github.com/hbrnetwork/metal2humanoid/blob/main/projects/iap/hw4_skill_sequencing.ipynb). Explore how skills fit together in the supplied simulation and investigate a failed sequence.

## Shared teaching equipment

The teaching team prepares supervised actuator test stations, robot support fixtures, and shared simulation resources. Kits and robots stay with the course. Before students connect hardware, staff check the actual mounting, joint mapping, control interfaces, and operating limits for that build. The older Berkeley reference guides and simulation checkpoints describe their own hardware configurations.
