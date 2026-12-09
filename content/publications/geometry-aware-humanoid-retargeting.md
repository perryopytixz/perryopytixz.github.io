---
title: Geometry-Aware Humanoid Retargeting via Manifold ODEs
date: 2026-10-30
category: Robotics
authors:
  - Pengyu Zhu
  - Heye Wang
  - Xi Wang
  - Xuyang Wu
  - He Kong
  - Guodong Shi
venue: arXiv preprint
note: The first three authors contributed equally.
links:
  arXiv: https://arxiv.org/abs/2610.41349
  PDF: https://arxiv.org/pdf/2610.41349v1
---

## Abstract

In this paper, we focus on interaction-preserving motion retargeting, which transfers human
demonstrations to humanoids while maintaining spatial relationships with objects and terrain.
Previous work, such as OmniRetarget, addresses this task through temporally coupled constrained
optimization, requiring repeated sequential quadratic programming (SQP) iterations at each frame.

We study this problem from an ordinary differential equation (ODE) perspective by modeling the
continuous-time limit of its framewise Karush-Kuhn-Tucker (KKT) conditions as an ODE on the robot
configuration manifold.

This viewpoint offers two benefits: (i) it connects OmniRetarget's SQP iterations to a backward
discretization of the ODE, enabling us to establish their local convergence under suitable
regularity assumptions; and (ii) it leads to TaSP-KKT (tangent-space parametrization for KKT flow),
a new retargeting method based on a forward discretization of the KKT flow.

The proposed method achieves the same first-order convergence to the ODE solution as the
corresponding backward scheme while requiring only one weighted tangent-cone projection and a
closed-form manifold update per step, thereby avoiding repeated inner SQP iterations. Numerical
experiments show that TaSP-KKT achieves retargeting quality comparable to, though slightly lower
than, that of OmniRetarget while running approximately twice as fast.

*Abstract from the [arXiv preprint](https://arxiv.org/abs/2610.41349), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).*
