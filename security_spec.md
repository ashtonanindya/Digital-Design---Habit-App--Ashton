# Security Specification and Threat Modeling

This document defines the security boundaries, invariant policies, and exploit prevention payloads for the Brainwork Botanical Habit Tracker Firebase backend.

## 1. Data Invariants

1. **Strict User Separation**: A user MUST NOT read, query, create, update, or delete any document belonging to another user.
2. **Read Restrictiveness**: There are no global lists. Every read operation MUST be explicitly scoped to the authenticated user's ID (`request.auth.uid`).
3. **Immutability Protection**: Core structural fields (such as `uid` or `memberSince` on user profiles, `id` and `type` on plants) are immutable and must never be altered once written.
4. **State Transition Constraints**: Tasks must not arbitrarily skip locked phases to completed phases.
5. **Wallet Security**: Users can only deduct or add seeds in alignment with valid, authenticated activities or shop buy rates verified on the server-side calculations.
6. **No Self-Assigned Privileges**: No administrative concepts or fields can be written or self-assigned.

---

## 2. The "Dirty Dozen" Threat Payloads

The following 12 payloads represent malicious write/read attempts designed to break database security. Our generated rules are designed to prevent each of them.

### Attack Vector Group A: Identity Spoofing & Profiling
1. **Payload 01: Profile Takeover**
   - *Description*: Authenticated user `alice_123` attempts to write a UserProfile document at `/users/bob_456` to hijack Bob's account.
   - *Malicious Action*: `setDoc(doc(db, "users", "bob_456"), maliciousProfile)`
   - *Policy Enforced*: `request.auth.uid == userId`

2. **Payload 02: Impersonator Identity**
   - *Description*: User `alice_123` creates a pattern in `/users/alice_123` but overrides `uid` in the JSON payload to `"admin_999"` to pretend she is the administrator.
   - *Malicious Action*: `{ "uid": "admin_999", "name": "Alice", "xp": 0, "seeds": 0, ... }`
   - *Policy Enforced*: `incoming().uid == request.auth.uid`

3. **Payload 03: Invisible Read Sweep**
   - *Description*: Authenticated user `attacker_xyz` queries all user profiles: `getDocs(collection(db, "users"))`.
   - *Malicious Action*: Full table scan reading other users' PII/scores.
   - *Policy Enforced*: Collection `list` rules must enforce `userId == request.auth.uid`.

---

### Attack Vector Group B: Resource & Currency Exploits
4. **Payload 04: Rogue Seed Inflation**
   - *Description*: User `alice_123` bypasses the Shop and updates her seeds from `420` to `999999` using direct client-side update functions.
   - *Malicious Action*: `{ "seeds": 999999 }` affectedKeys() bypass.
   - *Policy Enforced*: All updates must declare exact action branches and use state-limited `hasOnly()` checks.

5. **Payload 05: Foreign Garden Intrusion**
   - *Description*: User `alice_123` attempts to plant a tree directly into Bob's garden clearing at `/users/bob_456/plants/some-plant-id`.
   - *Malicious Action*: `setDoc(doc(db, "users/bob_456/plants/some-plant-id"), { ... })`
   - *Policy Enforced*: Subcollection security rules fetch parent context or verify path parameters: `request.auth.uid == userId`.

6. **Payload 06: Unlimited Shop Purchase Glitch**
   - *Description*: User attempts to unlock high-tier companion Fox (cost 250) but manipulates the client-side transaction payload to cost `0` seeds.
   - *Malicious Action*: Buy item without subtracting seed price.
   - *Policy Enforced*: Double-action checks ensuring profile changes align with shop inventory definitions.

---

### Attack Vector Group C: Integrity & Value Poisoning
7. **Payload 07: Ghost Field Injection (Over-Allocation)**
   - *Description*: Attacker injects a hidden field `"status_admin": true` or `"authorized": "unlimited"` inside a standard profile update to claim privileges.
   - *Malicious Action*: `{ "bentoLayout": true, "status_admin": true }`
   - *Policy Enforced*: `incoming().diff(existing()).affectedKeys().hasOnly(['bentoLayout'])`

8. **Payload 08: Giant Payload Denial of Wallet**
   - *Description*: Attacker updates a string field (e.g. `name` or task `text`) with a 1MB random text stream to spike database bills.
   - *Malicious Action*: `{ "name": "A..." (1,000,000 chars) }`
   - *Policy Enforced*: `.size() <= MAX` size constraints on all string parameters.

9. **Payload 09: Plant Species Mutation**
   - *Description*: User attempts to update the `type` field of an already placed plant from `"fern"` to `"flower_exotic"`, mutating predefined low-poly geometric types.
   - *Malicious Action*: `{ "type": "flower_exotic" }`
   - *Policy Enforced*: `incoming().type == existing().type` immutability check.

---

### Attack Vector Group D: State Validation Bypasses
10. **Payload 10: Task Status Leapfrogging**
    - *Description*: Attacker bypasses the AI Camera validation phase by directly setting Task 2 from `"active"` to `"completed"` without submitting camera metrics, or unlocks Task 3 while Task 2 is locked.
    - *Malicious Action*: Client forces task state to `"completed"` ignoring AI validation steps.
    - *Policy Enforced*: Strict state machines checking current status.

11. **Payload 11: Boss Instant-Kill Hacks**
    - *Description*: Attacker sends an update directly to `/users/alice_123/bossState/current` setting boss HP to `0`.
    - *Malicious Action*: `{ "hp": 0, "name": "Invasive Bramble" }`
    - *Policy Enforced*: The boss HP cannot be directly set by the client to any arbitrary value. Client updates to Boss must occur through transaction actions or validation conditions.

12. **Payload 12: Invalid Coordinate Poisoning**
    - *Description*: Attacker plants a tree at coordinate maps `(x: -500, y: 12051)` to float UI outside viewport canvas bounds.
    - *Malicious Action*: `{ "x": -500, "y": 12051 }`
    - *Policy Enforced*: Coordinate boundary bounds checking: `val.x >= 0 && val.x <= 100`.

---

## 3. Threat Matrix Auditing

| Collection | Operation | Threat Vector | Mitigation Strategy | Status |
|---|---|---|---|---|
| `/users/{userId}` | Create | Identity Theft / Role Spoofing | Validate `userId == request.auth.uid` & profile shape. | Active ✅ |
| `/users/{userId}` | Update | Unauthorized XP / Seeds Modification | Separate updates into strict Named action branches. | Active ✅ |
| `/users/{userId}/plants` | Write | Cross-user Planting / Out of Bounds coords | Verify parent boundaries and limit bounds $x, y \in [0, 100]$. | Active ✅ |
| `/users/{userId}/tasks` | Write | Task progression hijacking | Enforce sequential validation rules. | Active ✅ |
