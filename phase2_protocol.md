# Exploratory LFM2.5-350M study · frozen before updates

This follow-up does not revise the v0.1.0 selection. Use an independent 48-prompt suite and keep it offline until all runs finish. Each of six categories contributes eight prompts. Score full-string answers for numeric reasoning, sequence operations, and minimal formatting. Require explicit uncertainty for unavailable facts. Check factual and dialogue answers for whole terms. Log all completions for later blind review. A short answer can be wrong even when the term appears.

Compare the untouched native model with three mixes, two seeds each. Use 4,096 supervised tokens per arm, 128 steps at 32 target tokens per update. Only the last four decoder blocks are trainable. The two targeted arms use identical token blocks in shuffled versus ascending difficulty order. General is a small authored conversation control. Stop on GPU temperature of 83 °C, less than 15 GiB free disk space, nonfinite gradients or the time limit. Resume every 32 updates. No publication of a tune without separate export tests and review.

Progression criterion for further research is at least four extra checks on both seeds with no decline in factual or memory scores, and no new invented personal facts on manual review. Report all arms. No changes to the live site based on this study alone.
