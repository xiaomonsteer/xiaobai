# claude-fable-5-2 modeling-fable round fall/arms

**1. Replacement lines**

```
    shN: P(-150, -62), elN: P(-86, -13), wrN: P(-167, -9), handN: 3.35, fistN: 0.5,
    shF: P(-150, -72), elF: P(-212, -18), wrF: P(-302, -14), handF: 2.75, fistF: 0.4,
```

**2. Verification**

| Arm | Upper arm | Forearm | Interior elbow angle |
|---|---|---|---|
| Near | 80.6 | 81.1 | ≈ 40° (sharp fold-back) |
| Far | 82.2 | 90.1 | ≈ 142° (soft, open bend) |

**3. Notes**

- **Near arm:** the elbow drops to the ground by the waist and the forearm folds back toward the head along the ground. The hand rests under the near shoulder, palm up, with fingertips curling slightly upward (3.35).
- **Far arm:** it flops past the head, with the elbow on the ground behind the neck and jaw and the forearm lying flat to the left. The hand is palm down, with fingers drooping into the ground line (2.75).
- **Why it reads limp:** both elbows and wrists sit at y = -9 to -18, so nothing hovers. The fold angles are strongly asymmetric (40° against 142°), and the hands tilt opposite ways with different curl.
- **Why the near arm folds back:** with fixed segment lengths and a shoulder 62 units up, a grounded near arm can only be nearly straight (the current bar) or folded back. The fold is the only option where the elbow reads.
- **Assumption on palms:** the format has no palm parameter, so palm up or down is only implied by hand angle and curl. If the hand sprite has a flip, flip the near hand.
- **Assumptions on overlap:** I assumed a head radius of about 42. I also assumed the near hand, which ends around x ≈ -195 at ground level, sits below the chin and does not cover the face. If it crowds the jaw, use `wrN: P(-162, -8)`; the forearm is then 76.2, slightly under range.

**Layering change (OPTIONAL by your format, but the far arm needs it)**

With the current draw order, any grounded far arm is hidden: the hair pool covers everything to the left and the torso covers everything to the right. In the `hitFall` settled state only, move the far arm draw to after the hair and before the legs:

hair → **far arm** → legs → dress → head → near arm

The head and dress still hide the shoulder and elbow. The forearm from about x = -280 leftward, and the hand, then rest visibly on top of the hair pool.
